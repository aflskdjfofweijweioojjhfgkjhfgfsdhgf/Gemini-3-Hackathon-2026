"use strict";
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
Object.defineProperty(exports, "__esModule", { value: true });
exports.deleteUnderageUser = void 0;
const admin = __importStar(require("firebase-admin"));
const https_1 = require("firebase-functions/v2/https");
// Ensure admin is initialized (safe to call multiple times via getApp check)
if (!admin.apps.length) {
    admin.initializeApp();
}
const db = admin.firestore();
exports.deleteUnderageUser = (0, https_1.onCall)(async (request) => {
    var _a;
    // ── Auth guard ──────────────────────────────────────────
    const uid = (_a = request.auth) === null || _a === void 0 ? void 0 : _a.uid;
    if (!uid) {
        throw new https_1.HttpsError("unauthenticated", "Must be signed in to delete account.");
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
    }
    catch (err) {
        console.error(`❌ deleteUnderageUser failed for ${uid}:`, err);
        throw new https_1.HttpsError("internal", "Failed to delete account. Please contact support.");
    }
});
//# sourceMappingURL=deleteUnderageUser.js.map