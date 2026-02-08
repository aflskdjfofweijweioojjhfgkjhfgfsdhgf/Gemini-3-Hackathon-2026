import {
    Clock,
    Edit3,
    GitMerge,
    Trash2,
    Zap,
} from 'lucide-react';
import React, { useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import { updateFlowTitle } from '../services/firestoreService';
import { FlowIndexEntry } from '../types';
import InlineField from './InlineField';

/** One hour in milliseconds — used for the "New" badge. */
const ONE_HOUR_MS = 60 * 60 * 1000;

function isNew(timestamp: number): boolean {
    return Date.now() - timestamp < ONE_HOUR_MS;
}

export interface FlowCardProps {
    /** Flow index entry to display */
    flow: FlowIndexEntry;
    /** Called when the delete action is triggered */
    onDelete?: (id: string) => void;
}

/**
 * A standalone flow card with inline-editable title and description.
 *
 * Uses indigo/lavender card styling to visually distinguish flows from
 * resume cards. Can be dropped into any page that has access to a
 * `FlowIndexEntry`.
 *
 * Title auto-saves via `updateFlowTitle`.
 */
const FlowCard: React.FC<FlowCardProps> = ({ flow, onDelete }) => {
    const navigate = useNavigate();

    const handleTitleSave = useCallback(
        (value: string) => {
            updateFlowTitle(flow.uid, flow.id, value);
        },
        [flow.uid, flow.id],
    );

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
            year: 'numeric',
        });
    };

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
                        {/* Editable title */}
                        <div className="flex items-center gap-2">
                            <InlineField
                                value={flow.title || ''}
                                placeholder="Add a title…"
                                onSave={handleTitleSave}
                                className="text-base font-semibold"
                            />
                            {isNew(flow.createdAt) && (
                                <span className="inline-flex items-center gap-0.5 shrink-0 rounded-full bg-amber-100 dark:bg-amber-900/50 px-1.5 py-0.5 text-[10px] font-bold uppercase tracking-wider text-amber-700 dark:text-amber-300">
                                    <Zap className="h-2.5 w-2.5" />
                                    New
                                </span>
                            )}
                        </div>

                        {/* Resume count */}
                        <p className="text-sm text-gray-500 dark:text-gray-400 truncate flex items-center gap-1.5 mt-0.5">
                            <GitMerge className="h-3.5 w-3.5" />
                            {flow.sourceResumeCount} resume
                            {flow.sourceResumeCount !== 1 ? 's' : ''}
                        </p>

                        {/* Timestamp */}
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
                    onClick={e => {
                        e.stopPropagation();
                        navigate(`/resumes/flow/${flow.id}`);
                    }}
                    className="flex-1 flex items-center justify-center gap-2 px-4 py-3 text-sm font-medium text-gray-600 dark:text-gray-300 hover:bg-indigo-100/50 dark:hover:bg-indigo-900/30 transition-colors"
                >
                    <Edit3 className="h-4 w-4" />
                    Open
                </button>
                {onDelete && (
                    <>
                        <div className="w-px self-stretch bg-indigo-100 dark:bg-indigo-800/50" />
                        <button
                            onClick={e => {
                                e.stopPropagation();
                                onDelete(flow.id);
                            }}
                            className="flex items-center justify-center gap-2 px-4 py-3 text-sm font-medium text-gray-400 hover:text-red-600 dark:hover:text-red-400 hover:bg-red-50 dark:hover:bg-red-900/30 transition-colors"
                        >
                            <Trash2 className="h-4 w-4" />
                        </button>
                    </>
                )}
            </div>
        </div>
    );
};

export default FlowCard;
