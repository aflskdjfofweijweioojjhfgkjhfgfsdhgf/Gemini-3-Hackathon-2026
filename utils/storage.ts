import { FirestoreResumeDoc } from "../types";

// A simple local storage wrapper to mock Firestore for the MVP demo
// if the user doesn't have a backend.

const STORAGE_KEY = 'privresume_data';

export const saveResumeLocal = (doc: FirestoreResumeDoc) => {
  // Ensure version control fields are initialized
  const docWithDefaults: FirestoreResumeDoc = {
    ...doc,
    currentVersion: doc.currentVersion ?? 0,
    versions: doc.versions ?? [],
    feedback: doc.feedback ?? []
  };

  const existing = getResumesLocal();
  const index = existing.findIndex(r => r.id === docWithDefaults.id);
  if (index >= 0) {
    existing[index] = docWithDefaults;
  } else {
    existing.push(docWithDefaults);
  }
  localStorage.setItem(STORAGE_KEY, JSON.stringify(existing));
};

export const getResumesLocal = (): FirestoreResumeDoc[] => {
  const raw = localStorage.getItem(STORAGE_KEY);
  return raw ? JSON.parse(raw) : [];
};

export const getResumeByIdLocal = (id: string): FirestoreResumeDoc | undefined => {
  const all = getResumesLocal();
  return all.find(r => r.id === id);
};

export const deleteResumeLocal = (id: string) => {
  const existing = getResumesLocal();
  const filtered = existing.filter(r => r.id !== id);
  localStorage.setItem(STORAGE_KEY, JSON.stringify(filtered));
}

// --- ResumeNode Storage (branching system) ---

import { ResumeNode } from "../types";

const NODES_KEY = 'privresume_nodes';

/**
 * Saves a ResumeNode to localStorage.
 * Creates or updates based on matching ID.
 */
export const saveNodeLocal = (node: ResumeNode) => {
  const nodeWithDefaults: ResumeNode = {
    ...node,
    currentVersion: node.currentVersion ?? 0,
    versions: node.versions ?? [],
    feedback: node.feedback ?? [],
    insights: node.insights ?? [],
    metadata: node.metadata ?? {},
  };

  const existing = getNodesLocal();
  const index = existing.findIndex(n => n.id === nodeWithDefaults.id);
  if (index >= 0) {
    existing[index] = nodeWithDefaults;
  } else {
    existing.push(nodeWithDefaults);
  }
  localStorage.setItem(NODES_KEY, JSON.stringify(existing));
};

/** Returns all ResumeNodes from localStorage. */
export const getNodesLocal = (): ResumeNode[] => {
  const raw = localStorage.getItem(NODES_KEY);
  return raw ? JSON.parse(raw) : [];
};

/** Finds a single ResumeNode by ID. */
export const getNodeByIdLocal = (id: string): ResumeNode | undefined => {
  return getNodesLocal().find(n => n.id === id);
};

/** Deletes a ResumeNode by ID. */
export const deleteNodeLocal = (id: string) => {
  const existing = getNodesLocal();
  const filtered = existing.filter(n => n.id !== id);
  localStorage.setItem(NODES_KEY, JSON.stringify(filtered));
};

/** Returns all ResumeNodes belonging to a specific tree (by rootId). */
export const getNodesByRootLocal = (rootId: string): ResumeNode[] => {
  return getNodesLocal().filter(n => n.rootId === rootId);
};

/** Returns all ResumeNodes owned by a specific user. */
export const getNodesByUidLocal = (uid: string): ResumeNode[] => {
  return getNodesLocal().filter(n => n.uid === uid);
};
