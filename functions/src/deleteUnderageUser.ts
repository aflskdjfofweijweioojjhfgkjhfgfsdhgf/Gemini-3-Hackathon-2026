/**
 * @module deleteUnderageUser
 *
 * Callable Cloud Function that deletes an underage user's account.
 *
 * When a user self-reports as under 18 via the age gate in the consent
 * flow, the client calls this function to:
 *   1. Recursively delete the user's Firestore document and all
 *      subcollections (`resumeNodes`, `resumeIndex`, `legalConsents`, etc.)
 *   2. Delete the user's Firebase Auth account
 *
 * The function requires an authenticated caller and only deletes the
 * caller's own data — no user can delete another user's account.
 *
 * No age or date-of-birth data is received or stored; the client
 * performs the age check locally and calls this function only when
 * deletion is needed.
 */

import * as admin from "firebase-admin";
import { HttpsError, onCall } from "firebase-functions/v2/https";

// Ensure admin is initialized (safe to call multiple times via getApp check)
if (!admin.apps.length) {
    admin.initializeApp();
}

const db = admin.firestore();

export const deleteUnderageUser = onCall(async (request) => {
    // ── Auth guard ──────────────────────────────────────────
    const uid = request.auth?.uid;
    if (!uid) {
        throw new HttpsError(
            "unauthenticated",
            "Must be signed in to delete account.",
        );
    }

    console.log(`🗑️  deleteUnderageUser called by ${uid}`);

    try {
        // ── Delete Firestore data ───────────────────────────
        // recursiveDelete handles subcollections automatically
        const userDocRef = db.collection("users").doc(uid);
        await db.recursiveDelete(userDocRef);
        console.log(`✅ Firestore data deleted for ${uid}`);

        // ── Delete Auth account ─────────────────────────────
        await admin.auth().deleteUser(uid);
        console.log(`✅ Auth account deleted for ${uid}`);

        return { deleted: true };
    } catch (err) {
        console.error(`❌ deleteUnderageUser failed for ${uid}:`, err);
        throw new HttpsError(
            "internal",
            "Failed to delete account. Please contact support.",
        );
    }
});
