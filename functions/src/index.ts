/**
 * @module stripeWebhook
 *
 * Cloud Function that handles Stripe webhook events and syncs subscription
 * data to the Firestore `users/{uid}` profile document.
 *
 * Handled events:
 * - `checkout.session.completed` — first-time subscription purchase
 * - `customer.subscription.updated` — plan changes, renewals, cancellations
 * - `customer.subscription.deleted` — subscription fully ended
 *
 * The function verifies every request using the Stripe webhook signing secret
 * to prevent spoofed events.
 *
 * ## Setup
 *
 * 1. Deploy: `firebase deploy --only functions`
 * 2. In the Stripe Dashboard → Webhooks, create an endpoint pointing to the
 *    deployed function URL and select the three events above.
 * 3. Copy the webhook signing secret and set it:
 *    ```
 *    firebase functions:config:set stripe.webhook_secret="whsec_..."
 *    firebase functions:config:set stripe.secret_key="sk_..."
 *    ```
 * 4. Redeploy after setting config.
 */

import * as admin from "firebase-admin";
import { defineSecret } from "firebase-functions/params";
import { onRequest } from "firebase-functions/v2/https";
import Stripe from "stripe";

// Re-export other Cloud Functions
export { deleteUnderageUser } from "./deleteUnderageUser";

// ── Firebase Admin ──────────────────────────────────────────

if (!admin.apps.length) {
    admin.initializeApp();
}
const db = admin.firestore();

// ── Secrets (Cloud Secret Manager) ──────────────────────────

const stripeSecretKey = defineSecret("STRIPE_SECRET_KEY");
const stripeWebhookSecret = defineSecret("STRIPE_WEBHOOK_SECRET");

// ── Types ───────────────────────────────────────────────────

/**
 * Subscription fields written to `users/{uid}.subscription`.
 * Field names match Stripe's native API schema for zero-mapping maintenance.
 */
interface SubscriptionUpdate {
    status: "none" | "active" | "past_due" | "canceled" | "trialing";
    plan: "basic" | "pro";
    customer: string | null;
    id: string | null;
    current_period_start: number | null;
    current_period_end: number | null;
    cancel_at_period_end: boolean;
}

// ── Helpers ─────────────────────────────────────────────────

/**
 * Writes subscription fields to a user's Firestore profile.
 * Uses merge to avoid clobbering other profile data.
 *
 * @param uid - Firebase user ID
 * @param sub - Subscription fields to write
 */
async function updateUserSubscription(
    uid: string,
    sub: Partial<SubscriptionUpdate>,
): Promise<void> {
    const ref = db.collection("users").doc(uid);
    const updateData: Record<string, unknown> = {
        updatedAt: Date.now(),
    };
    // Flatten subscription fields into dot-notation for partial merge
    for (const [key, value] of Object.entries(sub)) {
        updateData[`subscription.${key}`] = value;
    }
    await ref.update(updateData);
}

/**
 * Maps a Stripe subscription status string to our internal status type.
 */
function mapStripeStatus(
    status: Stripe.Subscription.Status,
): SubscriptionUpdate["status"] {
    switch (status) {
        case "active":
            return "active";
        case "past_due":
            return "past_due";
        case "canceled":
        case "unpaid":
        case "incomplete_expired":
            return "canceled";
        case "trialing":
            return "trialing";
        default:
            return "none";
    }
}

// ── Webhook Handler ─────────────────────────────────────────

export const stripeWebhook = onRequest(
    {
        // Allow Stripe's raw body through for signature verification
        invoker: "public",
        secrets: [stripeSecretKey, stripeWebhookSecret],
    },
    async (req, res) => {
        // Only accept POST
        if (req.method !== "POST") {
            res.status(405).send("Method Not Allowed");
            return;
        }

        // ── Verify Signature ──────────────────────────────────

        const stripe = new Stripe(stripeSecretKey.value());

        const sig = req.headers["stripe-signature"];
        if (!sig) {
            res.status(400).send("Missing stripe-signature header");
            return;
        }

        let event: Stripe.Event;
        try {
            event = stripe.webhooks.constructEvent(
                req.rawBody,
                sig,
                stripeWebhookSecret.value(),
            );
        } catch (err) {
            console.error("⚠️  Webhook signature verification failed:", err);
            res.status(400).send("Webhook signature verification failed");
            return;
        }

        // ── Handle Events ─────────────────────────────────────

        try {
            switch (event.type) {
                // ── Checkout Complete ──────────────────────────────
                case "checkout.session.completed": {
                    const session = event.data.object as Stripe.Checkout.Session;

                    // client_reference_id is the Firebase UID we passed from the frontend
                    const uid = session.client_reference_id;
                    if (!uid) {
                        console.warn("checkout.session.completed: no client_reference_id");
                        break;
                    }

                    // Fetch the full subscription from Stripe to get period dates
                    const subscriptionId =
                        typeof session.subscription === "string"
                            ? session.subscription
                            : session.subscription?.id;

                    if (!subscriptionId) {
                        console.warn("checkout.session.completed: no subscription ID");
                        break;
                    }

                    const subscription =
                        await stripe.subscriptions.retrieve(subscriptionId);

                    await updateUserSubscription(uid, {
                        status: mapStripeStatus(subscription.status),
                        plan: "pro",
                        customer:
                            typeof session.customer === "string"
                                ? session.customer
                                : session.customer?.id ?? null,
                        id: subscriptionId,
                        current_period_start:
                            subscription.current_period_start * 1000,
                        current_period_end:
                            subscription.current_period_end * 1000,
                        cancel_at_period_end: subscription.cancel_at_period_end,
                    });

                    console.log(`✅ checkout.session.completed → user ${uid} upgraded to Pro`);
                    break;
                }

                // ── Subscription Updated ──────────────────────────
                case "customer.subscription.updated": {
                    const subscription = event.data
                        .object as Stripe.Subscription;

                    // Look up user by Stripe customer ID
                    const customerId =
                        typeof subscription.customer === "string"
                            ? subscription.customer
                            : subscription.customer.id;

                    const userSnap = await db
                        .collection("users")
                        .where("subscription.customer", "==", customerId)
                        .limit(1)
                        .get();

                    if (userSnap.empty) {
                        console.warn(
                            `subscription.updated: no user with stripeCustomerId ${customerId}`,
                        );
                        break;
                    }

                    const uid = userSnap.docs[0].id;
                    const status = mapStripeStatus(subscription.status);

                    await updateUserSubscription(uid, {
                        status,
                        plan: status === "canceled" ? "basic" : "pro",
                        current_period_start:
                            subscription.current_period_start * 1000,
                        current_period_end:
                            subscription.current_period_end * 1000,
                        cancel_at_period_end: subscription.cancel_at_period_end,
                    });

                    console.log(
                        `✅ subscription.updated → user ${uid} status: ${status}`,
                    );
                    break;
                }

                // ── Subscription Deleted ──────────────────────────
                case "customer.subscription.deleted": {
                    const subscription = event.data
                        .object as Stripe.Subscription;

                    const customerId =
                        typeof subscription.customer === "string"
                            ? subscription.customer
                            : subscription.customer.id;

                    const userSnap = await db
                        .collection("users")
                        .where("subscription.customer", "==", customerId)
                        .limit(1)
                        .get();

                    if (userSnap.empty) {
                        console.warn(
                            `subscription.deleted: no user with customer ${customerId}`,
                        );
                        break;
                    }

                    const uid = userSnap.docs[0].id;

                    await updateUserSubscription(uid, {
                        status: "canceled",
                        plan: "basic",
                        id: null,
                        current_period_start: null,
                        current_period_end: null,
                        cancel_at_period_end: false,
                    });

                    console.log(`✅ subscription.deleted → user ${uid} downgraded to Basic`);
                    break;
                }

                default:
                    console.log(`Unhandled event type: ${event.type}`);
            }
        } catch (err) {
            console.error(`❌ Error handling ${event.type}:`, err);
            res.status(500).send("Internal error");
            return;
        }

        // Always return 200 to acknowledge receipt, even if we didn't handle the event
        res.status(200).json({ received: true });
    },
);
