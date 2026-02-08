import {
  Archive,
  BarChart3,
  Briefcase,
  Check,
  Clock,
  Edit3,
  GitMerge,
  Loader2,
  MoreVertical,
  Plus,
  Sparkles,
  Trash2,
  X,
} from 'lucide-react';
import React, { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { v4 as uuidv4 } from 'uuid';
import { PERSONA_CONFIGS, PERSONA_MAP } from '../ai_personas';
import { useAuth } from '../context/AuthContext';
import { createFlow, deleteNode, onIndexChange } from '../services/firestoreService';
import { FlowDoc, Persona, ResumeIndexEntry } from '../types';
import ConfirmDialog from './ConfirmDialog';

/** Consistent persona styling used across the app. */
const PERSONA_STYLE: Record<Persona, { bg: string; text: string }> = {
  corporate: {
    bg: 'bg-purple-100 dark:bg-purple-900/40',
    text: 'text-purple-600 dark:text-purple-300',
  },
  team: {
    bg: 'bg-blue-100 dark:bg-blue-900/40',
    text: 'text-blue-600 dark:text-blue-300',
  },
  ats: {
    bg: 'bg-emerald-100 dark:bg-emerald-900/40',
    text: 'text-emerald-600 dark:text-emerald-300',
  },
};

/** Renders score badges inline from index data — no per-card listener needed. */
const PERSONA_ORDER: Persona[] = PERSONA_CONFIGS.map(p => p.id);

/**
 * Resume list page with card grid layout.
 * Uses `onIndexChange` to subscribe to the lightweight resume index,
 * avoiding the cost of pulling full resume data for every card.
 */
const ResumeList: React.FC = () => {
  const { currentUser } = useAuth();
  const [resumes, setResumes] = useState<ResumeIndexEntry[]>([]);
  const [showDeleteDialog, setShowDeleteDialog] = useState(false);
  const [deleteTargetId, setDeleteTargetId] = useState<string | null>(null);
  const [openMenuId, setOpenMenuId] = useState<string | null>(null);
  const [selectedIds, setSelectedIds] = useState<Set<string>>(new Set());
  const [creatingFlow, setCreatingFlow] = useState(false);
  const navigate = useNavigate();

  /** Toggle selection of a resume card. */
  const toggleSelection = (id: string) => {
    setSelectedIds(prev => {
      const next = new Set(prev);
      if (next.has(id)) {
        next.delete(id);
      } else {
        next.add(id);
      }
      return next;
    });
  };

  /** Create a flow from the selected resumes and navigate to it. */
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

  // Subscribe to realtime index updates (lightweight docs)
  useEffect(() => {
    if (!uid) return;
    const unsub = onIndexChange(uid, (entries) => {
      setResumes(entries);
    });
    return unsub;
  }, [uid]);

  const handleDeleteClick = (id: string) => {
    setDeleteTargetId(id);
    setShowDeleteDialog(true);
    setOpenMenuId(null);
  };

  const handleConfirmDelete = async () => {
    if (deleteTargetId && uid) {
      await deleteNode(uid, deleteTargetId);
      // No manual setResumes filter needed — the listener handles it
    }
    setShowDeleteDialog(false);
    setDeleteTargetId(null);
  };

  const formatDate = (timestamp: number) => {
    return new Date(timestamp).toLocaleDateString('en-US', {
      month: 'short',
      day: 'numeric',
      year: 'numeric'
    });
  };

  const formatRelativeTime = (timestamp: number) => {
    const now = Date.now();
    const diff = now - timestamp;
    const days = Math.floor(diff / (1000 * 60 * 60 * 24));
    if (days === 0) return 'Today';
    if (days === 1) return 'Yesterday';
    if (days < 7) return `${days} days ago`;
    return formatDate(timestamp);
  };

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

        {/* Empty State */}
        {resumes.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-16 px-4">
            <div className="flex h-16 w-16 items-center justify-center rounded-full bg-gray-100 dark:bg-gray-800 mb-4">
              <Archive className="h-8 w-8 text-gray-400" />
            </div>
            <h3 className="text-lg font-semibold text-gray-900 dark:text-white mb-2">
              No resumes yet
            </h3>
            <p className="text-sm text-gray-500 dark:text-gray-400 text-center max-w-sm mb-6">
              Add your first resume to get started with AI-powered analysis and insights.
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
          /* Resume Cards Grid */
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {/* Add New Card — first so it's always visible */}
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

            {resumes.map(resume => {
              const isSelected = selectedIds.has(resume.id);
              return (
                <div
                  key={resume.id}
                  onClick={() => toggleSelection(resume.id)}
                  className={`group relative flex flex-col bg-white dark:bg-gray-800 rounded-2xl border-2 shadow-sm hover:shadow-md transition-all overflow-hidden cursor-pointer ${isSelected
                    ? 'border-indigo-500 dark:border-indigo-400 ring-2 ring-indigo-500/20'
                    : 'border-gray-100 dark:border-gray-700'
                    }`}
                >
                  {/* Selection checkbox overlay */}
                  <div className={`absolute top-3 right-3 z-10 flex h-6 w-6 items-center justify-center rounded-full transition-all ${isSelected
                    ? 'bg-indigo-600 text-white scale-100'
                    : 'bg-gray-200 dark:bg-gray-700 text-transparent scale-90 opacity-0 group-hover:opacity-100 group-hover:scale-100'
                    }`}>
                    <Check className="h-3.5 w-3.5" />
                  </div>
                  {/* Card Header */}
                  <div className="flex-1 p-5">
                    <div className="flex items-start gap-4">
                      {/* Avatar */}
                      <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-gray-900 dark:bg-white text-white dark:text-gray-900 text-lg font-semibold">
                        {resume.name.charAt(0).toUpperCase()}
                      </div>

                      {/* Info */}
                      <div className="flex-1 min-w-0">
                        <h3 className="text-base font-semibold text-gray-900 dark:text-white truncate">
                          {resume.name || 'Untitled Resume'}
                        </h3>
                        {resume.roleName && (
                          <p className="text-sm text-gray-500 dark:text-gray-400 truncate flex items-center gap-1.5 mt-0.5">
                            <Briefcase className="h-3.5 w-3.5" />
                            {resume.roleName}
                          </p>
                        )}
                        <p className="text-xs text-gray-400 dark:text-gray-500 flex items-center gap-1.5 mt-1">
                          <Clock className="h-3 w-3" />
                          {formatRelativeTime(resume.updatedAt)}
                        </p>
                      </div>

                      {/* Menu */}
                      <div className="relative">
                        <button
                          onClick={(e) => { e.stopPropagation(); setOpenMenuId(openMenuId === resume.id ? null : resume.id); }}
                          className="p-1.5 text-gray-400 hover:text-gray-600 dark:hover:text-gray-300 hover:bg-gray-100 dark:hover:bg-gray-700 rounded-lg opacity-0 group-hover:opacity-100 transition-opacity"
                        >
                          <MoreVertical className="h-4 w-4" />
                        </button>
                        {openMenuId === resume.id && (
                          <>
                            <div
                              className="fixed inset-0 z-10"
                              onClick={() => setOpenMenuId(null)}
                            />
                            <div className="absolute right-0 top-8 z-20 w-36 rounded-lg bg-white dark:bg-gray-700 shadow-lg border border-gray-200 dark:border-gray-600 py-1">
                              <button
                                onClick={(e) => { e.stopPropagation(); handleDeleteClick(resume.id); }}
                                className="flex w-full items-center gap-2 px-3 py-2 text-sm text-red-600 dark:text-red-400 hover:bg-red-50 dark:hover:bg-red-900/30"
                              >
                                <Trash2 className="h-4 w-4" />
                                Delete
                              </button>
                            </div>
                          </>
                        )}
                      </div>
                    </div>

                    {/* Inline score badges from index data */}
                    {resume.latestScores && Object.keys(resume.latestScores).length > 0 && (
                      <div className="flex items-center gap-1.5 mt-3">
                        {PERSONA_ORDER.filter(p => resume.latestScores?.[p] != null).map(persona => {
                          const score = resume.latestScores![persona]!;
                          const style = PERSONA_STYLE[persona];
                          const personaMeta = PERSONA_MAP[persona];
                          const Icon = personaMeta?.icon;
                          return (
                            <div
                              key={persona}
                              className={`flex items-center gap-1 px-1.5 py-0.5 rounded-md text-xs font-semibold ${style.bg} ${style.text}`}
                              title={`${personaMeta?.name ?? persona}: ${score}/100`}
                            >
                              {Icon && <Icon className="w-3.5 h-3.5" />}
                              <span>{score}</span>
                            </div>
                          );
                        })}
                      </div>
                    )}
                  </div>

                  {/* Card Actions */}
                  <div className="flex border-t border-gray-100 dark:border-gray-700">
                    <Link
                      to={`/resumes/${resume.id}`}
                      onClick={e => e.stopPropagation()}
                      className="flex-1 flex items-center justify-center gap-2 px-4 py-3 text-sm font-medium text-gray-600 dark:text-gray-300 hover:bg-gray-50 dark:hover:bg-gray-700/50 transition-colors"
                    >
                      <Edit3 className="h-4 w-4" />
                      Edit
                    </Link>
                    <div className="w-px self-stretch bg-gray-100 dark:bg-gray-700" />
                    <Link
                      to={`/resumes/${resume.id}/insights`}
                      onClick={e => e.stopPropagation()}
                      className="flex-1 flex items-center justify-center gap-2 px-4 py-3 text-sm font-medium text-gray-900 dark:text-white hover:bg-gray-50 dark:hover:bg-gray-700/50 transition-colors"
                    >
                      <BarChart3 className="h-4 w-4" />
                      Insights
                    </Link>
                  </div>
                </div>
              );
            })}
          </div>
        )}

        <ConfirmDialog
          isOpen={showDeleteDialog}
          title="Delete Resume"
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
