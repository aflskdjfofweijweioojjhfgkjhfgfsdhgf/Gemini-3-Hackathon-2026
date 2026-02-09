import {
    ArrowRight,
    Briefcase,
    Check,
    Clock,
    Edit3,
    FileText,
    GitMerge,
    LayoutGrid,
    List,
    Lock,
    Plus,
    Sparkles,
    Trash2,
    Zap,
} from 'lucide-react';
import React, { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { useSubscription } from '../context/SubscriptionContext';
import {
    deleteFlow,
    onFlowIndexChange,
    onIndexChange,
} from '../services/firestoreService';
import { FlowIndexEntry, ResumeIndexEntry } from '../types';
import ConfirmDialog from './ConfirmDialog';
import FlowCard from './FlowCard';

type ViewMode = 'cards' | 'list';

/**
 * Formats a timestamp into a user-friendly relative time string.
 *
 * @param timestamp - Unix millisecond timestamp
 * @returns Relative time string (e.g. "Today", "3d ago", "Jan 15")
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

/** One hour in milliseconds — used for the "New" badge. */
const ONE_HOUR_MS = 60 * 60 * 1000;

/**
 * Top-level Flows page — Pro-gated.
 *
 * Shows a grid or compact list of `FlowCard` / `FlowListRow` components
 * for the authenticated user. Non-Pro users see an upgrade prompt instead.
 */
const FlowsPage: React.FC = () => {
    const { currentUser } = useAuth();
    const { isPro } = useSubscription();

    const navigate = useNavigate();

    const [flows, setFlows] = useState<FlowIndexEntry[]>([]);
    const [showDeleteDialog, setShowDeleteDialog] = useState(false);
    const [deleteTargetId, setDeleteTargetId] = useState<string | null>(null);
    const [viewMode, setViewMode] = useState<ViewMode>('cards');

    // Resume selection state (used in empty-flows view)
    const [resumes, setResumes] = useState<ResumeIndexEntry[]>([]);
    const [selectedResumeIds, setSelectedResumeIds] = useState<Set<string>>(new Set());

    const uid = currentUser?.uid;

    // Subscribe to realtime flow index updates
    useEffect(() => {
        if (!uid) return;
        return onFlowIndexChange(uid, setFlows);
    }, [uid]);

    // Subscribe to resume index (for empty-state picker)
    useEffect(() => {
        if (!uid || !isPro) return;
        return onIndexChange(uid, setResumes);
    }, [uid, isPro]);

    const handleDeleteClick = (id: string) => {
        setDeleteTargetId(id);
        setShowDeleteDialog(true);
    };

    const handleConfirmDelete = async () => {
        if (deleteTargetId && uid) {
            await deleteFlow(uid, deleteTargetId);
        }
        setShowDeleteDialog(false);
        setDeleteTargetId(null);
    };

    const sortedFlows = [...flows].sort((a, b) => b.updatedAt - a.updatedAt);
    const sortedResumes = [...resumes].sort((a, b) => b.updatedAt - a.updatedAt);

    const toggleResumeSelection = (id: string) => {
        setSelectedResumeIds(prev => {
            const next = new Set(prev);
            if (next.has(id)) next.delete(id);
            else next.add(id);
            return next;
        });
    };

    const handleCreateFlow = () => {
        if (selectedResumeIds.size === 0) return;
        const resumeParam = Array.from(selectedResumeIds).join(',');
        navigate(`/flows/new?resumes=${resumeParam}`);
    };

    return (
        <div className="-m-4 md:-m-6">
            {/* ── Header bar ──────────────────────────────────────── */}
            <div className="bg-white/80 dark:bg-gray-800/80 backdrop-blur-lg border-b border-gray-200/60 dark:border-gray-700/60">
                <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8">
                    <div className="flex items-center justify-between h-12">
                        <div className="flex items-center gap-3 min-w-0">
                            <h1 className="text-sm font-semibold text-gray-900 dark:text-white truncate">
                                My Flows
                            </h1>
                            {isPro && (
                                <>
                                    <span className="text-gray-300 dark:text-gray-600 shrink-0">·</span>
                                    <span className="text-xs text-gray-400 dark:text-gray-500 shrink-0">
                                        {flows.length} flow{flows.length !== 1 ? 's' : ''}
                                    </span>
                                </>
                            )}
                        </div>

                        {isPro && flows.length > 0 && (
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
                            </div>
                        )}
                    </div>
                </div>
            </div>

            {/* ── Content ───────────────────────────────────────────── */}
            <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-6">
                {!isPro ? (
                    /* Pro upgrade prompt */
                    <div className="flex flex-col items-center justify-center py-16 px-4">
                        <div className="flex h-16 w-16 items-center justify-center rounded-full bg-indigo-100 dark:bg-indigo-900/40 mb-4">
                            <Lock className="h-8 w-8 text-indigo-500" />
                        </div>
                        <h3 className="text-lg font-semibold text-gray-900 dark:text-white mb-2">
                            Flows is a Pro Feature
                        </h3>
                        <p className="text-sm text-gray-500 dark:text-gray-400 text-center max-w-sm mb-6">
                            Upgrade to Pro to create and manage flows that combine multiple
                            resumes for targeted job applications.
                        </p>
                        <Link
                            to="/subscribe"
                            className="inline-flex items-center gap-2 rounded-xl bg-indigo-600 px-6 py-3 text-sm font-semibold text-white shadow-sm hover:bg-indigo-700 transition-colors"
                        >
                            <Sparkles className="h-4 w-4" />
                            Upgrade to Pro
                        </Link>
                    </div>
                ) : flows.length === 0 ? (
                    <div className="flex flex-col items-center py-10 px-4">
                        {/* Header */}
                        <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-gray-900 dark:bg-white text-white dark:text-gray-900 mb-5 shadow-lg shadow-gray-200 dark:shadow-gray-900/40">
                            <GitMerge className="h-7 w-7" />
                        </div>
                        <h3 className="text-lg font-bold text-gray-900 dark:text-white mb-1">
                            Create Your First Flow
                        </h3>
                        <p className="text-sm text-gray-500 dark:text-gray-400 text-center max-w-md mb-8">
                            Select resumes below and we'll compare them against a job posting.
                        </p>

                        {sortedResumes.length === 0 ? (
                            /* ── No resumes yet — CTA to create one ─── */
                            <div className="w-full max-w-md flex flex-col items-center py-10 px-6 rounded-2xl border-2 border-dashed border-gray-200 dark:border-gray-700">
                                <FileText className="h-10 w-10 text-gray-300 dark:text-gray-600 mb-3" />
                                <p className="text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                                    No resumes yet
                                </p>
                                <p className="text-xs text-gray-400 dark:text-gray-500 text-center mb-5">
                                    Build your first resume, then come back to create a flow.
                                </p>
                                <Link
                                    to="/resumes"
                                    className="inline-flex items-center gap-2 rounded-xl bg-gray-900 dark:bg-white px-5 py-2.5 text-sm font-semibold text-white dark:text-gray-900 shadow-sm hover:bg-gray-800 dark:hover:bg-gray-100 transition-colors"
                                >
                                    <Plus className="h-4 w-4" />
                                    Create a Resume
                                </Link>
                            </div>
                        ) : (
                            /* ── Resume picker ──────────────────────── */
                            <div className="w-full max-w-md">
                                <label className="text-xs font-semibold text-gray-500 dark:text-gray-400 uppercase tracking-wider mb-3 flex items-center gap-1.5">
                                    <FileText className="w-3.5 h-3.5" />
                                    Select Resumes ({selectedResumeIds.size} of {sortedResumes.length})
                                </label>
                                <div className="mt-2 rounded-xl border border-gray-200 dark:border-gray-700 divide-y divide-gray-100 dark:divide-gray-700/60 overflow-hidden max-h-72 overflow-y-auto">
                                    {sortedResumes.map(r => {
                                        const isSelected = selectedResumeIds.has(r.id);
                                        return (
                                            <button
                                                key={r.id}
                                                type="button"
                                                onClick={() => toggleResumeSelection(r.id)}
                                                className={`w-full flex items-center gap-3 px-4 py-3 text-left transition-colors ${isSelected
                                                    ? 'bg-indigo-50 dark:bg-indigo-950/30'
                                                    : 'hover:bg-gray-50 dark:hover:bg-gray-800/60'
                                                    }`}
                                            >
                                                {/* Checkbox */}
                                                <div className={`flex items-center justify-center h-5 w-5 rounded-md border-2 transition-colors shrink-0 ${isSelected
                                                    ? 'bg-gray-900 dark:bg-white border-gray-900 dark:border-white'
                                                    : 'border-gray-300 dark:border-gray-600'
                                                    }`}>
                                                    {isSelected && <Check className="h-3 w-3 text-white dark:text-gray-900" />}
                                                </div>

                                                {/* Resume info */}
                                                <div className="min-w-0 flex-1">
                                                    <p className="text-sm font-semibold text-gray-900 dark:text-white truncate">
                                                        {r.name || 'Unnamed'}
                                                    </p>
                                                    <p className="text-xs text-gray-500 dark:text-gray-400 truncate">
                                                        {r.resumeTitle || r.roleName || 'Untitled resume'}
                                                    </p>
                                                </div>

                                                {/* Org badge */}
                                                {r.createdForOrg && (
                                                    <span className="hidden sm:inline-flex items-center gap-1 text-[11px] font-medium text-gray-400 dark:text-gray-500 bg-gray-100 dark:bg-gray-700/50 rounded-full px-2 py-0.5 shrink-0">
                                                        <Briefcase className="h-2.5 w-2.5" />
                                                        {r.createdForOrg}
                                                    </span>
                                                )}
                                            </button>
                                        );
                                    })}
                                </div>

                                {/* Create Flow button */}
                                <button
                                    onClick={handleCreateFlow}
                                    disabled={selectedResumeIds.size === 0}
                                    className="mt-4 w-full inline-flex items-center justify-center gap-2 rounded-xl bg-gray-900 dark:bg-white px-5 py-3 text-sm font-semibold text-white dark:text-gray-900 shadow-sm hover:bg-gray-800 dark:hover:bg-gray-100 transition-colors disabled:opacity-40 disabled:cursor-not-allowed"
                                >
                                    Create Flow
                                    <ArrowRight className="h-4 w-4" />
                                </button>
                            </div>
                        )}
                    </div>
                ) : viewMode === 'cards' ? (
                    /* ── Card grid ──────────────────────────────────── */
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                        {sortedFlows.map(flow => (
                            <FlowCard
                                key={`f-${flow.id}`}
                                flow={flow}
                                onDelete={handleDeleteClick}
                            />
                        ))}
                    </div>
                ) : (
                    /* ── List view ──────────────────────────────────── */
                    <div className="flex flex-col gap-1">
                        {sortedFlows.map(flow => (
                            <FlowListRow
                                key={`fl-${flow.id}`}
                                flow={flow}
                                onDelete={handleDeleteClick}
                            />
                        ))}
                    </div>
                )}

                <ConfirmDialog
                    isOpen={showDeleteDialog}
                    title="Delete Flow"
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
 *  Compact flow list row component
 * ─────────────────────────────────────────────────────────────── */

interface FlowListRowProps {
    /** Flow index entry to display */
    flow: FlowIndexEntry;
    /** Called when the delete action is triggered */
    onDelete?: (id: string) => void;
}

/**
 * A compact list-row view of a flow, showing key metadata in a single
 * horizontal line. Displays the flow icon, title, resume count, job
 * posting info, timestamp, and quick actions (Open, Delete).
 */
const FlowListRow: React.FC<FlowListRowProps> = ({ flow, onDelete }) => {
    const navigate = useNavigate();
    const title = flow.title || 'Untitled Flow';
    const isNew = Date.now() - flow.createdAt < ONE_HOUR_MS;

    return (
        <div
            onClick={() => navigate(`/resumes/flow/${flow.id}`)}
            className="group relative flex items-center gap-3 rounded-xl px-3 py-2.5 cursor-pointer transition-all hover:bg-indigo-50/60 dark:hover:bg-indigo-950/30"
        >
            {/* Flow icon */}
            <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-indigo-100 dark:bg-indigo-800/60 text-indigo-600 dark:text-indigo-300">
                <GitMerge className="h-4 w-4" />
            </div>

            {/* Main content */}
            <div className="flex-1 min-w-0 flex items-center gap-3">
                {/* Title + meta */}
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
                        <span className="flex items-center gap-1 shrink-0">
                            <FileText className="h-3 w-3 text-gray-400" />
                            {flow.sourceResumeCount} resume{flow.sourceResumeCount !== 1 ? 's' : ''}
                        </span>
                        {flow.jobPostingTitle && (
                            <span className="flex items-center gap-1 truncate">
                                <Briefcase className="h-3 w-3 text-gray-400 shrink-0" />
                                {flow.jobPostingTitle}
                            </span>
                        )}
                        {flow.description && (
                            <span className="truncate hidden sm:inline">
                                {flow.description}
                            </span>
                        )}
                    </div>
                </div>

                {/* Timestamp */}
                <span className="text-xs text-gray-400 dark:text-gray-500 flex items-center gap-1 shrink-0 whitespace-nowrap">
                    <Clock className="h-3 w-3" />
                    {formatRelativeTime(flow.updatedAt)}
                </span>
            </div>

            {/* Quick actions */}
            <div className="flex items-center gap-0.5 shrink-0 opacity-0 group-hover:opacity-100 transition-opacity">
                <button
                    onClick={e => {
                        e.stopPropagation();
                        navigate(`/resumes/flow/${flow.id}`);
                    }}
                    className="flex items-center justify-center h-7 w-7 rounded-md text-gray-400 hover:text-gray-900 dark:hover:text-white hover:bg-gray-100 dark:hover:bg-gray-700 transition-colors"
                    title="Open"
                >
                    <Edit3 className="h-3.5 w-3.5" />
                </button>
                {onDelete && (
                    <button
                        onClick={e => {
                            e.stopPropagation();
                            onDelete(flow.id);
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

export default FlowsPage;
