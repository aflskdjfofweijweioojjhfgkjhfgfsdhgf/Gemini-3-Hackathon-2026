import { v4 as uuidv4 } from 'uuid';
import {
    ANALYSIS_COOLDOWN_MS,
    ActivityItem,
    FeedbackSnapshot,
    FieldDiff,
    NodeSummary,
    Persona,
    PromptKnobs,
    ResumeData,
    ResumeNode,
    ResumeVersion,
    RubricResult,
    StoredFeedback,
} from '../types';
import {
    addFeedbackEntry,
    addVersion,
    getFeedback,
    getNode,
    getVersions,
    updateIndexScores,
    updateNodeDoc,
    updateNodeSummary,
} from './firestoreService';

/**
 * Computes field-level diffs between two versions of resume data.
 * Compares work experience bullets, skills, and key fields.
 *
 * This is a pure function — no I/O, no async.
 */
export function computeDiff(oldData: ResumeData, newData: ResumeData): FieldDiff[] {
    const diffs: FieldDiff[] = [];

    // Compare person fields
    if (oldData.person.name !== newData.person.name) {
        diffs.push({ path: 'person.name', type: 'modify', oldValue: oldData.person.name, newValue: newData.person.name });
    }
    if (oldData.person.summary !== newData.person.summary) {
        diffs.push({ path: 'person.summary', type: 'modify', oldValue: oldData.person.summary || '', newValue: newData.person.summary || '' });
    }

    // Compare work experience
    const maxJobs = Math.max(oldData.workExperience.length, newData.workExperience.length);
    for (let i = 0; i < maxJobs; i++) {
        const oldJob = oldData.workExperience[i];
        const newJob = newData.workExperience[i];

        if (!oldJob && newJob) {
            diffs.push({ path: `workExperience[${i}]`, type: 'add', newValue: `${newJob.roleName} at ${newJob.worksFor.name}` });
            continue;
        }
        if (oldJob && !newJob) {
            diffs.push({ path: `workExperience[${i}]`, type: 'remove', oldValue: `${oldJob.roleName} at ${oldJob.worksFor.name}` });
            continue;
        }
        if (!oldJob || !newJob) continue;

        // Compare job title
        if (oldJob.roleName !== newJob.roleName) {
            diffs.push({ path: `workExperience[${i}].roleName`, type: 'modify', oldValue: oldJob.roleName, newValue: newJob.roleName });
        }

        // Compare responsibilities (bullets)
        const maxBullets = Math.max(oldJob.responsibilities.length, newJob.responsibilities.length);
        for (let j = 0; j < maxBullets; j++) {
            const oldBullet = oldJob.responsibilities[j];
            const newBullet = newJob.responsibilities[j];

            if (!oldBullet && newBullet) {
                diffs.push({ path: `workExperience[${i}].responsibilities[${j}]`, type: 'add', newValue: newBullet });
            } else if (oldBullet && !newBullet) {
                diffs.push({ path: `workExperience[${i}].responsibilities[${j}]`, type: 'remove', oldValue: oldBullet });
            } else if (oldBullet !== newBullet) {
                diffs.push({ path: `workExperience[${i}].responsibilities[${j}]`, type: 'modify', oldValue: oldBullet, newValue: newBullet });
            }
        }
    }

    // Compare skills
    const oldSkills = new Set(oldData.skills);
    const newSkills = new Set(newData.skills);

    newData.skills.forEach((skill, idx) => {
        if (!oldSkills.has(skill)) {
            diffs.push({ path: `skills[${idx}]`, type: 'add', newValue: skill });
        }
    });

    oldData.skills.forEach((skill, idx) => {
        if (!newSkills.has(skill)) {
            diffs.push({ path: `skills[${idx}]`, type: 'remove', oldValue: skill });
        }
    });

    return diffs;
}

/**
 * Creates a new version of the resume, storing the current state in version history.
 * Writes the version snapshot to the Firestore subcollection and updates
 * the node's current data and version counter.
 *
 * Call this before updating resume data.
 *
 * @param uid - Firebase user ID
 * @param nodeId - The resume node ID
 * @param newData - The new resume data to set as current
 * @returns The created ResumeVersion, or null if no changes detected or on failure
 */
export async function createVersion(
    uid: string,
    nodeId: string,
    newData: ResumeData
): Promise<ResumeVersion | null> {
    const node = await getNode(uid, nodeId);
    if (!node) return null;

    const currentVersion = node.currentVersion || 0;
    const diff = computeDiff(node.data, newData);

    // Only create a version if there are actual changes
    if (diff.length === 0) return null;

    const newVersion: ResumeVersion = {
        version: currentVersion + 1,
        data: node.data, // Store the OLD data as a snapshot
        timestamp: Date.now(),
        diff,
    };

    // Write version to subcollection
    const versionOk = await addVersion(uid, nodeId, newVersion);
    if (!versionOk) return null;

    // Update node document with new data and bumped version counter
    const updatedNode: ResumeNode = {
        ...node,
        data: newData,
        currentVersion: currentVersion + 1,
        updatedAt: Date.now(),
    };

    const docOk = await updateNodeDoc(updatedNode);
    if (!docOk) {
        console.error('[versionService] createVersion: version written but node update failed');
        return null;
    }

    // --- Denormalization: update nodeSummary ---
    const activityItem: ActivityItem = {
        id: `v${newVersion.version}`,
        type: 'version',
        timestamp: newVersion.timestamp,
        version: newVersion.version,
        diffSummary: {
            added: diff.filter(d => d.type === 'add').length,
            removed: diff.filter(d => d.type === 'remove').length,
            modified: diff.filter(d => d.type === 'modify').length,
        },
    };

    const existing = node.nodeSummary ?? {
        latestFeedback: {},
        latestVersion: null,
        recentActivity: [],
    };

    const updatedSummary: NodeSummary = {
        ...existing,
        latestVersion: { version: newVersion.version, timestamp: newVersion.timestamp },
        recentActivity: [activityItem, ...existing.recentActivity].slice(0, 10),
    };

    void updateNodeSummary(uid, nodeId, updatedSummary);

    return newVersion;
}

/**
 * Gets version history for a resume node.
 * Returns versions sorted by version number ascending (oldest first).
 *
 * @param uid - Firebase user ID
 * @param nodeId - The resume node ID
 * @returns Array of ResumeVersion entries
 */
export async function getVersionHistory(uid: string, nodeId: string): Promise<ResumeVersion[]> {
    return getVersions(uid, nodeId);
}

/**
 * Gets a specific version of the resume.
 *
 * @param uid - Firebase user ID
 * @param nodeId - The resume node ID
 * @param versionId - The version number to retrieve
 * @returns The matching ResumeVersion, or undefined if not found
 */
export async function getVersion(
    uid: string,
    nodeId: string,
    versionId: number
): Promise<ResumeVersion | undefined> {
    const versions = await getVersions(uid, nodeId);
    return versions.find(v => v.version === versionId);
}

// --- Feedback Persistence ---

/**
 * Saves feedback to the node's feedback subcollection.
 *
 * @param uid - Firebase user ID
 * @param nodeId - The resume node ID
 * @param persona - Which persona generated this feedback
 * @param knobs - The prompt knobs used for analysis
 * @param result - The complete rubric result
 * @returns The created StoredFeedback, or null on failure
 */
export async function saveFeedback(
    uid: string,
    nodeId: string,
    persona: Persona,
    knobs: PromptKnobs,
    result: RubricResult
): Promise<StoredFeedback | null> {
    const node = await getNode(uid, nodeId);
    if (!node) return null;

    const feedback: StoredFeedback = {
        id: uuidv4(),
        resumeId: nodeId,
        versionId: node.currentVersion || 0,
        persona,
        knobs,
        result,
        createdAt: Date.now(),
    };

    const success = await addFeedbackEntry(uid, nodeId, feedback);
    if (!success) return null;

    // --- Denormalization: update nodeSummary and resumeIndex ---
    const snapshot: FeedbackSnapshot = {
        id: feedback.id,
        score: result.overallScore,
        persona,
        createdAt: feedback.createdAt,
    };

    const activityItem: ActivityItem = {
        id: feedback.id,
        type: 'feedback',
        timestamp: feedback.createdAt,
        persona,
        score: result.overallScore,
        feedbackId: feedback.id,
    };

    const existing = node.nodeSummary ?? {
        latestFeedback: {},
        latestVersion: null,
        recentActivity: [],
    };

    const updatedSummary: NodeSummary = {
        ...existing,
        latestFeedback: {
            ...existing.latestFeedback,
            [persona]: snapshot,
        },
        recentActivity: [activityItem, ...existing.recentActivity].slice(0, 10),
    };

    // Count total analyses from the updated summary
    const analysisCount = Object.keys(updatedSummary.latestFeedback).reduce(
        (sum, _) => sum + 1,
        (existing.recentActivity.filter(a => a.type === 'feedback').length)
    );

    // Fire-and-forget: update nodeSummary and index in parallel
    void updateNodeSummary(uid, nodeId, updatedSummary);
    void updateIndexScores(uid, nodeId, persona, result.overallScore,
        existing.recentActivity.filter(a => a.type === 'feedback').length + 1
    );

    return feedback;
}

/**
 * Gets feedback history for a resume node, optionally filtered by persona.
 * Returns most recent first.
 *
 * @param uid - Firebase user ID
 * @param nodeId - The resume node ID
 * @param persona - Optional persona to filter by
 * @returns Array of StoredFeedback entries sorted by createdAt descending
 */
export async function getFeedbackHistory(
    uid: string,
    nodeId: string,
    persona?: Persona
): Promise<StoredFeedback[]> {
    const allFeedback = await getFeedback(uid, nodeId);

    if (persona) {
        return allFeedback.filter(f => f.persona === persona);
    }

    return allFeedback;
}

/**
 * Gets the most recent feedback for a specific persona.
 *
 * @param uid - Firebase user ID
 * @param nodeId - The resume node ID
 * @param persona - The persona to get latest feedback for
 * @returns The most recent StoredFeedback for the persona, or undefined
 */
export async function getLatestFeedback(
    uid: string,
    nodeId: string,
    persona: Persona
): Promise<StoredFeedback | undefined> {
    const history = await getFeedbackHistory(uid, nodeId, persona);
    return history[0];
}

// --- Rate Limiting ---

/**
 * Checks if analysis is allowed based on cooldown period.
 * Returns remaining cooldown in ms, or 0 if allowed.
 *
 * @param uid - Firebase user ID
 * @param nodeId - The resume node ID
 * @param persona - Which persona to check cooldown for
 * @returns Remaining cooldown in milliseconds, or 0 if allowed
 */
export async function getRemainingCooldown(
    uid: string,
    nodeId: string,
    persona: Persona
): Promise<number> {
    const latest = await getLatestFeedback(uid, nodeId, persona);
    if (!latest) return 0;

    const elapsed = Date.now() - latest.createdAt;
    const remaining = ANALYSIS_COOLDOWN_MS - elapsed;

    return remaining > 0 ? remaining : 0;
}

/**
 * Returns true if the user can run analysis (no cooldown active).
 *
 * @param uid - Firebase user ID
 * @param nodeId - The resume node ID
 * @param persona - Which persona to check
 * @returns true if analysis is allowed
 */
export async function canAnalyze(
    uid: string,
    nodeId: string,
    persona: Persona
): Promise<boolean> {
    return (await getRemainingCooldown(uid, nodeId, persona)) === 0;
}

/**
 * Formats remaining cooldown as a human-readable string.
 * Pure function — no I/O.
 */
export function formatCooldown(ms: number): string {
    const minutes = Math.floor(ms / 60000);
    const seconds = Math.floor((ms % 60000) / 1000);

    if (minutes > 0) {
        return `${minutes}m ${seconds}s`;
    }
    return `${seconds}s`;
}

// --- Version Restore ---

/**
 * Restores the resume to a specific version.
 * Creates a new version entry pointing to the restored state.
 *
 * @param uid - Firebase user ID
 * @param nodeId - The resume node ID
 * @param versionId - The version number to restore to
 * @returns true if restore succeeded
 */
export async function restoreToVersion(
    uid: string,
    nodeId: string,
    versionId: number
): Promise<boolean> {
    const node = await getNode(uid, nodeId);
    if (!node) return false;

    const targetVersion = node.versions.find(v => v.version === versionId);
    if (!targetVersion) return false;

    const currentVersion = node.currentVersion || 0;

    // Create a "restore" version entry
    const restoreVersion: ResumeVersion = {
        version: currentVersion + 1,
        data: node.data, // Snapshot current before restore
        timestamp: Date.now(),
        diff: computeDiff(node.data, targetVersion.data),
    };

    // Write the restore version to subcollection
    const versionOk = await addVersion(uid, nodeId, restoreVersion);
    if (!versionOk) return false;

    // Update node with restored data
    const updatedNode: ResumeNode = {
        ...node,
        data: targetVersion.data,
        currentVersion: currentVersion + 1,
        updatedAt: Date.now(),
    };

    const docOk = await updateNodeDoc(updatedNode);
    if (!docOk) {
        console.error('[versionService] restoreToVersion: version written but node update failed');
        return false;
    }

    console.log(`[versionService] Restored node ${nodeId} to version ${versionId}`);
    return true;
}

// --- Activity Timeline ---

/**
 * Generates a unified activity timeline combining feedback and version history.
 * Sorted by timestamp, most recent first.
 *
 * @param uid - Firebase user ID
 * @param nodeId - The resume node ID
 * @returns Array of ActivityItems sorted by timestamp descending
 */
export async function getActivityTimeline(uid: string, nodeId: string): Promise<ActivityItem[]> {
    const node = await getNode(uid, nodeId);
    if (!node) return [];

    const items: ActivityItem[] = [];

    // Add feedback items
    node.feedback.forEach(fb => {
        items.push({
            id: fb.id,
            type: 'feedback',
            timestamp: fb.createdAt,
            persona: fb.persona,
            score: fb.result.overallScore,
            feedbackId: fb.id,
        });
    });

    // Add version items
    node.versions.forEach(v => {
        const diffSummary = {
            added: v.diff.filter(d => d.type === 'add').length,
            removed: v.diff.filter(d => d.type === 'remove').length,
            modified: v.diff.filter(d => d.type === 'modify').length,
        };

        items.push({
            id: `version-${v.version}`,
            type: 'version',
            timestamp: v.timestamp,
            version: v.version,
            diffSummary,
        });
    });

    // Sort by timestamp, most recent first
    return items.sort((a, b) => b.timestamp - a.timestamp);
}
