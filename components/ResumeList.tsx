import {
  Archive,
  GitMerge,
  Loader2,
  Plus,
  Sparkles,
  X,
} from 'lucide-react';
import React, { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { v4 as uuidv4 } from 'uuid';
import { useAuth } from '../context/AuthContext';
import {
  createFlow,
  deleteFlow,
  deleteNode,
  onFlowIndexChange,
  onIndexChange,
} from '../services/firestoreService';
import { FlowDoc, FlowIndexEntry, ResumeIndexEntry } from '../types';
import ConfirmDialog from './ConfirmDialog';
import FlowCard from './FlowCard';
import ResumeCard from './ResumeCard';

/**
 * A unified list item that can represent either a resume or a flow.
 * Used to interleave both types in a single sorted grid.
 */
type CardItem =
  | { kind: 'resume'; data: ResumeIndexEntry }
  | { kind: 'flow'; data: FlowIndexEntry };

/**
 * Resume & Flow list page with card grid layout.
 *
 * Subscribes to lightweight index documents via `onIndexChange`
 * and `onFlowIndexChange`, then renders a mixed grid of
 * `ResumeCard` and `FlowCard` components sorted by most recent.
 */
const ResumeList: React.FC = () => {
  const { currentUser } = useAuth();
  const [resumes, setResumes] = useState<ResumeIndexEntry[]>([]);
  const [flows, setFlows] = useState<FlowIndexEntry[]>([]);
  const [showDeleteDialog, setShowDeleteDialog] = useState(false);
  const [deleteTargetId, setDeleteTargetId] = useState<string | null>(null);
  const [deleteTargetKind, setDeleteTargetKind] = useState<'resume' | 'flow'>('resume');

  const [selectedIds, setSelectedIds] = useState<Set<string>>(new Set());
  const [creatingFlow, setCreatingFlow] = useState(false);
  const navigate = useNavigate();

  const toggleSelection = (id: string) => {
    setSelectedIds(prev => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  };

  const handleCreateFlow = async () => {
    if (!currentUser || selectedIds.size === 0) return;
    setCreatingFlow(true);

    const flowId = uuidv4();
    const flow: FlowDoc = {
      id: flowId,
      uid: currentUser.uid,
      sourceResumeIds: Array.from(selectedIds),
      title: `Flow — ${selectedIds.size} resume${selectedIds.size !== 1 ? 's' : ''}`,
      createdAt: Date.now(),
      updatedAt: Date.now(),
    };

    const ok = await createFlow(flow);
    setCreatingFlow(false);

    if (ok) {
      setSelectedIds(new Set());
      navigate(`/resumes/flow/${flowId}`);
    }
  };

  const uid = currentUser?.uid;

  // Subscribe to realtime resume index updates
  useEffect(() => {
    if (!uid) return;
    return onIndexChange(uid, setResumes);
  }, [uid]);

  // Subscribe to realtime flow index updates
  useEffect(() => {
    if (!uid) return;
    return onFlowIndexChange(uid, setFlows);
  }, [uid]);

  const handleDeleteClick = (id: string, kind: 'resume' | 'flow' = 'resume') => {
    setDeleteTargetId(id);
    setDeleteTargetKind(kind);
    setShowDeleteDialog(true);
  };

  const handleConfirmDelete = async () => {
    if (deleteTargetId && uid) {
      if (deleteTargetKind === 'flow') await deleteFlow(uid, deleteTargetId);
      else await deleteNode(uid, deleteTargetId);
    }
    setShowDeleteDialog(false);
    setDeleteTargetId(null);
  };

  // ── Merge resumes and flows, then sort by most recent ─────────
  const items: CardItem[] = [
    ...resumes.map(r => ({ kind: 'resume' as const, data: r })),
    ...flows.map(f => ({ kind: 'flow' as const, data: f })),
  ].sort((a, b) => b.data.updatedAt - a.data.updatedAt);

  const totalCount = resumes.length + flows.length;

  return (
    <div className="-m-4 md:-m-6">
      {/* ── Header bar ──────────────────────────────────────── */}
      <div className="bg-white/80 dark:bg-gray-800/80 backdrop-blur-lg border-b border-gray-200/60 dark:border-gray-700/60">
        <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex items-center justify-between h-12">
            <div className="flex items-center gap-3 min-w-0">
              <h1 className="text-sm font-semibold text-gray-900 dark:text-white truncate">
                My Resumes
              </h1>
              <span className="text-gray-300 dark:text-gray-600 shrink-0">·</span>
              <span className="text-xs text-gray-400 dark:text-gray-500 shrink-0">
                {resumes.length} resume{resumes.length !== 1 ? 's' : ''}
                {flows.length > 0 &&
                  `, ${flows.length} flow${flows.length !== 1 ? 's' : ''}`}
              </span>
            </div>
            <Link
              to="/resumes/uploader"
              className="inline-flex items-center gap-1.5 rounded-lg bg-gray-900 dark:bg-white px-3 py-1.5 text-xs font-semibold text-white dark:text-gray-900 hover:bg-gray-800 dark:hover:bg-gray-100 transition-colors shrink-0"
            >
              <Sparkles className="w-3.5 h-3.5" />
              Analyze Resume
            </Link>
          </div>
        </div>
      </div>

      {/* ── Selection action bar ────────────────────────────────── */}
      {selectedIds.size > 0 && (
        <div className="bg-indigo-50 dark:bg-indigo-900/30 border-b border-indigo-100 dark:border-indigo-800/50 animate-slide-down">
          <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8">
            <div className="flex items-center justify-between h-11">
              <div className="flex items-center gap-3">
                <span className="text-sm font-medium text-indigo-700 dark:text-indigo-300">
                  {selectedIds.size} resume{selectedIds.size !== 1 ? 's' : ''} selected
                </span>
                <span className="text-indigo-300 dark:text-indigo-600">·</span>
                <span className="text-xs text-indigo-500 dark:text-indigo-400">
                  Select one or more resumes to create a new Flow
                </span>
              </div>
              <div className="flex items-center gap-2">
                <button
                  onClick={() => setSelectedIds(new Set())}
                  className="inline-flex items-center gap-1 rounded-lg px-2.5 py-1 text-xs font-medium text-indigo-600 dark:text-indigo-400 hover:bg-indigo-100 dark:hover:bg-indigo-800/50 transition-colors"
                >
                  <X className="h-3.5 w-3.5" />
                  Clear
                </button>
                <button
                  onClick={handleCreateFlow}
                  disabled={creatingFlow}
                  className="inline-flex items-center gap-1.5 rounded-lg bg-indigo-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-indigo-700 disabled:opacity-50 transition-colors"
                >
                  {creatingFlow ? (
                    <Loader2 className="h-3.5 w-3.5 animate-spin" />
                  ) : (
                    <GitMerge className="h-3.5 w-3.5" />
                  )}
                  Create Flow
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ── Content ───────────────────────────────────────────── */}
      <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-6">
        {totalCount === 0 ? (
          <div className="flex flex-col items-center justify-center py-16 px-4">
            <div className="flex h-16 w-16 items-center justify-center rounded-full bg-gray-100 dark:bg-gray-800 mb-4">
              <Archive className="h-8 w-8 text-gray-400" />
            </div>
            <h3 className="text-lg font-semibold text-gray-900 dark:text-white mb-2">
              No resumes yet
            </h3>
            <p className="text-sm text-gray-500 dark:text-gray-400 text-center max-w-sm mb-6">
              Add your first resume to get started with AI-powered analysis and
              insights.
            </p>
            <Link
              to="/resumes/uploader"
              className="inline-flex items-center gap-2 rounded-xl bg-gray-900 dark:bg-white px-6 py-3 text-sm font-semibold text-white dark:text-gray-900 shadow-sm hover:bg-gray-800 dark:hover:bg-gray-100 transition-colors"
            >
              <Plus className="h-4 w-4" />
              Analyze Your First Resume
            </Link>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {/* Add New Card */}
            <Link
              to="/resumes/uploader"
              className="flex flex-col items-center justify-center rounded-2xl border-2 border-dashed border-gray-200 dark:border-gray-700 hover:border-gray-400 dark:hover:border-gray-500 hover:bg-gray-50 dark:hover:bg-gray-800 transition-all group"
            >
              <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-gray-100 dark:bg-gray-800 group-hover:bg-gray-200 dark:group-hover:bg-gray-700 transition-colors mb-3">
                <Plus className="h-6 w-6 text-gray-400 group-hover:text-gray-900 dark:group-hover:text-white" />
              </div>
              <span className="text-sm font-medium text-gray-500 dark:text-gray-400 group-hover:text-gray-900 dark:group-hover:text-white">
                Add New Resume
              </span>
            </Link>

            {items.map(item =>
              item.kind === 'resume' ? (
                <ResumeCard
                  key={`r-${item.data.id}`}
                  resume={item.data}
                  uid={uid!}
                  isSelected={selectedIds.has(item.data.id)}
                  onToggle={toggleSelection}
                  onDelete={handleDeleteClick}
                />
              ) : (
                <FlowCard
                  key={`f-${item.data.id}`}
                  flow={item.data}
                  onDelete={id => handleDeleteClick(id, 'flow')}
                />
              ),
            )}
          </div>
        )}

        <ConfirmDialog
          isOpen={showDeleteDialog}
          title={deleteTargetKind === 'flow' ? 'Delete Flow' : 'Delete Resume'}
          message="Are you sure? This cannot be undone."
          confirmLabel="Delete"
          onConfirm={handleConfirmDelete}
          onCancel={() => setShowDeleteDialog(false)}
        />
      </div>
    </div>
  );
};

export default ResumeList;
