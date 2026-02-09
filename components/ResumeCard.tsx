import {
    BarChart3,
    Briefcase,
    Building2,
    Check,
    Clock,
    Edit3,
    ExternalLink,
    Link2,
    Trash2,
    Zap,
} from 'lucide-react';
import React, { useCallback } from 'react';
import { Link } from 'react-router-dom';
import { PERSONA_CONFIGS, PERSONA_MAP } from '../ai_personas';
import { updateResumeCardFields } from '../services/firestoreService';
import { Persona, ResumeIndexEntry } from '../types';
import InlineField from './InlineField';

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

function isNew(timestamp: number): boolean {
    return Date.now() - timestamp < ONE_HOUR_MS;
}

export interface ResumeCardProps {
    /** Resume index entry to display */
    resume: ResumeIndexEntry;
    /** Firebase user ID of the owner */
    uid: string;
    /** Whether this card is currently selected for flow creation */
    isSelected?: boolean;
    /** Called when the selection checkbox is toggled */
    onToggle?: (id: string) => void;
    /** Called when the delete action is triggered */
    onDelete?: (id: string) => void;
}

/**
 * A standalone resume card with inline-editable metadata fields.
 *
 * Displays resume title, description, target company, score badges,
 * and action buttons (Edit, Insights, Delete). Can be dropped into
 * any page that has access to a `ResumeIndexEntry`.
 *
 * Fields auto-save to both `resumeNodes` and `resumeIndex` atomically
 * via `updateResumeCardFields`.
 */
const ResumeCard: React.FC<ResumeCardProps> = ({
    resume,
    uid,
    isSelected = false,
    onToggle,
    onDelete,
}) => {
    const handleSave = useCallback(
        (field: string, value: string) => {
            if (field === 'resumeTitle') {
                updateResumeCardFields(uid, resume.id, { resumeTitle: value });
            } else if (field === 'description') {
                updateResumeCardFields(uid, resume.id, { description: value });
            } else if (field === 'createdForOrg') {
                updateResumeCardFields(uid, resume.id, {
                    createdFor: { organization: value },
                });
            } else if (field === 'jobPostingTitle') {
                updateResumeCardFields(uid, resume.id, { jobPostingTitle: value });
            } else if (field === 'createdForUrl') {
                updateResumeCardFields(uid, resume.id, {
                    createdFor: { url: value },
                });
            }
        },
        [uid, resume.id],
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
            onClick={() => onToggle?.(resume.id)}
            className={`group relative flex flex-col bg-white dark:bg-gray-800 rounded-2xl border-2 shadow-sm hover:shadow-md transition-all overflow-hidden ${onToggle ? 'cursor-pointer' : ''
                } ${isSelected
                    ? 'border-indigo-500 dark:border-indigo-400 ring-2 ring-indigo-500/20'
                    : 'border-gray-100 dark:border-gray-700'
                }`}
        >
            {/* Selection checkbox overlay */}
            {onToggle && (
                <div
                    className={`absolute top-3 right-3 z-10 flex h-6 w-6 items-center justify-center rounded-full transition-all ${isSelected
                        ? 'bg-indigo-600 text-white scale-100'
                        : 'bg-gray-200 dark:bg-gray-700 text-transparent scale-90 opacity-0 group-hover:opacity-100 group-hover:scale-100'
                        }`}
                >
                    <Check className="h-3.5 w-3.5" />
                </div>
            )}

            {/* Card body */}
            <div className="flex-1 p-5">
                <div className="flex items-start gap-4">
                    {/* Avatar */}
                    <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-gray-900 dark:bg-white text-white dark:text-gray-900 text-lg font-semibold">
                        {(resume.resumeTitle || resume.name || 'R').charAt(0).toUpperCase()}
                    </div>

                    <div className="flex-1 min-w-0">
                        {/* Editable title */}
                        <div className="flex items-center gap-2">
                            <InlineField
                                value={resume.resumeTitle || ''}
                                placeholder="Add a title…"
                                onSave={v => handleSave('resumeTitle', v)}
                                className="text-base font-semibold"
                            />
                            {isNew(resume.createdAt) && (
                                <span className="inline-flex items-center gap-0.5 shrink-0 rounded-full bg-amber-100 dark:bg-amber-900/50 px-1.5 py-0.5 text-[10px] font-bold uppercase tracking-wider text-amber-700 dark:text-amber-300">
                                    <Zap className="h-2.5 w-2.5" />
                                    New
                                </span>
                            )}
                        </div>

                        {/* Editable description — prominent size */}
                        <div className="mt-1">
                            <InlineField
                                value={resume.description || ''}
                                placeholder="Add a description…"
                                onSave={v => handleSave('description', v)}
                                className="text-sm text-gray-600 dark:text-gray-300"
                            />
                        </div>

                        {/* Editable target company + URL */}
                        <div className="flex items-center gap-1.5 mt-1.5">
                            <Building2 className="h-3 w-3 text-gray-400 shrink-0" />
                            <InlineField
                                value={resume.createdForOrg || ''}
                                placeholder="Add target company…"
                                onSave={v => handleSave('createdForOrg', v)}
                                className="text-xs text-gray-500 dark:text-gray-400"
                            />
                        </div>

                        {/* Editable job posting title */}
                        <div className="flex items-center gap-1.5 mt-1">
                            <Briefcase className="h-3 w-3 text-gray-400 shrink-0" />
                            <InlineField
                                value={resume.jobPostingTitle || ''}
                                placeholder="Add job posting title…"
                                onSave={v => handleSave('jobPostingTitle', v)}
                                className="text-xs text-gray-500 dark:text-gray-400"
                            />
                        </div>

                        {/* Editable job posting URL */}
                        <div className="flex items-center gap-1.5 mt-1">
                            <Link2 className="h-3 w-3 text-gray-400 shrink-0" />
                            <InlineField
                                value={resume.createdForUrl || ''}
                                placeholder="Add job posting URL…"
                                onSave={v => handleSave('createdForUrl', v)}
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
                {resume.latestScores &&
                    Object.keys(resume.latestScores).length > 0 && (
                        <div className="flex items-center gap-1.5 mt-3">
                            {PERSONA_ORDER.filter(p => resume.latestScores?.[p] != null).map(
                                persona => {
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
                                },
                            )}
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
                {onDelete && (
                    <>
                        <div className="w-px self-stretch bg-gray-100 dark:bg-gray-700" />
                        <button
                            onClick={e => {
                                e.stopPropagation();
                                onDelete(resume.id);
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

export default ResumeCard;
