import {
  Archive,
  BarChart3,
  Building2,
  Check,
  Clock,
  Edit3,
  GitMerge,
  LayoutGrid,
  List,
  Plus,
  Trash2,
  X,
  Zap,
} from 'lucide-react';
import React, { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { PERSONA_CONFIGS, PERSONA_MAP } from '../ai_personas';
import { useAuth } from '../context/AuthContext';
import { useSubscription } from '../context/SubscriptionContext';
import {
  deleteNode,
  onIndexChange,
} from '../services/firestoreService';
import { Persona, ResumeIndexEntry } from '../types';
import ConfirmDialog from './ConfirmDialog';
import ResumeCard from './ResumeCard';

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

const PERSONA_ORDER: Persona[] = PERSONA_CONFIGS.map(p => p.id);

/** One hour in milliseconds — used for the "New" badge. */
const ONE_HOUR_MS = 60 * 60 * 1000;

type ViewMode = 'cards' | 'list';

/**
 * Formats a timestamp into a user-friendly relative time string.
 *
 * @param timestamp - Unix millisecond timestamp
 * @returns Relative time string (e.g. "Today", "3 days ago", "Jan 15, 2026")
 */
function formatRelativeTime(timestamp: number): string {
  const diff = Date.now() - timestamp;
  const days = Math.floor(diff / (1000 * 60 * 60 * 24));
  if (days === 0) return 'Today';
  if (days === 1) return 'Yesterday';
  if (days < 7) return `${days}d ago`;
  return new Date(timestamp).toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
  });
}

/**
 * Resume list page with card grid and compact list views.
 *
 * Subscribes to lightweight index documents via `onIndexChange`,
 * then renders a sorted grid or list of resumes. Supports
 * multi-select to create a new Flow via a sticky action bar.
 */
const ResumeList: React.FC = () => {
  const { currentUser } = useAuth();
  const { isPro } = useSubscription();

  const [resumes, setResumes] = useState<ResumeIndexEntry[]>([]);
  const [showDeleteDialog, setShowDeleteDialog] = useState(false);
  const [deleteTargetId, setDeleteTargetId] = useState<string | null>(null);
  const [selectedIds, setSelectedIds] = useState<Set<string>>(new Set());
  const [viewMode, setViewMode] = useState<ViewMode>('cards');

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
    const resumeParam = Array.from(selectedIds).join(',');
    setSelectedIds(new Set());
    navigate(`/flows/new?resumes=${resumeParam}`);
  };

  const uid = currentUser?.uid;

  // Subscribe to realtime resume index updates
  useEffect(() => {
    if (!uid) return;
    return onIndexChange(uid, setResumes);
  }, [uid]);

  const handleDeleteClick = (id: string) => {
    setDeleteTargetId(id);
    setShowDeleteDialog(true);
  };

  const handleConfirmDelete = async () => {
    if (deleteTargetId && uid) {
      await deleteNode(uid, deleteTargetId);
    }
    setShowDeleteDialog(false);
    setDeleteTargetId(null);
  };

  // Sort items by most recent
  const sortedResumes = [...resumes].sort((a, b) => b.updatedAt - a.updatedAt);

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

            <div className="flex items-center gap-2">
              {/* View toggle */}
              <div className="flex items-center rounded-lg border border-gray-200 dark:border-gray-700 p-0.5">
                <button
                  onClick={() => setViewMode('cards')}
                  className={`flex items-center justify-center h-7 w-7 rounded-md transition-colors ${viewMode === 'cards'
                    ? 'bg-gray-900 dark:bg-white text-white dark:text-gray-900'
                    : 'text-gray-400 hover:text-gray-700 dark:hover:text-gray-200'
                    }`}
                  title="Card view"
                >
                  <LayoutGrid className="w-3.5 h-3.5" />
                </button>
                <button
                  onClick={() => setViewMode('list')}
                  className={`flex items-center justify-center h-7 w-7 rounded-md transition-colors ${viewMode === 'list'
                    ? 'bg-gray-900 dark:bg-white text-white dark:text-gray-900'
                    : 'text-gray-400 hover:text-gray-700 dark:hover:text-gray-200'
                    }`}
                  title="List view"
                >
                  <List className="w-3.5 h-3.5" />
                </button>
              </div>

              <Link
                to="/resumes/uploader"
                className="inline-flex items-center gap-1.5 rounded-lg bg-gray-900 dark:bg-white px-3 py-1.5 text-xs font-semibold text-white dark:text-gray-900 hover:bg-gray-800 dark:hover:bg-gray-100 transition-colors shrink-0"
              >
                <Plus className="w-3.5 h-3.5" />
                New Resume
              </Link>
            </div>
          </div>
        </div>
      </div>

      {/* ── Selection action bar (sticky) ────────────────────── */}
      {selectedIds.size > 0 && (
        <div className="sticky top-0 z-20 bg-indigo-50/95 dark:bg-indigo-900/80 backdrop-blur-md border-b border-indigo-100 dark:border-indigo-800/50 shadow-sm animate-slide-down">
          <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8">
            <div className="flex items-center justify-between h-11">
              <div className="flex items-center gap-3">
                <span className="text-sm font-medium text-indigo-700 dark:text-indigo-300">
                  {selectedIds.size} resume{selectedIds.size !== 1 ? 's' : ''} selected
                </span>
                <span className="text-indigo-300 dark:text-indigo-600">·</span>
                <span className="text-xs text-indigo-500 dark:text-indigo-400 hidden sm:inline">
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
                  className="inline-flex items-center gap-1.5 rounded-lg bg-indigo-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-indigo-700 disabled:opacity-50 transition-colors"
                >
                  <GitMerge className="h-3.5 w-3.5" />
                  Create Flow
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ── Content ───────────────────────────────────────────── */}
      <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-6">
        {resumes.length === 0 ? (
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
        ) : viewMode === 'cards' ? (
          /* ── Card grid ──────────────────────────────────────── */
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {/* Add New Card */}
            <Link
              to="/resumes/uploader"
              className="flex flex-col items-center justify-center rounded-2xl border-2 border-dashed border-gray-200 dark:border-gray-700 hover:border-gray-400 dark:hover:border-gray-500 hover:bg-gray-50 dark:hover:bg-gray-800 transition-all group min-h-[120px]"
            >
              <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-gray-100 dark:bg-gray-800 group-hover:bg-gray-200 dark:group-hover:bg-gray-700 transition-colors mb-3">
                <Plus className="h-6 w-6 text-gray-400 group-hover:text-gray-900 dark:group-hover:text-white" />
              </div>
              <span className="text-sm font-medium text-gray-500 dark:text-gray-400 group-hover:text-gray-900 dark:group-hover:text-white">
                Add New Resume
              </span>
            </Link>

            {sortedResumes.map(resume => (
              <ResumeCard
                key={`r-${resume.id}`}
                resume={resume}
                uid={uid!}
                isSelected={isPro ? selectedIds.has(resume.id) : false}
                onToggle={isPro ? toggleSelection : undefined}
                onDelete={handleDeleteClick}
              />
            ))}
          </div>
        ) : (
          /* ── List view ──────────────────────────────────────── */
          <div className="flex flex-col gap-1">
            {sortedResumes.map(resume => (
              <ResumeListRow
                key={`rl-${resume.id}`}
                resume={resume}
                uid={uid!}
                isSelected={isPro ? selectedIds.has(resume.id) : false}
                onToggle={isPro ? toggleSelection : undefined}
                onDelete={handleDeleteClick}
              />
            ))}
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

/* ───────────────────────────────────────────────────────────────
 *  Compact list row component
 * ─────────────────────────────────────────────────────────────── */

interface ResumeListRowProps {
  /** Resume index entry to display */
  resume: ResumeIndexEntry;
  /** Firebase user ID of the owner */
  uid: string;
  /** Whether this row is currently selected for flow creation */
  isSelected?: boolean;
  /** Called when the selection checkbox is toggled */
  onToggle?: (id: string) => void;
  /** Called when the delete action is triggered */
  onDelete?: (id: string) => void;
}

/**
 * A compact list-row view of a resume, showing key metadata in a
 * single horizontal line. Displays the avatar initial, title (or name
 * fallback), target company, per-persona score badges, timestamp, and
 * quick actions (Edit, Insights, Delete).
 *
 * Supports multi-select via an optional checkbox overlay, matching the
 * card view's flow-creation workflow.
 */
const ResumeListRow: React.FC<ResumeListRowProps> = ({
  resume,
  uid,
  isSelected = false,
  onToggle,
  onDelete,
}) => {
  const title = resume.resumeTitle || resume.name || 'Untitled';
  const isNew = Date.now() - resume.createdAt < ONE_HOUR_MS;

  return (
    <div
      onClick={() => onToggle?.(resume.id)}
      className={`group relative flex items-center gap-3 rounded-xl px-3 py-2.5 transition-all ${onToggle ? 'cursor-pointer' : ''
        } ${isSelected
          ? 'bg-indigo-50 dark:bg-indigo-900/30 ring-1 ring-indigo-500/30'
          : 'hover:bg-gray-50 dark:hover:bg-gray-800/60'
        }`}
    >
      {/* Selection checkbox */}
      {onToggle && (
        <div
          className={`flex h-5 w-5 shrink-0 items-center justify-center rounded-full transition-all ${isSelected
            ? 'bg-indigo-600 text-white'
            : 'bg-gray-200 dark:bg-gray-700 text-transparent opacity-0 group-hover:opacity-100'
            }`}
        >
          <Check className="h-3 w-3" />
        </div>
      )}

      {/* Avatar initial */}
      <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-gray-900 dark:bg-white text-white dark:text-gray-900 text-xs font-bold">
        {title.charAt(0).toUpperCase()}
      </div>

      {/* Main content */}
      <div className="flex-1 min-w-0 flex items-center gap-3">
        {/* Title + description */}
        <div className="min-w-0 flex-1">
          <div className="flex items-center gap-2">
            <span className="text-sm font-semibold text-gray-900 dark:text-white truncate">
              {title}
            </span>
            {isNew && (
              <span className="inline-flex items-center gap-0.5 shrink-0 rounded-full bg-amber-100 dark:bg-amber-900/50 px-1.5 py-0.5 text-[10px] font-bold uppercase tracking-wider text-amber-700 dark:text-amber-300">
                <Zap className="h-2.5 w-2.5" />
                New
              </span>
            )}
          </div>
          <div className="flex items-center gap-2 text-xs text-gray-500 dark:text-gray-400 truncate mt-0.5">
            {resume.createdForOrg && (
              <span className="flex items-center gap-1 truncate">
                <Building2 className="h-3 w-3 shrink-0 text-gray-400" />
                {resume.createdForOrg}
              </span>
            )}
            {resume.description && (
              <span className="truncate hidden sm:inline">
                {resume.description}
              </span>
            )}
          </div>
        </div>

        {/* Persona score badges */}
        {resume.latestScores &&
          Object.keys(resume.latestScores).length > 0 && (
            <div className="hidden md:flex items-center gap-1 shrink-0">
              {PERSONA_ORDER.filter(p => resume.latestScores?.[p] != null).map(
                persona => {
                  const score = resume.latestScores![persona]!;
                  const style = PERSONA_STYLE[persona];
                  const personaMeta = PERSONA_MAP[persona];
                  const Icon = personaMeta?.icon;
                  return (
                    <div
                      key={persona}
                      className={`flex items-center gap-0.5 px-1.5 py-0.5 rounded-md text-[11px] font-semibold ${style.bg} ${style.text}`}
                      title={`${personaMeta?.name ?? persona}: ${score}/100`}
                    >
                      {Icon && <Icon className="w-3 h-3" />}
                      <span>{score}</span>
                    </div>
                  );
                },
              )}
            </div>
          )}

        {/* Timestamp */}
        <span className="text-xs text-gray-400 dark:text-gray-500 flex items-center gap-1 shrink-0 whitespace-nowrap">
          <Clock className="h-3 w-3" />
          {formatRelativeTime(resume.updatedAt)}
        </span>
      </div>

      {/* Quick actions */}
      <div className="flex items-center gap-0.5 shrink-0 opacity-0 group-hover:opacity-100 transition-opacity">
        <Link
          to={`/resumes/${resume.id}`}
          onClick={e => e.stopPropagation()}
          className="flex items-center justify-center h-7 w-7 rounded-md text-gray-400 hover:text-gray-900 dark:hover:text-white hover:bg-gray-100 dark:hover:bg-gray-700 transition-colors"
          title="Edit"
        >
          <Edit3 className="h-3.5 w-3.5" />
        </Link>
        <Link
          to={`/resumes/${resume.id}/insights`}
          onClick={e => e.stopPropagation()}
          className="flex items-center justify-center h-7 w-7 rounded-md text-gray-400 hover:text-gray-900 dark:hover:text-white hover:bg-gray-100 dark:hover:bg-gray-700 transition-colors"
          title="Insights"
        >
          <BarChart3 className="h-3.5 w-3.5" />
        </Link>
        {onDelete && (
          <button
            onClick={e => {
              e.stopPropagation();
              onDelete(resume.id);
            }}
            className="flex items-center justify-center h-7 w-7 rounded-md text-gray-400 hover:text-red-600 dark:hover:text-red-400 hover:bg-red-50 dark:hover:bg-red-900/30 transition-colors"
            title="Delete"
          >
            <Trash2 className="h-3.5 w-3.5" />
          </button>
        )}
      </div>
    </div>
  );
};

export default ResumeList;
