import {
  Archive,
  BarChart3,
  Briefcase,
  Building2,
  Check,
  Clock,
  Edit3,
  ExternalLink,
  GitMerge,
  Loader2,
  Plus,
  Sparkles,
  Trash2,
  X,
  Zap,
} from 'lucide-react';
import React, { useCallback, useEffect, useRef, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { v4 as uuidv4 } from 'uuid';
import { PERSONA_CONFIGS, PERSONA_MAP } from '../ai_personas';
import { useAuth } from '../context/AuthContext';
import {
  createFlow,
  deleteFlow,
  deleteNode,
  onFlowIndexChange,
  onIndexChange,
  updateResumeCardFields,
} from '../services/firestoreService';
import { FlowDoc, FlowIndexEntry, Persona, ResumeIndexEntry } from '../types';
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

/** One hour in milliseconds — used for the "New" badge. */
const ONE_HOUR_MS = 60 * 60 * 1000;

/**
 * Returns true if the timestamp is less than one hour old.
 *
 * @param timestamp - Unix ms
 */
function isNew(timestamp: number): boolean {
  return Date.now() - timestamp < ONE_HOUR_MS;
}

/**
 * A unified list item that can represent either a resume or a flow.
 * Used to interleave both types in a single sorted grid.
 */
type CardItem =
  | { kind: 'resume'; data: ResumeIndexEntry }
  | { kind: 'flow'; data: FlowIndexEntry };

/**
 * Resume & Flow list page with card grid layout.
 * Uses `onIndexChange` + `onFlowIndexChange` to subscribe to lightweight
 * index documents, avoiding the cost of pulling full data for every card.
 *
 * Resumes and Flows are interleaved and sorted by most recent first.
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

  // Subscribe to realtime resume index updates
  useEffect(() => {
    if (!uid) return;
    const unsub = onIndexChange(uid, (entries) => {
      setResumes(entries);
    });
    return unsub;
  }, [uid]);

  // Subscribe to realtime flow index updates
  useEffect(() => {
    if (!uid) return;
    const unsub = onFlowIndexChange(uid, (entries) => {
      setFlows(entries);
    });
    return unsub;
  }, [uid]);

  const handleDeleteClick = (id: string, kind: 'resume' | 'flow' = 'resume') => {
    setDeleteTargetId(id);
    setDeleteTargetKind(kind);
    setShowDeleteDialog(true);
  };

  const handleConfirmDelete = async () => {
    if (deleteTargetId && uid) {
      if (deleteTargetKind === 'flow') {
        await deleteFlow(uid, deleteTargetId);
      } else {
        await deleteNode(uid, deleteTargetId);
      }
    }
    setShowDeleteDialog(false);
    setDeleteTargetId(null);
  };

  const formatRelativeTime = (timestamp: number) => {
    const now = Date.now();
    const diff = now - timestamp;
    const days = Math.floor(diff / (1000 * 60 * 60 * 24));
    if (days === 0) return 'Today';
    if (days === 1) return 'Yesterday';
    if (days < 7) return `${days} days ago`;
    return new Date(timestamp).toLocaleDateString('en-US', {
      month: 'short',
      day: 'numeric',
      year: 'numeric'
    });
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
                {flows.length > 0 && `, ${flows.length} flow${flows.length !== 1 ? 's' : ''}`}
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
        {totalCount === 0 ? (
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
          /* Cards Grid */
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

            {items.map(item => {
              if (item.kind === 'resume') {
                return <ResumeCard
                  key={`r-${item.data.id}`}
                  resume={item.data}
                  uid={uid!}
                  isSelected={selectedIds.has(item.data.id)}
                  onToggle={toggleSelection}
                  onDelete={handleDeleteClick}
                  formatRelativeTime={formatRelativeTime}
                />;
              }
              return <FlowCard
                key={`f-${item.data.id}`}
                flow={item.data}
                onDelete={(id) => handleDeleteClick(id, 'flow')}
                formatRelativeTime={formatRelativeTime}
              />;
            })}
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

// ──────────────────────────────────────────────────────────────────
// Inline Editable Field
// ──────────────────────────────────────────────────────────────────

/** Debounce delay for auto-saving inline card fields (ms). */
const SAVE_DELAY = 800;

interface InlineFieldProps {
  value: string;
  placeholder: string;
  onSave: (value: string) => void;
  className?: string;
  /** If true, use a textarea instead of input */
  multiline?: boolean;
}

/**
 * A click-to-edit inline field with auto-save on blur and debounce.
 * Shows placeholder text when empty that invites user to fill in.
 */
const InlineField: React.FC<InlineFieldProps> = ({
  value, placeholder, onSave, className = '', multiline = false,
}) => {
  const [editing, setEditing] = useState(false);
  const [draft, setDraft] = useState(value);
  const inputRef = useRef<HTMLInputElement | HTMLTextAreaElement>(null);
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => { setDraft(value); }, [value]);
  useEffect(() => () => { if (timerRef.current) clearTimeout(timerRef.current); }, []);

  const startEdit = (e: React.MouseEvent) => {
    e.stopPropagation();
    setEditing(true);
    setTimeout(() => inputRef.current?.focus(), 0);
  };

  const commit = useCallback(() => {
    setEditing(false);
    const trimmed = draft.trim();
    if (trimmed !== value) {
      onSave(trimmed);
    }
  }, [draft, value, onSave]);

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter' && !multiline) {
      e.preventDefault();
      commit();
    }
    if (e.key === 'Escape') {
      setDraft(value);
      setEditing(false);
    }
  };

  if (!editing) {
    const isEmpty = !value;
    return (
      <button
        onClick={startEdit}
        className={`text-left truncate transition-colors ${isEmpty
          ? 'text-gray-400 dark:text-gray-500 italic hover:text-gray-600 dark:hover:text-gray-400'
          : className || 'text-gray-900 dark:text-white'
          }`}
      >
        {isEmpty ? placeholder : value}
      </button>
    );
  }

  const sharedProps = {
    ref: inputRef as any,
    value: draft,
    onChange: (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => setDraft(e.target.value),
    onBlur: commit,
    onKeyDown: handleKeyDown,
    onClick: (e: React.MouseEvent) => e.stopPropagation(),
    className: `w-full bg-transparent border-b border-indigo-400 focus:outline-none text-gray-900 dark:text-white ${className}`,
    placeholder,
  };

  return multiline
    ? <textarea {...sharedProps} rows={2} />
    : <input type="text" {...sharedProps} />;
};

// ──────────────────────────────────────────────────────────────────
// Resume Card (with inline editing)
// ──────────────────────────────────────────────────────────────────

interface ResumeCardProps {
  resume: ResumeIndexEntry;
  uid: string;
  isSelected: boolean;
  onToggle: (id: string) => void;
  onDelete: (id: string) => void;
  formatRelativeTime: (ts: number) => string;
}

/**
 * Resume card with inline-editable title, description, and target company.
 * Auto-saves changes to both the resume node and its index entry atomically.
 */
const ResumeCard: React.FC<ResumeCardProps> = ({
  resume, uid, isSelected, onToggle, onDelete, formatRelativeTime,
}) => {
  const handleSave = useCallback((field: string, value: string) => {
    if (field === 'resumeTitle') {
      updateResumeCardFields(uid, resume.id, { resumeTitle: value });
    } else if (field === 'description') {
      updateResumeCardFields(uid, resume.id, { description: value });
    } else if (field === 'createdForOrg') {
      updateResumeCardFields(uid, resume.id, {
        createdFor: { organization: value },
      });
    }
  }, [uid, resume.id]);

  return (
    <div
      onClick={() => onToggle(resume.id)}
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

      {/* Card body */}
      <div className="flex-1 p-5">
        <div className="flex items-start gap-4">
          <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-gray-900 dark:bg-white text-white dark:text-gray-900 text-lg font-semibold">
            {resume.name.charAt(0).toUpperCase()}
          </div>
          <div className="flex-1 min-w-0">
            {/* Editable title */}
            <div className="flex items-center gap-2">
              <InlineField
                value={resume.resumeTitle || ''}
                placeholder="Add a title…"
                onSave={(v) => handleSave('resumeTitle', v)}
                className="text-base font-semibold"
              />
              {isNew(resume.createdAt) && (
                <span className="inline-flex items-center gap-0.5 shrink-0 rounded-full bg-amber-100 dark:bg-amber-900/50 px-1.5 py-0.5 text-[10px] font-bold uppercase tracking-wider text-amber-700 dark:text-amber-300">
                  <Zap className="h-2.5 w-2.5" />
                  New
                </span>
              )}
            </div>

            {/* Person name + role (read-only, from parsed data) */}
            <p className="text-sm text-gray-700 dark:text-gray-300 truncate mt-0.5">
              {resume.name || 'Untitled Resume'}
            </p>
            {resume.roleName && (
              <p className="text-xs text-gray-500 dark:text-gray-400 truncate flex items-center gap-1 mt-0.5">
                <Briefcase className="h-3 w-3 shrink-0" />
                {resume.roleName}
              </p>
            )}

            {/* Editable description */}
            <div className="mt-1.5">
              <InlineField
                value={resume.description || ''}
                placeholder="Add a description…"
                onSave={(v) => handleSave('description', v)}
                className="text-xs text-gray-500 dark:text-gray-400"
              />
            </div>

            {/* Editable target company + URL */}
            <div className="flex items-center gap-1.5 mt-1.5">
              <Building2 className="h-3 w-3 text-gray-400 shrink-0" />
              <InlineField
                value={resume.createdForOrg || ''}
                placeholder="Add target company…"
                onSave={(v) => handleSave('createdForOrg', v)}
                className="text-xs text-gray-500 dark:text-gray-400"
              />
              {resume.createdForUrl && (
                <a
                  href={resume.createdForUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  onClick={e => e.stopPropagation()}
                  className="text-indigo-500 hover:text-indigo-700 dark:hover:text-indigo-300 shrink-0"
                  title="Open job posting"
                >
                  <ExternalLink className="h-3 w-3" />
                </a>
              )}
            </div>

            {/* Timestamp */}
            <p className="text-xs text-gray-400 dark:text-gray-500 flex items-center gap-1 mt-1.5">
              <Clock className="h-3 w-3" />
              {formatRelativeTime(resume.updatedAt)}
            </p>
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
        <div className="w-px self-stretch bg-gray-100 dark:bg-gray-700" />
        <button
          onClick={(e) => { e.stopPropagation(); onDelete(resume.id); }}
          className="flex items-center justify-center gap-2 px-4 py-3 text-sm font-medium text-gray-400 hover:text-red-600 dark:hover:text-red-400 hover:bg-red-50 dark:hover:bg-red-900/30 transition-colors"
        >
          <Trash2 className="h-4 w-4" />
        </button>
      </div>
    </div>
  );
};

// ──────────────────────────────────────────────────────────────────
// Flow Card
// ──────────────────────────────────────────────────────────────────

interface FlowCardProps {
  flow: FlowIndexEntry;
  onDelete: (id: string) => void;
  formatRelativeTime: (ts: number) => string;
}

/**
 * Flow card displayed alongside resume cards.
 * Uses the same card shell but with a distinct indigo/purple gradient header.
 */
const FlowCard: React.FC<FlowCardProps> = ({ flow, onDelete, formatRelativeTime }) => {
  const navigate = useNavigate();

  return (
    <div
      onClick={() => navigate(`/resumes/flow/${flow.id}`)}
      className="group relative flex flex-col bg-indigo-50/60 dark:bg-indigo-950/30 rounded-2xl border-2 border-indigo-100 dark:border-indigo-800/50 shadow-sm hover:shadow-md transition-all overflow-hidden cursor-pointer"
    >
      {/* Card body */}
      <div className="flex-1 p-5">
        <div className="flex items-start gap-4">
          {/* Flow icon avatar */}
          <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-indigo-100 dark:bg-indigo-800/60 text-indigo-600 dark:text-indigo-300">
            <GitMerge className="h-6 w-6" />
          </div>

          <div className="flex-1 min-w-0">
            <div className="flex items-center gap-2">
              <h3 className="text-base font-semibold text-gray-900 dark:text-white truncate">
                {flow.title || 'Untitled Flow'}
              </h3>
              {isNew(flow.createdAt) && (
                <span className="inline-flex items-center gap-0.5 shrink-0 rounded-full bg-amber-100 dark:bg-amber-900/50 px-1.5 py-0.5 text-[10px] font-bold uppercase tracking-wider text-amber-700 dark:text-amber-300">
                  <Zap className="h-2.5 w-2.5" />
                  New
                </span>
              )}
            </div>
            <p className="text-sm text-gray-500 dark:text-gray-400 truncate flex items-center gap-1.5 mt-0.5">
              <GitMerge className="h-3.5 w-3.5" />
              {flow.sourceResumeCount} resume{flow.sourceResumeCount !== 1 ? 's' : ''}
            </p>
            <p className="text-xs text-gray-400 dark:text-gray-500 flex items-center gap-1.5 mt-1">
              <Clock className="h-3 w-3" />
              {formatRelativeTime(flow.updatedAt)}
            </p>
          </div>
        </div>
      </div>

      {/* Card Actions */}
      <div className="flex border-t border-indigo-100 dark:border-indigo-800/50">
        <button
          onClick={(e) => { e.stopPropagation(); navigate(`/resumes/flow/${flow.id}`); }}
          className="flex-1 flex items-center justify-center gap-2 px-4 py-3 text-sm font-medium text-gray-600 dark:text-gray-300 hover:bg-gray-50 dark:hover:bg-gray-700/50 transition-colors"
        >
          <Edit3 className="h-4 w-4" />
          Open
        </button>
        <div className="w-px self-stretch bg-indigo-100 dark:bg-indigo-800/50" />
        <button
          onClick={(e) => { e.stopPropagation(); onDelete(flow.id); }}
          className="flex items-center justify-center gap-2 px-4 py-3 text-sm font-medium text-gray-400 hover:text-red-600 dark:hover:text-red-400 hover:bg-red-50 dark:hover:bg-red-900/30 transition-colors"
        >
          <Trash2 className="h-4 w-4" />
        </button>
      </div>
    </div>
  );
};

export default ResumeList;
