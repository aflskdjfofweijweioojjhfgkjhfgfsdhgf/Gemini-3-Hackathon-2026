import {
    Unsubscribe,
    collection,
    deleteDoc,
    doc,
    getDoc,
    getDocs,
    onSnapshot,
    query,
    setDoc,
    updateDoc,
    where,
    writeBatch
} from 'firebase/firestore';
import { httpsCallable } from 'firebase/functions';
import {
    CreatedFor,
    DEFAULT_SUBSCRIPTION,
    DocumentType,
    FlowDoc,
    FlowGraphState,
    FlowIndexEntry,
    InsightSnapshot,
    LegalConsent,
    NodeSummary,
    Persona,
    ResumeIndexEntry,
    ResumeNode,
    ResumeVersion,
    StoredFeedback,
    UserProfile
} from '../types';
import { db, functions } from './firebase';

// ============================================================
// Account deletion (underage user age gate)
// ============================================================

/**
 * Calls the `deleteUnderageUser` Cloud Function to delete the
 * caller's Firestore data and Firebase Auth account.
 *
 * Used by the consent flow age gate when a user self-reports as
 * under 18. No age or DOB data is sent to the server.
 *
 * @returns true if the account was successfully deleted
 */
export async function deleteUnderageAccount(): Promise<boolean> {
    try {
        const fn = httpsCallable(functions, 'deleteUnderageUser');
        await fn();
        return true;
    } catch (err) {
        console.error('[firestoreService] deleteUnderageAccount failed:', err);
        return false;
    }
}

// ============================================================
// Collection path helpers
// ============================================================

/**
 * Returns the Firestore collection reference for a user's resume nodes.
 *
 * Path: `users/{uid}/resumeNodes`
 */
function nodesCol(uid: string) {
    return collection(db, 'users', uid, 'resumeNodes');
}

/**
 * Returns the Firestore document reference for a single resume node.
 *
 * Path: `users/{uid}/resumeNodes/{nodeId}`
 */
function nodeDoc(uid: string, nodeId: string) {
    return doc(db, 'users', uid, 'resumeNodes', nodeId);
}

/**
 * Returns the Firestore collection reference for a node's version snapshots.
 *
 * Path: `users/{uid}/resumeNodes/{nodeId}/versions`
 */
function versionsCol(uid: string, nodeId: string) {
    return collection(db, 'users', uid, 'resumeNodes', nodeId, 'versions');
}

/**
 * Returns the Firestore collection reference for a node's feedback entries.
 *
 * Path: `users/{uid}/resumeNodes/{nodeId}/feedback`
 */
function feedbackCol(uid: string, nodeId: string) {
    return collection(db, 'users', uid, 'resumeNodes', nodeId, 'feedback');
}

/**
 * Returns the Firestore collection reference for a node's insight snapshots.
 *
 * Path: `users/{uid}/resumeNodes/{nodeId}/insights`
 */
function insightsCol(uid: string, nodeId: string) {
    return collection(db, 'users', uid, 'resumeNodes', nodeId, 'insights');
}

/**
 * Returns the Firestore collection reference for a user's resume index.
 *
 * Path: `users/{uid}/resumeIndex`
 */
function indexCol(uid: string) {
    return collection(db, 'users', uid, 'resumeIndex');
}

/**
 * Returns the Firestore document reference for a single resume index entry.
 *
 * Path: `users/{uid}/resumeIndex/{nodeId}`
 */
function indexDoc(uid: string, nodeId: string) {
    return doc(db, 'users', uid, 'resumeIndex', nodeId);
}

// ============================================================
// Legal Consent
// ============================================================

/**
 * Returns the Firestore collection reference for a user's legal consents.
 *
 * Path: `users/{uid}/legalConsents`
 */
function consentCol(uid: string) {
    return collection(db, 'users', uid, 'legalConsents');
}

/**
 * Saves a legal consent record to Firestore.
 * Uses a deterministic document ID based on document type so that
 * re-accepting the same document overwrites the previous record.
 *
 * @param consent - The complete LegalConsent object to persist
 * @returns true if the write succeeded
 */
export async function saveLegalConsent(consent: LegalConsent): Promise<boolean> {
    try {
        const docRef = doc(consentCol(consent.uid), consent.documentType);
        await setDoc(docRef, { ...consent, id: consent.documentType });
        return true;
    } catch (err) {
        console.error('[firestoreService] saveLegalConsent failed:', err);
        return false;
    }
}

/**
 * Reads all legal consent records for a user.
 *
 * @param uid - Firebase user ID
 * @returns Array of LegalConsent records
 */
export async function getUserConsents(uid: string): Promise<LegalConsent[]> {
    try {
        const snap = await getDocs(consentCol(uid));
        return snap.docs.map(d => d.data() as LegalConsent);
    } catch (err) {
        console.error('[firestoreService] getUserConsents failed:', err);
        return [];
    }
}

/**
 * Checks whether a user has accepted all required legal documents.
 *
 * @param uid - Firebase user ID
 * @returns true if consent records exist for both privacy_policy and terms_and_conditions
 */
export async function hasAcceptedAll(uid: string): Promise<boolean> {
    const consents = await getUserConsents(uid);
    const accepted = new Set(consents.map(c => c.documentType));
    const required: DocumentType[] = ['privacy_policy', 'terms_and_conditions'];
    return required.every(t => accepted.has(t));
}

// ============================================================
// User Profile
// ============================================================

/**
 * Returns the Firestore document reference for a user's profile.
 *
 * Path: `users/{uid}`
 */
function userDoc(uid: string) {
    return doc(db, 'users', uid);
}

/**
 * Reads a user's profile document from Firestore.
 *
 * @param uid - Firebase user ID
 * @returns The user profile, or null if it doesn't exist
 */
export async function getUserProfile(uid: string): Promise<UserProfile | null> {
    try {
        const snap = await getDoc(userDoc(uid));
        return snap.exists() ? (snap.data() as UserProfile) : null;
    } catch (err) {
        console.error('[firestoreService] getUserProfile failed:', err);
        return null;
    }
}

/**
 * Marks the user as having passed the age verification gate.
 *
 * Sets `ageVerified: true` on the user's profile document so the
 * age gate is not shown again on subsequent logins.
 *
 * @param uid - Firebase user ID
 * @returns true if the update succeeded
 */
export async function setAgeVerified(uid: string): Promise<boolean> {
    try {
        await updateDoc(userDoc(uid), { ageVerified: true, updatedAt: Date.now() });
        return true;
    } catch (err) {
        console.error('[firestoreService] setAgeVerified failed:', err);
        return false;
    }
}

/**
 * Checks whether the user has already passed the age verification gate.
 *
 * @param uid - Firebase user ID
 * @returns true if the user's profile has `ageVerified === true`
 */
export async function isAgeVerified(uid: string): Promise<boolean> {
    const profile = await getUserProfile(uid);
    return profile?.ageVerified === true;
}

/**
 * Creates a new user profile document with default Basic subscription.
 * Uses `setDoc` with merge to avoid overwriting if the doc already exists
 * (e.g. if a Cloud Function already wrote subscription data).
 *
 * @param uid - Firebase user ID
 * @param email - User's email from Firebase Auth
 * @param displayName - User's display name from Firebase Auth
 * @returns true if the write succeeded
 */
export async function createUserProfile(
    uid: string,
    email: string,
    displayName: string,
): Promise<boolean> {
    try {
        const now = Date.now();
        const profile: UserProfile = {
            uid,
            email,
            displayName,
            subscription: { ...DEFAULT_SUBSCRIPTION },
            createdAt: now,
            updatedAt: now,
        };
        await setDoc(userDoc(uid), profile, { merge: true });
        return true;
    } catch (err) {
        console.error('[firestoreService] createUserProfile failed:', err);
        return false;
    }
}

/**
 * Subscribes to realtime updates on a user's profile document.
 * Fires the callback immediately with the current data, then on every change.
 *
 * @param uid - Firebase user ID
 * @param callback - Called with the UserProfile (or null if doc doesn't exist)
 * @returns Unsubscribe function to stop listening
 */
export function onUserProfile(
    uid: string,
    callback: (profile: UserProfile | null) => void,
): Unsubscribe {
    return onSnapshot(userDoc(uid), (snap) => {
        callback(snap.exists() ? (snap.data() as UserProfile) : null);
    }, (err) => {
        console.error('[firestoreService] onUserProfile error:', err);
        callback(null);
    });
}

// ============================================================
// Node CRUD
// ============================================================

/**
 * Strips the embedded arrays from a ResumeNode before writing to Firestore.
 * Versions, feedback, and insights live in subcollections.
 */
function toFirestoreDoc(node: ResumeNode): Omit<ResumeNode, 'versions' | 'feedback' | 'insights'> {
    const { versions, feedback, insights, ...docData } = node;
    return docData;
}

/**
 * Saves a ResumeNode to Firestore.
 *
 * - The core document is written to `users/{uid}/resumeNodes/{nodeId}`
 * - Embedded `versions`, `feedback`, and `insights` arrays are written
 *   to their respective subcollections via a batched write.
 *
 * Fails safely: logs and returns false on error.
 *
 * @param node - The complete ResumeNode to persist
 * @returns true if the write succeeded, false otherwise
 */
export async function saveNode(node: ResumeNode): Promise<boolean> {
    try {
        const docRef = nodeDoc(node.uid, node.id);
        const batch = writeBatch(db);

        // Write the core document (without embedded arrays)
        batch.set(docRef, toFirestoreDoc(node));

        // Write subcollection entries
        for (const version of node.versions) {
            const vRef = doc(versionsCol(node.uid, node.id), String(version.version));
            batch.set(vRef, version);
        }

        for (const fb of node.feedback) {
            const fRef = doc(feedbackCol(node.uid, node.id), fb.id);
            batch.set(fRef, fb);
        }

        for (const insight of node.insights) {
            const iRef = doc(insightsCol(node.uid, node.id), insight.id);
            batch.set(iRef, insight);
        }

        await batch.commit();

        // Write the lightweight index entry for list pages
        const indexEntry: ResumeIndexEntry = {
            id: node.id,
            uid: node.uid,
            name: node.data.person.name || 'Untitled Resume',
            roleName: node.data.workExperience?.[0]?.roleName || '',
            branchName: node.branchName,
            createdAt: node.createdAt,
            updatedAt: node.updatedAt,
            analysisCount: 0,
            resumeTitle: node.resumeTitle ?? '',
            description: node.description ?? '',
            createdForOrg: node.createdFor?.organization ?? '',
            createdForUrl: node.createdFor?.url ?? '',
        };
        // Fire-and-forget — index write failure shouldn't block the main save
        void setDoc(indexDoc(node.uid, node.id), indexEntry).catch((err) => {
            console.error('[firestoreService] index entry write failed:', err);
        });

        return true;
    } catch (error) {
        console.error('[firestoreService] saveNode failed:', error);
        return false;
    }
}

/**
 * Updates only the core ResumeNode document fields (no subcollections).
 * Use this for metadata updates, content edits, or version counter bumps
 * where you don't need to rewrite subcollection entries.
 *
 * @param node - The ResumeNode with updated fields
 * @returns true if the write succeeded, false otherwise
 */
export async function updateNodeDoc(node: ResumeNode): Promise<boolean> {
    try {
        await setDoc(nodeDoc(node.uid, node.id), toFirestoreDoc(node));

        // Keep index entry in sync for card-relevant fields
        void updateDoc(indexDoc(node.uid, node.id), {
            name: node.data.person.name || 'Untitled Resume',
            roleName: node.data.workExperience?.[0]?.roleName || '',
            branchName: node.branchName,
            updatedAt: node.updatedAt,
            resumeTitle: node.resumeTitle ?? '',
            description: node.description ?? '',
            createdForOrg: node.createdFor?.organization ?? '',
            createdForUrl: node.createdFor?.url ?? '',
        }).catch(() => { /* index may not exist yet for legacy nodes */ });

        return true;
    } catch (error) {
        console.error('[firestoreService] updateNodeDoc failed:', error);
        return false;
    }
}

/**
 * Atomically updates card-editable fields on both the resumeNode document
 * and its corresponding resumeIndex entry. Used by inline card editing.
 *
 * @param uid - Firebase user ID
 * @param nodeId - Resume node ID
 * @param fields - Partial bag of editable card fields
 * @returns true if the batch write succeeded
 */
export async function updateResumeCardFields(
    uid: string,
    nodeId: string,
    fields: {
        resumeTitle?: string;
        description?: string;
        createdFor?: CreatedFor;
        jobPostingTitle?: string;
    },
): Promise<boolean> {
    try {
        const now = Date.now();
        const batch = writeBatch(db);

        // Build the node-level update
        const nodeUpdate: Record<string, unknown> = { updatedAt: now };
        if (fields.resumeTitle !== undefined) nodeUpdate.resumeTitle = fields.resumeTitle;
        if (fields.description !== undefined) nodeUpdate.description = fields.description;
        // Use dot-notation for createdFor subfields so we don't wipe siblings
        if (fields.createdFor?.organization !== undefined) {
            nodeUpdate['createdFor.organization'] = fields.createdFor.organization;
        }
        if (fields.createdFor?.url !== undefined) {
            nodeUpdate['createdFor.url'] = fields.createdFor.url;
        }

        batch.update(nodeDoc(uid, nodeId), nodeUpdate);

        // Build the index-level update (flattened card fields)
        const indexUpdate: Record<string, unknown> = { updatedAt: now };
        if (fields.resumeTitle !== undefined) indexUpdate.resumeTitle = fields.resumeTitle;
        if (fields.description !== undefined) indexUpdate.description = fields.description;
        if (fields.createdFor?.organization !== undefined) {
            indexUpdate.createdForOrg = fields.createdFor.organization;
        }
        if (fields.createdFor?.url !== undefined) {
            indexUpdate.createdForUrl = fields.createdFor.url;
        }
        if (fields.jobPostingTitle !== undefined) {
            nodeUpdate['createdFor.jobPostingTitle'] = fields.jobPostingTitle;
            indexUpdate.jobPostingTitle = fields.jobPostingTitle;
        }

        batch.update(indexDoc(uid, nodeId), indexUpdate);

        await batch.commit();
        return true;
    } catch (error) {
        console.error('[firestoreService] updateResumeCardFields failed:', error);
        return false;
    }
}

/**
 * Reads a single ResumeNode from Firestore and hydrates its subcollections.
 *
 * @param uid - Firebase user ID (path segment for isolation)
 * @param nodeId - The resume node ID
 * @returns The full ResumeNode with versions/feedback/insights, or null if not found
 */
export async function getNode(uid: string, nodeId: string): Promise<ResumeNode | null> {
    try {
        const snap = await getDoc(nodeDoc(uid, nodeId));
        if (!snap.exists()) return null;

        const data = snap.data() as Omit<ResumeNode, 'versions' | 'feedback' | 'insights'>;

        // Hydrate subcollections in parallel
        const [versions, feedback, insights] = await Promise.all([
            getVersions(uid, nodeId),
            getFeedback(uid, nodeId),
            getInsights(uid, nodeId),
        ]);

        return { ...data, versions, feedback, insights } as ResumeNode;
    } catch (error) {
        console.error('[firestoreService] getNode failed:', error);
        return null;
    }
}

/**
 * Reads a ResumeNode document without hydrating subcollections.
 * Faster when you only need the core fields (metadata, current data, tree structure).
 *
 * @param uid - Firebase user ID
 * @param nodeId - The resume node ID
 * @returns The ResumeNode with empty arrays for versions/feedback/insights, or null
 */
export async function getNodeShallow(uid: string, nodeId: string): Promise<ResumeNode | null> {
    try {
        const snap = await getDoc(nodeDoc(uid, nodeId));
        if (!snap.exists()) return null;

        const data = snap.data() as Omit<ResumeNode, 'versions' | 'feedback' | 'insights'>;
        return { ...data, versions: [], feedback: [], insights: [] } as ResumeNode;
    } catch (error) {
        console.error('[firestoreService] getNodeShallow failed:', error);
        return null;
    }
}

/**
 * Returns all resume nodes for a user.
 * Nodes are returned as shallow documents (no subcollection hydration)
 * for performance on list views and tree rendering.
 *
 * @param uid - Firebase user ID
 * @returns Array of shallow ResumeNodes
 */
export async function getNodesByUid(uid: string): Promise<ResumeNode[]> {
    try {
        const snap = await getDocs(nodesCol(uid));
        return snap.docs.map(d => ({
            ...d.data(),
            versions: [],
            feedback: [],
            insights: [],
        } as ResumeNode));
    } catch (error) {
        console.error('[firestoreService] getNodesByUid failed:', error);
        return [];
    }
}

/**
 * Returns all nodes in a tree, identified by the root's ID.
 * Uses a Firestore `where('rootId', '==', rootId)` query.
 * Returns shallow documents.
 *
 * @param uid - Firebase user ID
 * @param rootId - The root ancestor ID of the tree
 * @returns Array of shallow ResumeNodes in the tree
 */
export async function getNodesByRoot(uid: string, rootId: string): Promise<ResumeNode[]> {
    try {
        const q = query(nodesCol(uid), where('rootId', '==', rootId));
        const snap = await getDocs(q);
        return snap.docs.map(d => ({
            ...d.data(),
            versions: [],
            feedback: [],
            insights: [],
        } as ResumeNode));
    } catch (error) {
        console.error('[firestoreService] getNodesByRoot failed:', error);
        return [];
    }
}

/**
 * Deletes a resume node and all its subcollection documents.
 *
 * Firestore does not cascade-delete subcollections, so we must
 * explicitly read and delete each subcollection document.
 *
 * @param uid - Firebase user ID
 * @param nodeId - The resume node ID to delete
 * @returns true if deletion succeeded, false otherwise
 */
export async function deleteNode(uid: string, nodeId: string): Promise<boolean> {
    try {
        const batch = writeBatch(db);

        // Delete subcollection documents
        const subcollections = [
            versionsCol(uid, nodeId),
            feedbackCol(uid, nodeId),
            insightsCol(uid, nodeId),
        ];

        for (const col of subcollections) {
            const snap = await getDocs(col);
            snap.docs.forEach(d => batch.delete(d.ref));
        }

        // Delete the parent document and index entry
        batch.delete(nodeDoc(uid, nodeId));
        batch.delete(indexDoc(uid, nodeId));

        await batch.commit();
        return true;
    } catch (error) {
        console.error('[firestoreService] deleteNode failed:', error);
        return false;
    }
}

// ============================================================
// Subcollection CRUD
// ============================================================

/**
 * Adds a version snapshot to a node's versions subcollection.
 *
 * @param uid - Firebase user ID
 * @param nodeId - The resume node ID
 * @param version - The version snapshot to persist
 * @returns true if the write succeeded
 */
export async function addVersion(
    uid: string,
    nodeId: string,
    version: ResumeVersion
): Promise<boolean> {
    try {
        const vRef = doc(versionsCol(uid, nodeId), String(version.version));
        await setDoc(vRef, version);
        return true;
    } catch (error) {
        console.error('[firestoreService] addVersion failed:', error);
        return false;
    }
}

/**
 * Returns all version snapshots for a node, sorted by version number ascending.
 */
export async function getVersions(uid: string, nodeId: string): Promise<ResumeVersion[]> {
    try {
        const snap = await getDocs(versionsCol(uid, nodeId));
        return snap.docs
            .map(d => d.data() as ResumeVersion)
            .sort((a, b) => a.version - b.version);
    } catch (error) {
        console.error('[firestoreService] getVersions failed:', error);
        return [];
    }
}

/**
 * Adds a feedback entry to a node's feedback subcollection.
 *
 * @param uid - Firebase user ID
 * @param nodeId - The resume node ID
 * @param feedback - The feedback entry to persist
 * @returns true if the write succeeded
 */
export async function addFeedbackEntry(
    uid: string,
    nodeId: string,
    feedback: StoredFeedback
): Promise<boolean> {
    try {
        const fRef = doc(feedbackCol(uid, nodeId), feedback.id);
        await setDoc(fRef, feedback);
        return true;
    } catch (error) {
        console.error('[firestoreService] addFeedbackEntry failed:', error);
        return false;
    }
}

/**
 * Returns all feedback entries for a node, sorted by creation date descending.
 */
export async function getFeedback(uid: string, nodeId: string): Promise<StoredFeedback[]> {
    try {
        const snap = await getDocs(feedbackCol(uid, nodeId));
        return snap.docs
            .map(d => d.data() as StoredFeedback)
            .sort((a, b) => b.createdAt - a.createdAt);
    } catch (error) {
        console.error('[firestoreService] getFeedback failed:', error);
        return [];
    }
}

/**
 * Adds an insight snapshot to a node's insights subcollection.
 *
 * @param uid - Firebase user ID
 * @param nodeId - The resume node ID
 * @param insight - The insight snapshot to persist
 * @returns true if the write succeeded
 */
export async function addInsightEntry(
    uid: string,
    nodeId: string,
    insight: InsightSnapshot
): Promise<boolean> {
    try {
        const iRef = doc(insightsCol(uid, nodeId), insight.id);
        await setDoc(iRef, insight);
        return true;
    } catch (error) {
        console.error('[firestoreService] addInsightEntry failed:', error);
        return false;
    }
}

/**
 * Returns all insight snapshots for a node, sorted by capture date descending.
 */
export async function getInsights(uid: string, nodeId: string): Promise<InsightSnapshot[]> {
    try {
        const snap = await getDocs(insightsCol(uid, nodeId));
        return snap.docs
            .map(d => d.data() as InsightSnapshot)
            .sort((a, b) => b.capturedAt - a.capturedAt);
    } catch (error) {
        console.error('[firestoreService] getInsights failed:', error);
        return [];
    }
}

// ============================================================
// Resume Index CRUD
// ============================================================

/**
 * Writes a full ResumeIndexEntry to the resumeIndex collection.
 * Used on resume creation and when core card fields change (name, role).
 *
 * @param uid - Firebase user ID
 * @param entry - The index entry to write
 * @returns true if the write succeeded
 */
export async function setIndexEntry(
    uid: string,
    entry: ResumeIndexEntry
): Promise<boolean> {
    try {
        await setDoc(indexDoc(uid, entry.id), entry);
        return true;
    } catch (error) {
        console.error('[firestoreService] setIndexEntry failed:', error);
        return false;
    }
}

/**
 * Fetches multiple ResumeIndexEntry documents by their IDs.
 *
 * Used by the FlowCanvas to hydrate resume cards for all resumes
 * in a flow's `sourceResumeIds` array.
 *
 * @param uid - Firebase user ID
 * @param ids - Array of resume node IDs to fetch
 * @returns Array of found ResumeIndexEntry objects (missing IDs are skipped)
 */
export async function getResumeIndexEntries(
    uid: string,
    ids: string[]
): Promise<ResumeIndexEntry[]> {
    if (ids.length === 0) return [];
    try {
        const snaps = await Promise.all(
            ids.map(id => getDoc(indexDoc(uid, id)))
        );
        return snaps
            .filter(s => s.exists())
            .map(s => s.data() as ResumeIndexEntry);
    } catch (error) {
        console.error('[firestoreService] getResumeIndexEntries failed:', error);
        return [];
    }
}

/**
 * Deletes a resume index entry. Called when a resume node is deleted.
 *
 * @param uid - Firebase user ID
 * @param nodeId - The resume node ID
 * @returns true if deletion succeeded
 */
export async function deleteIndexEntry(
    uid: string,
    nodeId: string
): Promise<boolean> {
    try {
        await deleteDoc(indexDoc(uid, nodeId));
        return true;
    } catch (error) {
        console.error('[firestoreService] deleteIndexEntry failed:', error);
        return false;
    }
}

/**
 * Updates only the score-related fields on a resume index entry.
 * Uses Firestore dot-notation for targeted field updates.
 *
 * @param uid - Firebase user ID
 * @param nodeId - The resume node ID
 * @param persona - Which persona's score to update
 * @param score - The new overall score
 * @param analysisCount - The updated total analysis count
 */
export async function updateIndexScores(
    uid: string,
    nodeId: string,
    persona: Persona,
    score: number,
    analysisCount: number
): Promise<boolean> {
    try {
        await updateDoc(indexDoc(uid, nodeId), {
            [`latestScores.${persona}`]: score,
            analysisCount,
            updatedAt: Date.now(),
        });
        return true;
    } catch (error) {
        console.error('[firestoreService] updateIndexScores failed:', error);
        return false;
    }
}

/**
 * Updates the denormalized NodeSummary on a resume node document.
 * Uses Firestore dot-notation so only the nodeSummary field is touched.
 *
 * @param uid - Firebase user ID
 * @param nodeId - The resume node ID
 * @param summary - The updated NodeSummary object
 */
export async function updateNodeSummary(
    uid: string,
    nodeId: string,
    summary: NodeSummary
): Promise<boolean> {
    try {
        await updateDoc(nodeDoc(uid, nodeId), {
            nodeSummary: summary,
        });
        return true;
    } catch (error) {
        console.error('[firestoreService] updateNodeSummary failed:', error);
        return false;
    }
}

// ============================================================
// Realtime Listeners
// ============================================================

/**
 * Subscribes to all resume nodes for a user.
 * The callback fires immediately with cached data, then again
 * whenever the collection changes on the server.
 *
 * @param uid - Firebase user ID
 * @param callback - Receives the full array of shallow ResumeNodes on each change
 * @returns Unsubscribe function — call it in your useEffect cleanup
 */
export function onNodesChange(
    uid: string,
    callback: (nodes: ResumeNode[]) => void
): Unsubscribe {
    return onSnapshot(nodesCol(uid), (snap) => {
        const nodes = snap.docs.map(d => ({
            ...d.data(),
            versions: [],
            feedback: [],
            insights: [],
        } as ResumeNode));
        callback(nodes);
    }, (error) => {
        console.error('[firestoreService] onNodesChange error:', error);
    });
}

/**
 * Subscribes to a single resume node document.
 * Delivers shallow data (no subcollections).
 *
 * @param uid - Firebase user ID
 * @param nodeId - The resume node ID
 * @param callback - Receives the ResumeNode (or null if deleted) on each change
 * @returns Unsubscribe function
 */
export function onNodeChange(
    uid: string,
    nodeId: string,
    callback: (node: ResumeNode | null) => void
): Unsubscribe {
    return onSnapshot(nodeDoc(uid, nodeId), (snap) => {
        if (!snap.exists()) {
            callback(null);
            return;
        }
        callback({
            ...snap.data(),
            versions: [],
            feedback: [],
            insights: [],
        } as ResumeNode);
    }, (error) => {
        console.error('[firestoreService] onNodeChange error:', error);
    });
}

/**
 * Subscribes to a node's feedback subcollection.
 * Returns entries sorted by createdAt descending (most recent first).
 *
 * @param uid - Firebase user ID
 * @param nodeId - The resume node ID
 * @param callback - Receives the full sorted array on each change
 * @returns Unsubscribe function
 */
export function onFeedbackChange(
    uid: string,
    nodeId: string,
    callback: (feedback: StoredFeedback[]) => void
): Unsubscribe {
    return onSnapshot(feedbackCol(uid, nodeId), (snap) => {
        const items = snap.docs
            .map(d => d.data() as StoredFeedback)
            .sort((a, b) => b.createdAt - a.createdAt);
        callback(items);
    }, (error) => {
        console.error('[firestoreService] onFeedbackChange error:', error);
    });
}

/**
 * Subscribes to a node's versions subcollection.
 * Returns entries sorted by version number ascending (oldest first).
 *
 * @param uid - Firebase user ID
 * @param nodeId - The resume node ID
 * @param callback - Receives the full sorted array on each change
 * @returns Unsubscribe function
 */
export function onVersionsChange(
    uid: string,
    nodeId: string,
    callback: (versions: ResumeVersion[]) => void
): Unsubscribe {
    return onSnapshot(versionsCol(uid, nodeId), (snap) => {
        const items = snap.docs
            .map(d => d.data() as ResumeVersion)
            .sort((a, b) => a.version - b.version);
        callback(items);
    }, (error) => {
        console.error('[firestoreService] onVersionsChange error:', error);
    });
}

/**
 * Subscribes to the resume index collection for a user.
 * Delivers lightweight ResumeIndexEntry documents for card rendering.
 *
 * @param uid - Firebase user ID
 * @param callback - Receives the full array of index entries on each change
 * @returns Unsubscribe function
 */
export function onIndexChange(
    uid: string,
    callback: (entries: ResumeIndexEntry[]) => void
): Unsubscribe {
    return onSnapshot(indexCol(uid), (snap) => {
        const entries = snap.docs.map(d => d.data() as ResumeIndexEntry);
        callback(entries);
    }, (error) => {
        console.error('[firestoreService] onIndexChange error:', error);
    });
}

/**
 * Reads a single feedback entry by ID from a node's feedback subcollection.
 * Used for drill-down when the user selects a past analysis from the timeline.
 *
 * @param uid - Firebase user ID
 * @param nodeId - The resume node ID
 * @param feedbackId - The specific feedback entry ID
 * @returns The StoredFeedback, or null if not found
 */
export async function getFeedbackById(
    uid: string,
    nodeId: string,
    feedbackId: string
): Promise<StoredFeedback | null> {
    try {
        const snap = await getDoc(doc(feedbackCol(uid, nodeId), feedbackId));
        return snap.exists() ? (snap.data() as StoredFeedback) : null;
    } catch (error) {
        console.error('[firestoreService] getFeedbackById failed:', error);
        return null;
    }
}

// ============================================================
// Flows
// ============================================================

/**
 * Returns the Firestore collection reference for a user's flows.
 *
 * Path: `users/{uid}/flows`
 */
function flowsCol(uid: string) {
    return collection(db, 'users', uid, 'flows');
}

/**
 * Returns the Firestore document reference for a single flow.
 *
 * Path: `users/{uid}/flows/{flowId}`
 */
function flowDoc(uid: string, flowId: string) {
    return doc(db, 'users', uid, 'flows', flowId);
}

/**
 * Returns the Firestore collection reference for a user's flow index.
 *
 * Path: `users/{uid}/flowIndex`
 */
function flowIndexCol(uid: string) {
    return collection(db, 'users', uid, 'flowIndex');
}

/**
 * Returns the Firestore document reference for a single flow index entry.
 *
 * Path: `users/{uid}/flowIndex/{flowId}`
 */
function flowIndexDoc(uid: string, flowId: string) {
    return doc(db, 'users', uid, 'flowIndex', flowId);
}

/**
 * Creates a new flow document and its corresponding index entry
 * in a single atomic batch write.
 *
 * @param flow - The complete FlowDoc to persist
 * @returns true if the write succeeded
 */
export async function createFlow(flow: FlowDoc): Promise<boolean> {
    try {
        const batch = writeBatch(db);
        batch.set(flowDoc(flow.uid, flow.id), flow);

        const indexEntry: FlowIndexEntry = {
            id: flow.id,
            uid: flow.uid,
            title: flow.title,
            sourceResumeCount: flow.sourceResumeIds.length,
            createdAt: flow.createdAt,
            updatedAt: flow.updatedAt,
        };
        batch.set(flowIndexDoc(flow.uid, flow.id), indexEntry);

        await batch.commit();
        return true;
    } catch (error) {
        console.error('[firestoreService] createFlow failed:', error);
        return false;
    }
}

/**
 * Updates job posting pipeline fields on an existing flow document.
 *
 * Called by FlowProcessingPage as the extraction/parsing pipeline progresses.
 * Updates the main flow doc and the index entry's display fields atomically.
 *
 * @param uid - Firebase user ID
 * @param flowId - The flow document ID
 * @param fields - Partial FlowDoc fields related to job posting processing
 * @returns true if the write succeeded
 */
export async function updateFlowJobPosting(
    uid: string,
    flowId: string,
    fields: {
        jobPostingRawText?: string;
        jobPostingStructured?: Record<string, unknown>;
        jobPostingStatus?: 'idle' | 'extracting' | 'parsing' | 'done' | 'error';
        jobPostingError?: string;
        jobPostingTitle?: string;
        jobPostingUrl?: string;
    },
): Promise<boolean> {
    try {
        const now = Date.now();
        const batch = writeBatch(db);

        // Build the update payload — only include defined fields
        const update: Record<string, unknown> = { updatedAt: now };
        if (fields.jobPostingRawText !== undefined) update.jobPostingRawText = fields.jobPostingRawText;
        if (fields.jobPostingStructured !== undefined) update.jobPostingStructured = fields.jobPostingStructured;
        if (fields.jobPostingStatus !== undefined) update.jobPostingStatus = fields.jobPostingStatus;
        if (fields.jobPostingError !== undefined) update.jobPostingError = fields.jobPostingError;
        if (fields.jobPostingTitle !== undefined) update.jobPostingTitle = fields.jobPostingTitle;
        if (fields.jobPostingUrl !== undefined) update.jobPostingUrl = fields.jobPostingUrl;

        batch.update(flowDoc(uid, flowId), update);

        // Also update index entry display fields if present
        const indexUpdate: Record<string, unknown> = { updatedAt: now };
        if (fields.jobPostingTitle !== undefined) indexUpdate.jobPostingTitle = fields.jobPostingTitle;
        if (fields.jobPostingUrl !== undefined) indexUpdate.jobPostingUrl = fields.jobPostingUrl;
        batch.update(flowIndexDoc(uid, flowId), indexUpdate);

        await batch.commit();
        return true;
    } catch (error) {
        console.error('[firestoreService] updateFlowJobPosting failed:', error);
        return false;
    }
}

/**
 * Reads a single flow document from Firestore.
 *
 * @param uid - Firebase user ID
 * @param flowId - The flow document ID
 * @returns The FlowDoc, or null if not found
 */
export async function getFlow(
    uid: string,
    flowId: string,
): Promise<FlowDoc | null> {
    try {
        const snap = await getDoc(flowDoc(uid, flowId));
        return snap.exists() ? (snap.data() as FlowDoc) : null;
    } catch (error) {
        console.error('[firestoreService] getFlow failed:', error);
        return null;
    }
}

/**
 * Updates the title of an existing flow and its index entry atomically.
 * Also bumps the `updatedAt` timestamp on both documents.
 *
 * @param uid - Firebase user ID
 * @param flowId - The flow document ID
 * @param title - The new title
 * @returns true if the write succeeded
 */
export async function updateFlowTitle(
    uid: string,
    flowId: string,
    title: string,
): Promise<boolean> {
    try {
        const now = Date.now();
        const batch = writeBatch(db);
        batch.update(flowDoc(uid, flowId), { title, updatedAt: now });
        batch.update(flowIndexDoc(uid, flowId), { title, updatedAt: now });
        await batch.commit();
        return true;
    } catch (error) {
        console.error('[firestoreService] updateFlowTitle failed:', error);
        return false;
    }
}

/**
 * Updates card-display fields on an existing flow and its index entry atomically.
 * Accepts any combination of description, jobPostingTitle, and jobPostingUrl.
 *
 * @param uid - Firebase user ID
 * @param flowId - The flow document ID
 * @param fields - Object containing the fields to update
 * @returns true if the write succeeded
 */
export async function updateFlowCardFields(
    uid: string,
    flowId: string,
    fields: {
        description?: string;
        jobPostingTitle?: string;
        jobPostingUrl?: string;
    },
): Promise<boolean> {
    try {
        const now = Date.now();
        const batch = writeBatch(db);

        const update: Record<string, unknown> = { updatedAt: now };
        if (fields.description !== undefined) update.description = fields.description;
        if (fields.jobPostingTitle !== undefined) update.jobPostingTitle = fields.jobPostingTitle;
        if (fields.jobPostingUrl !== undefined) update.jobPostingUrl = fields.jobPostingUrl;

        batch.update(flowDoc(uid, flowId), update);
        batch.update(flowIndexDoc(uid, flowId), update);
        await batch.commit();
        return true;
    } catch (error) {
        console.error('[firestoreService] updateFlowCardFields failed:', error);
        return false;
    }
}

/**
 * Persists the canvas UI state (expansions, filters, viewport) for a flow.
 *
 * Only updates the `graphState` field — no index update needed since
 * graph state is not displayed in the flow list.
 *
 * @param uid - Firebase user ID
 * @param flowId - The flow document ID
 * @param graphState - The serialised canvas UI state to persist
 * @returns true if the write succeeded
 */
export async function updateFlowGraphState(
    uid: string,
    flowId: string,
    graphState: FlowGraphState,
): Promise<boolean> {
    try {
        await updateDoc(flowDoc(uid, flowId), {
            graphState,
            updatedAt: Date.now(),
        });
        return true;
    } catch (error) {
        console.error('[firestoreService] updateFlowGraphState failed:', error);
        return false;
    }
}

/**
 * Deletes a flow and its index entry atomically.
 *
 * @param uid - Firebase user ID
 * @param flowId - The flow document ID
 * @returns true if the delete succeeded
 */
export async function deleteFlow(
    uid: string,
    flowId: string,
): Promise<boolean> {
    try {
        const batch = writeBatch(db);
        batch.delete(flowDoc(uid, flowId));
        batch.delete(flowIndexDoc(uid, flowId));
        await batch.commit();
        return true;
    } catch (error) {
        console.error('[firestoreService] deleteFlow failed:', error);
        return false;
    }
}

/**
 * Subscribes to the flow index collection for a user.
 * Delivers lightweight FlowIndexEntry documents for card rendering.
 *
 * @param uid - Firebase user ID
 * @param callback - Receives the full array of index entries on each change
 * @returns Unsubscribe function
 */
export function onFlowIndexChange(
    uid: string,
    callback: (entries: FlowIndexEntry[]) => void
): Unsubscribe {
    return onSnapshot(flowIndexCol(uid), (snap) => {
        const entries = snap.docs.map(d => d.data() as FlowIndexEntry);
        callback(entries);
    }, (error) => {
        console.error('[firestoreService] onFlowIndexChange error:', error);
    });
}
