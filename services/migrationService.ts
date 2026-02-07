import {
    FirestoreResumeDoc,
    METADATA_KEYS,
    ResumeNode,
} from '../types';
import { getResumesLocal } from '../utils/storage';
import { getNodeShallow, saveNode } from './firestoreService';

/**
 * One-time migration that converts existing FirestoreResumeDoc records
 * (from localStorage) into ResumeNode records in Firestore.
 *
 * Each existing resume becomes a root node:
 * - parentId = null
 * - rootId = self
 * - branchName = "main"
 * - Metadata is populated from existing data
 * - Version history and feedback are preserved
 *
 * Safe to run multiple times — skips resumes that already exist in Firestore.
 *
 * @param uid - Firebase user ID to associate with migrated nodes
 * @returns Number of resumes successfully migrated
 */
export async function migrateResumesToNodes(uid: string): Promise<number> {
    const oldResumes = getResumesLocal();
    let migrated = 0;

    for (const resume of oldResumes) {
        // Check if already migrated to Firestore
        const existing = await getNodeShallow(uid, resume.id);
        if (existing) {
            console.log(`[migration] Skipping already-migrated resume: ${resume.id}`);
            continue;
        }

        const node = convertResumeDocToNode(resume, uid);
        const success = await saveNode(node);

        if (success) {
            migrated++;
            console.log(`[migration] Migrated resume "${resume.data.person.name}" → node ${node.id}`);
        } else {
            console.error(`[migration] Failed to migrate resume: ${resume.id}`);
        }
    }

    console.log(`[migration] Complete: ${migrated} resumes migrated, ${oldResumes.length - migrated} skipped or failed`);
    return migrated;
}

/**
 * Converts a single FirestoreResumeDoc to a ResumeNode.
 * Preserves the original ID so cross-references remain valid.
 */
function convertResumeDocToNode(doc: FirestoreResumeDoc, uid: string): ResumeNode {
    // Derive metadata from existing feedback data
    const latestFeedback = doc.feedback?.sort((a, b) => b.createdAt - a.createdAt)[0];

    return {
        id: doc.id,
        uid: doc.uid || uid,
        parentId: null,
        rootId: doc.id,
        branchName: 'main',
        description: 'Original resume (migrated)',
        data: doc.data,
        markdown: doc.markdown,
        metadata: {
            [METADATA_KEYS.status]: 'active',
            [METADATA_KEYS.charCount]: String(doc.markdown?.length || 0),
            ...(latestFeedback ? {
                [METADATA_KEYS.latestScore]: String(latestFeedback.result.overallScore),
                [METADATA_KEYS.latestPersona]: latestFeedback.persona,
            } : {}),
        },
        currentVersion: doc.currentVersion || 0,
        versions: doc.versions || [],
        feedback: doc.feedback || [],
        insights: [],
        createdAt: doc.createdAt,
        updatedAt: doc.updatedAt,
    };
}
