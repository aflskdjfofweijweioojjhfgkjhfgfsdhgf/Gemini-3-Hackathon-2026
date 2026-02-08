import { v4 as uuidv4 } from 'uuid';
import {
    BlendOrigin,
    InsightSnapshot,
    METADATA_KEYS,
    Persona,
    RawTextSnapshot,
    ResumeData,
    ResumeMetadata,
    ResumeNode,
    RubricResult,
} from '../types';
import {
    addInsightEntry,
    getNode,
    getNodesByRoot,
    getNodesByUid,
    getNodeShallow,
    saveNode,
    updateNodeDoc,
} from './firestoreService';
import { computeDiff } from './versionService';

// ============================================================
// Tree Construction
// ============================================================

/**
 * Creates a new root (trunk) resume node.
 * This is the entry point when a user uploads a brand-new resume.
 *
 * @param uid - Firebase user ID
 * @param data - Parsed resume data
 * @param markdown - Raw markdown content
 * @param branchName - Display name for this trunk, defaults to "main"
 * @param metadata - Optional initial metadata key-value pairs
 * @param rawTextSnapshot - Optional sanitized raw text from the initial upload
 * @param cardFields - Optional AI-inferred card metadata (title, description, org)
 * @returns The created root ResumeNode, or null on failure
 */
export async function createRoot(
    uid: string,
    data: ResumeData,
    markdown: string,
    branchName: string = 'main',
    metadata: ResumeMetadata = {},
    rawTextSnapshot?: RawTextSnapshot,
    cardFields?: {
        resumeTitle?: string;
        description?: string;
        createdFor?: { organization?: string };
    },
): Promise<ResumeNode | null> {
    const id = uuidv4();
    const now = Date.now();

    const node: ResumeNode = {
        id,
        uid,
        parentId: null,
        rootId: id, // Root points to itself
        branchName,
        description: 'Original resume',
        data,
        markdown,
        metadata: {
            [METADATA_KEYS.status]: 'active',
            [METADATA_KEYS.charCount]: String(markdown.length),
            ...metadata,
        },
        rawTextSnapshot,
        currentVersion: 0,
        versions: [],
        feedback: [],
        insights: [],
        createdAt: now,
        updatedAt: now,
        ...(cardFields?.resumeTitle && { resumeTitle: cardFields.resumeTitle }),
        ...(cardFields?.description && { description: cardFields.description }),
        ...(cardFields?.createdFor && { createdFor: cardFields.createdFor }),
    };

    const success = await saveNode(node);
    return success ? node : null;
}

/**
 * Creates a new branch from an existing resume node.
 * Copies the parent's current data as the starting point for the branch.
 * Each branch starts at version 0 with its own independent history.
 *
 * @param uid - Firebase user ID (required for Firestore path)
 * @param parentId - ID of the node to branch from
 * @param branchName - User-facing name for this branch
 * @param description - Why this branch exists
 * @param metadata - Optional metadata overrides (inherits parent's metadata by default)
 * @returns The created branch ResumeNode, or null if parent not found or write fails
 */
export async function createBranch(
    uid: string,
    parentId: string,
    branchName: string,
    description: string,
    metadata?: Partial<ResumeMetadata>
): Promise<ResumeNode | null> {
    const parent = await getNodeShallow(uid, parentId);
    if (!parent) return null;

    const id = uuidv4();
    const now = Date.now();

    const node: ResumeNode = {
        id,
        uid,
        parentId,
        rootId: parent.rootId,
        branchName,
        description,
        data: structuredClone(parent.data),
        markdown: parent.markdown,
        metadata: {
            ...parent.metadata,
            [METADATA_KEYS.status]: 'draft',
            ...metadata,
        },
        forkPoint: parent.currentVersion,
        currentVersion: 0,
        versions: [],
        feedback: [],
        insights: [],
        createdAt: now,
        updatedAt: now,
    };

    const success = await saveNode(node);
    return success ? node : null;
}

/**
 * Creates a new node by blending N existing resumes via Gemini.
 * The blend result becomes a child of the first selected resume.
 *
 * @param uid - Firebase user ID (required for Firestore path)
 * @param sourceIds - IDs of all source resumes (first = primary parent)
 * @param blendedData - The resume data produced by Gemini blending
 * @param markdown - The blended markdown content
 * @param branchName - Display name for the blend result
 * @param metadata - Optional metadata for the blend node
 * @param prompt - Optional user instructions that guided the blend
 * @returns The created blend ResumeNode, or null on failure
 */
export async function blendResumes(
    uid: string,
    sourceIds: string[],
    blendedData: ResumeData,
    markdown: string,
    branchName: string,
    metadata?: ResumeMetadata,
    prompt?: string
): Promise<ResumeNode | null> {
    if (sourceIds.length < 2) {
        console.error('[branchService] blendResumes requires at least 2 source IDs');
        return null;
    }

    const primaryParent = await getNodeShallow(uid, sourceIds[0]);
    if (!primaryParent) {
        console.error('[branchService] Primary parent not found:', sourceIds[0]);
        return null;
    }

    const id = uuidv4();
    const now = Date.now();

    const blendOrigin: BlendOrigin = {
        sourceIds,
        blendedAt: now,
        prompt,
    };

    const node: ResumeNode = {
        id,
        uid,
        parentId: primaryParent.id,
        rootId: primaryParent.rootId,
        branchName,
        description: `Blended from ${sourceIds.length} resumes`,
        data: blendedData,
        markdown,
        metadata: {
            [METADATA_KEYS.status]: 'draft',
            [METADATA_KEYS.charCount]: String(markdown.length),
            ...metadata,
        },
        blendOrigin,
        forkPoint: primaryParent.currentVersion,
        currentVersion: 0,
        versions: [],
        feedback: [],
        insights: [],
        createdAt: now,
        updatedAt: now,
    };

    const success = await saveNode(node);
    return success ? node : null;
}

// ============================================================
// Tree Queries
// ============================================================

/**
 * Returns all nodes in a tree, identified by the root's ID.
 * Returns shallow documents (no subcollection hydration) for graph rendering.
 */
export async function getTree(uid: string, rootId: string): Promise<ResumeNode[]> {
    return getNodesByRoot(uid, rootId);
}

/**
 * Returns the direct children of a node.
 */
export async function getChildren(uid: string, nodeId: string): Promise<ResumeNode[]> {
    const allNodes = await getNodesByUid(uid);
    return allNodes.filter(n => n.parentId === nodeId);
}

/**
 * Walks the parentId chain from a node up to the root.
 * Returns ancestors ordered from immediate parent to root.
 */
export async function getAncestors(uid: string, nodeId: string): Promise<ResumeNode[]> {
    const ancestors: ResumeNode[] = [];
    let current = await getNodeShallow(uid, nodeId);

    while (current?.parentId) {
        const parent = await getNodeShallow(uid, current.parentId);
        if (!parent) break;
        ancestors.push(parent);
        current = parent;
    }

    return ancestors;
}

/**
 * Returns all leaf nodes in a tree (nodes with no children).
 */
export async function getLeaves(uid: string, rootId: string): Promise<ResumeNode[]> {
    const treeNodes = await getNodesByRoot(uid, rootId);
    const parentIds = new Set(treeNodes.map(n => n.parentId).filter(Boolean));
    return treeNodes.filter(n => !parentIds.has(n.id));
}

/**
 * Returns all root/trunk resumes for a user.
 */
export async function getRoots(uid: string): Promise<ResumeNode[]> {
    const allNodes = await getNodesByUid(uid);
    return allNodes.filter(n => n.parentId === null);
}

/**
 * Returns sibling nodes — other branches sharing the same parent.
 * Excludes the node itself from results.
 */
export async function getSiblings(uid: string, nodeId: string): Promise<ResumeNode[]> {
    const node = await getNodeShallow(uid, nodeId);
    if (!node?.parentId) return [];
    const allNodes = await getNodesByUid(uid);
    return allNodes.filter(n => n.parentId === node.parentId && n.id !== nodeId);
}

// ============================================================
// Diff & Comparison
// ============================================================

/**
 * Computes the diff between a branch node's current data
 * and its parent's data at the fork point.
 * Returns null if the node or parent is not found.
 */
export async function diffFromParent(uid: string, nodeId: string) {
    const node = await getNodeShallow(uid, nodeId);
    if (!node?.parentId) return null;

    // Get full parent (with versions) to access fork point snapshot
    const parent = await getNode(uid, node.parentId);
    if (!parent) return null;

    // If the branch was forked from a specific version, use that snapshot
    if (node.forkPoint !== undefined && node.forkPoint > 0) {
        const forkVersion = parent.versions.find(v => v.version === node.forkPoint);
        if (forkVersion) {
            return computeDiff(forkVersion.data, node.data);
        }
    }

    // Fallback: diff against parent's current data
    return computeDiff(parent.data, node.data);
}

// ============================================================
// Insights
// ============================================================

/**
 * Attaches a new insight snapshot to a resume node.
 * Writes the insight to the Firestore subcollection and updates
 * the node's metadata with the latest score.
 *
 * @param uid - Firebase user ID
 * @param nodeId - The resume node to attach the insight to
 * @param persona - Which persona generated this insight
 * @param result - The complete rubric analysis result
 * @returns The created InsightSnapshot, or null on failure
 */
export async function addInsight(
    uid: string,
    nodeId: string,
    persona: Persona,
    result: RubricResult
): Promise<InsightSnapshot | null> {
    const node = await getNodeShallow(uid, nodeId);
    if (!node) return null;

    const insight: InsightSnapshot = {
        id: uuidv4(),
        resumeNodeId: nodeId,
        versionAtCapture: node.currentVersion,
        persona,
        result,
        capturedAt: Date.now(),
    };

    // Write insight to subcollection
    const insightOk = await addInsightEntry(uid, nodeId, insight);
    if (!insightOk) return null;

    // Update node metadata with latest score
    const updatedNode: ResumeNode = {
        ...node,
        metadata: {
            ...node.metadata,
            [METADATA_KEYS.latestScore]: String(result.overallScore),
            [METADATA_KEYS.latestPersona]: persona,
        },
        updatedAt: Date.now(),
    };

    await updateNodeDoc(updatedNode);
    return insight;
}

/**
 * Returns all insight snapshots for a node, sorted by capture date (most recent first).
 * Delegates to firestoreService.getInsights.
 */
export { getInsights } from './firestoreService';

// ============================================================
// Metadata
// ============================================================

/**
 * Merges new key-value pairs into a node's metadata.
 * Existing keys are overwritten; other keys are preserved.
 */
export async function updateMetadata(
    uid: string,
    nodeId: string,
    updates: Partial<ResumeMetadata>
): Promise<ResumeNode | null> {
    const node = await getNodeShallow(uid, nodeId);
    if (!node) return null;

    const updatedNode: ResumeNode = {
        ...node,
        metadata: { ...node.metadata, ...updates },
        updatedAt: Date.now(),
    };

    const success = await updateNodeDoc(updatedNode);
    return success ? updatedNode : null;
}

/**
 * Filters all of a user's resume nodes by metadata key-value pairs.
 * A node matches only if ALL filter entries match (AND logic).
 *
 * Note: filtering happens client-side after fetching all user nodes.
 * For large datasets, consider Firestore compound queries on indexed metadata fields.
 *
 * @param uid - Firebase user ID
 * @param filters - Key-value pairs that must all match
 * @returns Matching ResumeNodes
 */
export async function filterByMetadata(
    uid: string,
    filters: Partial<ResumeMetadata>
): Promise<ResumeNode[]> {
    const userNodes = await getNodesByUid(uid);
    const entries = Object.entries(filters);

    return userNodes.filter(node =>
        entries.every(([key, value]) => node.metadata[key] === value)
    );
}
