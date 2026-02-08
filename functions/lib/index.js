"use strict";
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
var __createBinding = (this && this.__createBinding) || (Object.create ? (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    var desc = Object.getOwnPropertyDescriptor(m, k);
    if (!desc || ("get" in desc ? !m.__esModule : desc.writable || desc.configurable)) {
      desc = { enumerable: true, get: function() { return m[k]; } };
    }
    Object.defineProperty(o, k2, desc);
}) : (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    o[k2] = m[k];
}));
var __setModuleDefault = (this && this.__setModuleDefault) || (Object.create ? (function(o, v) {
    Object.defineProperty(o, "default", { enumerable: true, value: v });
}) : function(o, v) {
    o["default"] = v;
});
var __importStar = (this && this.__importStar) || (function () {
    var ownKeys = function(o) {
        ownKeys = Object.getOwnPropertyNames || function (o) {
            var ar = [];
            for (var k in o) if (Object.prototype.hasOwnProperty.call(o, k)) ar[ar.length] = k;
            return ar;
        };
        return ownKeys(o);
    };
    return function (mod) {
        if (mod && mod.__esModule) return mod;
        var result = {};
        if (mod != null) for (var k = ownKeys(mod), i = 0; i < k.length; i++) if (k[i] !== "default") __createBinding(result, mod, k[i]);
        __setModuleDefault(result, mod);
        return result;
    };
})();
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.stripeWebhook = exports.deleteUnderageUser = void 0;
const admin = __importStar(require("firebase-admin"));
const params_1 = require("firebase-functions/params");
const https_1 = require("firebase-functions/v2/https");
const stripe_1 = __importDefault(require("stripe"));
// Re-export other Cloud Functions
var deleteUnderageUser_1 = require("./deleteUnderageUser");
Object.defineProperty(exports, "deleteUnderageUser", { enumerable: true, get: function () { return deleteUnderageUser_1.deleteUnderageUser; } });
// ── Firebase Admin ──────────────────────────────────────────
if (!admin.apps.length) {
    admin.initializeApp();
}
const db = admin.firestore();
// ── Secrets (Cloud Secret Manager) ──────────────────────────
const stripeSecretKey = (0, params_1.defineSecret)("STRIPE_SECRET_KEY");
const stripeWebhookSecret = (0, params_1.defineSecret)("STRIPE_WEBHOOK_SECRET");
// ── Helpers ─────────────────────────────────────────────────
/**
 * Writes subscription fields to a user's Firestore profile.
 * Uses merge to avoid clobbering other profile data.
 *
 * @param uid - Firebase user ID
 * @param sub - Subscription fields to write
 */
async function updateUserSubscription(uid, sub) {
    const ref = db.collection("users").doc(uid);
    const updateData = {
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
function mapStripeStatus(status) {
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
exports.stripeWebhook = (0, https_1.onRequest)({
    // Allow Stripe's raw body through for signature verification
    invoker: "public",
    secrets: [stripeSecretKey, stripeWebhookSecret],
}, async (req, res) => {
    var _a, _b, _c;
    // Only accept POST
    if (req.method !== "POST") {
        res.status(405).send("Method Not Allowed");
        return;
    }
    // ── Verify Signature ──────────────────────────────────
    const stripe = new stripe_1.default(stripeSecretKey.value());
    const sig = req.headers["stripe-signature"];
    if (!sig) {
        res.status(400).send("Missing stripe-signature header");
        return;
    }
    let event;
    try {
        event = stripe.webhooks.constructEvent(req.rawBody, sig, stripeWebhookSecret.value());
    }
    catch (err) {
        console.error("⚠️  Webhook signature verification failed:", err);
        res.status(400).send("Webhook signature verification failed");
        return;
    }
    // ── Handle Events ─────────────────────────────────────
    try {
        switch (event.type) {
            // ── Checkout Complete ──────────────────────────────
            case "checkout.session.completed": {
                const session = event.data.object;
                // client_reference_id is the Firebase UID we passed from the frontend
                const uid = session.client_reference_id;
                if (!uid) {
                    console.warn("checkout.session.completed: no client_reference_id");
                    break;
                }
                // Fetch the full subscription from Stripe to get period dates
                const subscriptionId = typeof session.subscription === "string"
                    ? session.subscription
                    : (_a = session.subscription) === null || _a === void 0 ? void 0 : _a.id;
                if (!subscriptionId) {
                    console.warn("checkout.session.completed: no subscription ID");
                    break;
                }
                const subscription = await stripe.subscriptions.retrieve(subscriptionId);
                await updateUserSubscription(uid, {
                    status: mapStripeStatus(subscription.status),
                    plan: "pro",
                    customer: typeof session.customer === "string"
                        ? session.customer
                        : (_c = (_b = session.customer) === null || _b === void 0 ? void 0 : _b.id) !== null && _c !== void 0 ? _c : null,
                    id: subscriptionId,
                    current_period_start: subscription.current_period_start * 1000,
                    current_period_end: subscription.current_period_end * 1000,
                    cancel_at_period_end: subscription.cancel_at_period_end,
                });
                console.log(`✅ checkout.session.completed → user ${uid} upgraded to Pro`);
                break;
            }
            // ── Subscription Updated ──────────────────────────
            case "customer.subscription.updated": {
                const subscription = event.data
                    .object;
                // Look up user by Stripe customer ID
                const customerId = typeof subscription.customer === "string"
                    ? subscription.customer
                    : subscription.customer.id;
                const userSnap = await db
                    .collection("users")
                    .where("subscription.customer", "==", customerId)
                    .limit(1)
                    .get();
                if (userSnap.empty) {
                    console.warn(`subscription.updated: no user with stripeCustomerId ${customerId}`);
                    break;
                }
                const uid = userSnap.docs[0].id;
                const status = mapStripeStatus(subscription.status);
                await updateUserSubscription(uid, {
                    status,
                    plan: status === "canceled" ? "basic" : "pro",
                    current_period_start: subscription.current_period_start * 1000,
                    current_period_end: subscription.current_period_end * 1000,
                    cancel_at_period_end: subscription.cancel_at_period_end,
                });
                console.log(`✅ subscription.updated → user ${uid} status: ${status}`);
                break;
            }
            // ── Subscription Deleted ──────────────────────────
            case "customer.subscription.deleted": {
                const subscription = event.data
                    .object;
                const customerId = typeof subscription.customer === "string"
                    ? subscription.customer
                    : subscription.customer.id;
                const userSnap = await db
                    .collection("users")
                    .where("subscription.customer", "==", customerId)
                    .limit(1)
                    .get();
                if (userSnap.empty) {
                    console.warn(`subscription.deleted: no user with customer ${customerId}`);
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
    }
    catch (err) {
        console.error(`❌ Error handling ${event.type}:`, err);
        res.status(500).send("Internal error");
        return;
    }
    // Always return 200 to acknowledge receipt, even if we didn't handle the event
    res.status(200).json({ received: true });
});
//# sourceMappingURL=index.js.map