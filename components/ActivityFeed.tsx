import { Check, Clock, GitBranch, Loader2, RotateCcw } from 'lucide-react';
import React, { useEffect, useRef, useState } from 'react';
import { PERSONA_MAP } from '../ai_personas';
import { ActivityItem, Persona } from '../types';

// ---------------------------------------------------------------------------
// Time-staged processing messages
// ---------------------------------------------------------------------------
// Tone: Sam Altman — optimistic, visionary, earnest, slightly grand.
// Stages progress from vague/exploratory → specific/precise over ~60 s.
// ---------------------------------------------------------------------------

/** Each inner array corresponds to a ~10-second time window. */
const STAGED_MESSAGES: string[][] = [
    // Stage 0 — 0-10 s: Vague, exploratory, setting the scene
    [
        'Reading between the lines…',
        'Taking in the full picture…',
        'Understanding the shape of your story…',
        'Opening up a fascinating document…',
        'Absorbing everything you\'ve built so far…',
        'Looking at this with fresh eyes…',
        'Starting to see what we\'re working with…',
    ],
    // Stage 1 — 11-20 s: Finding structure and intent
    [
        'Finding the signal in the noise…',
        'Connecting the throughlines of your career…',
        'Identifying the patterns that matter…',
        'Recognizing your unique inflection points…',
        'Mapping the arc of your professional journey…',
        'Uncovering the narrative only you can tell…',
        'Seeing how the pieces fit together…',
    ],
    // Stage 2 — 21-30 s: Active analysis, growing precision
    [
        'Weighing impact against potential…',
        'Benchmarking against what great looks like…',
        'Evaluating depth and breadth of expertise…',
        'Analyzing where your skills intersect…',
        'Measuring the things that actually matter…',
        'Assessing the signals of real leadership…',
        'Quantifying what sets you apart…',
    ],
    // Stage 3 — 31-40 s: Calibrating, refining
    [
        'Calibrating our confidence on every dimension…',
        'Refining the analysis layer by layer…',
        'Cross-referencing against industry benchmarks…',
        'Sharpening the recommendations for you…',
        'Building a competitive profile worth reading…',
        'Distilling this into actionable intelligence…',
        'Fine-tuning the details…',
    ],
    // Stage 4 — 41-50 s: Wrapping up
    [
        'Putting the finishing touches on your insights…',
        'Running final quality checks…',
        'Synthesizing everything into a clear picture…',
        'Making sure nothing important was missed…',
        'Assembling the complete analysis…',
        'Polishing the results to a high shine…',
    ],
    // Stage 5 — 51 s+: Patience, it's worth it
    [
        'The best insights are worth an extra moment…',
        'Great analysis takes a little more time…',
        'Still working — this one\'s worth the wait…',
        'Almost there — perfecting the final details…',
        'Wrapping up — thank you for your patience…',
        'Just a few more seconds of magic…',
    ],
];

/** Interval in milliseconds between message rotations. */
const MESSAGE_ROTATE_MS = 6_000;

/** Duration of each time stage in milliseconds. */
const STAGE_DURATION_MS = 10_000;

/**
 * Picks a random element from an array.
 */
function pickRandom(items: string[]): string {
    return items[Math.floor(Math.random() * items.length)];
}

/**
 * Cycles through time-staged processing messages with random, non-repeating
 * selection within each stage. Progresses from vague/exploratory to
 * specific/precise as elapsed time increases.
 *
 * Messages rotate every {@link MESSAGE_ROTATE_MS} (6 s) and advance through
 * stages every {@link STAGE_DURATION_MS} (10 s), covering ~60 s of
 * total processing time before looping the final stage.
 */
function useRotatingMessage(): string {
    const [message, setMessage] = useState(() => pickRandom(STAGED_MESSAGES[0]));
    const usedRef = useRef<Map<number, Set<string>>>(new Map());
    const startRef = useRef(Date.now());

    useEffect(() => {
        const timer = setInterval(() => {
            const elapsed = Date.now() - startRef.current;
            const stageIndex = Math.min(
                Math.floor(elapsed / STAGE_DURATION_MS),
                STAGED_MESSAGES.length - 1,
            );
            const pool = STAGED_MESSAGES[stageIndex];
            const used = usedRef.current;

            let seen = used.get(stageIndex);
            if (!seen || seen.size >= pool.length) {
                seen = new Set();
                used.set(stageIndex, seen);
            }

            const available = pool.filter(m => !seen!.has(m));
            const pick = pickRandom(available);
            seen.add(pick);

            setMessage(pick);
        }, MESSAGE_ROTATE_MS);

        return () => clearInterval(timer);
    }, []);

    return message;
}

/**
 * Renders a rotating status message and a reassurance note below
 * the active processing step. Messages fade in and out with each rotation.
 */
const ActiveStepFeedback: React.FC = () => {
    const message = useRotatingMessage();

    return (
        <div className="mt-1.5 space-y-1">
            <p
                key={message}
                className="text-xs text-indigo-600 dark:text-indigo-400 italic animate-fade-in-out"
            >
                {message}
            </p>
            <p className="text-[11px] text-gray-400 dark:text-gray-500">
                This may take a moment — please don't refresh or leave this page.
            </p>
        </div>
    );
};

// --- Upload Progress Types (for UploadPage compatibility) ---

export interface ActivityStep {
    id: string;
    label: string;
    status: 'pending' | 'active' | 'complete' | 'error';
    timestamp?: string;
    detail?: string;
}

interface ActivityFeedProps {
    items?: ActivityItem[];
    steps?: ActivityStep[];
    selectedId?: string | null;
    onSelectFeedback?: (feedbackId: string) => void;
    onRestoreVersion?: (version: number) => void;
}

/**
 * Formats a timestamp as a relative time string (e.g., "2h ago", "Yesterday").
 */
const formatRelativeTime = (timestamp: number): string => {
    const now = Date.now();
    const diff = now - timestamp;
    const minutes = Math.floor(diff / 60000);
    const hours = Math.floor(diff / 3600000);
    const days = Math.floor(diff / 86400000);

    if (minutes < 1) return 'Just now';
    if (minutes < 60) return `${minutes}m ago`;
    if (hours < 24) return `${hours}h ago`;
    if (days === 1) return 'Yesterday';
    if (days < 7) return `${days}d ago`;
    return new Date(timestamp).toLocaleDateString();
};

/**
 * Returns the icon component for a persona.
 */
const getPersonaIcon = (persona: Persona) => {
    const config = PERSONA_MAP[persona];
    const Icon = config?.icon;
    const colorMap: Record<Persona, string> = {
        corporate: 'text-purple-500',
        team: 'text-blue-500',
        ats: 'text-emerald-500',
    };
    return Icon ? <Icon className={`w-5 h-5 ${colorMap[persona]}`} /> : null;
};

/**
 * Returns the display name for a persona.
 */
const getPersonaName = (persona: Persona): string => {
    return PERSONA_MAP[persona]?.name ?? persona;
};

/**
 * Activity feed component supporting two modes:
 * - Upload progress steps (for UploadPage)
 * - Timeline of feedback and versions (for RubricPage)
 */
const ActivityFeed: React.FC<ActivityFeedProps> = ({
    items,
    steps,
    selectedId,
    onSelectFeedback,
    onRestoreVersion
}) => {
    // Mode 1: Render upload progress steps (UploadPage)
    if (steps && steps.length > 0) {
        return (
            <div className="flow-root">
                <ul role="list" className="-mb-8">
                    {steps.map((step, idx) => (
                        <li key={step.id}>
                            <div className="relative pb-8">
                                {idx !== steps.length - 1 && (
                                    <span
                                        className="absolute left-4 top-4 -ml-px h-full w-0.5 bg-gray-200 dark:bg-gray-700"
                                        aria-hidden="true"
                                    />
                                )}
                                <div className="relative flex space-x-3">
                                    <div>
                                        <span className={`flex h-8 w-8 items-center justify-center rounded-full ring-4 ring-white dark:ring-gray-900 ${step.status === 'complete' ? 'bg-green-100 dark:bg-green-900/30' :
                                            step.status === 'active' ? 'bg-gray-900 dark:bg-white ring-4 ring-gray-100 dark:ring-gray-700' :
                                                step.status === 'error' ? 'bg-red-100 dark:bg-red-900/30' :
                                                    'bg-gray-100 dark:bg-gray-800'
                                            }`}>
                                            {step.status === 'complete' ? (
                                                <Check className="w-4 h-4 text-green-600 dark:text-green-400" />
                                            ) : step.status === 'active' ? (
                                                <Loader2 className="w-4 h-4 text-gray-500 dark:text-gray-300 animate-spin" />
                                            ) : step.status === 'error' ? (
                                                <span className="w-2 h-2 bg-red-500 rounded-full" />
                                            ) : (
                                                <span className="w-2 h-2 bg-gray-400 rounded-full" />
                                            )}
                                        </span>
                                    </div>
                                    <div className="flex min-w-0 flex-1 justify-between space-x-4 pt-1.5">
                                        <div>
                                            <p className={`text-sm font-medium ${step.status === 'error' ? 'text-red-600 dark:text-red-400' :
                                                step.status === 'complete' || step.status === 'active' ? 'text-gray-900 dark:text-white' :
                                                    'text-gray-500 dark:text-gray-400'
                                                }`}>
                                                {step.label}
                                            </p>
                                            {step.status === 'active' && (
                                                <ActiveStepFeedback />
                                            )}
                                            {step.detail && (
                                                <p className="text-xs text-gray-500 dark:text-gray-400 break-all">
                                                    {step.detail}
                                                </p>
                                            )}
                                        </div>
                                        {step.timestamp && (
                                            <div className="whitespace-nowrap text-right text-xs text-gray-500 dark:text-gray-400">
                                                {step.timestamp}
                                            </div>
                                        )}
                                    </div>
                                </div>
                            </div>
                        </li>
                    ))}
                </ul>
            </div>
        );
    }

    // Empty state for timeline mode
    if (!items || items.length === 0) {
        return (
            <div className="text-center py-8 text-gray-500 dark:text-gray-400">
                <Clock className="w-8 h-8 mx-auto mb-2 opacity-50" />
                <p className="text-sm">No activity yet</p>
                <p className="text-xs mt-1">Run an analysis to get started</p>
            </div>
        );
    }

    // Mode 2: Render timeline items (RubricPage)
    return (
        <div className="flow-root">
            <ul role="list" className="-mb-8">
                {items.map((item, idx) => (
                    <li key={item.id}>
                        <div className="relative pb-8">
                            {idx !== items.length - 1 && (
                                <span
                                    className="absolute left-4 top-4 -ml-px h-full w-0.5 bg-gray-200 dark:bg-gray-700"
                                    aria-hidden="true"
                                />
                            )}

                            <div className="relative flex space-x-3">
                                <div>
                                    {item.type === 'feedback' && item.persona ? (
                                        <span className="flex h-8 w-8 items-center justify-center rounded-full bg-gray-100 dark:bg-gray-800 ring-4 ring-white dark:ring-gray-900">
                                            {getPersonaIcon(item.persona)}
                                        </span>
                                    ) : item.type === 'version' ? (
                                        <span className="flex h-8 w-8 items-center justify-center rounded-full bg-amber-100 dark:bg-amber-900/30 ring-4 ring-white dark:ring-gray-900">
                                            <GitBranch className="w-4 h-4 text-amber-600 dark:text-amber-400" />
                                        </span>
                                    ) : (
                                        <span className="flex h-8 w-8 items-center justify-center rounded-full bg-green-100 dark:bg-green-900/30 ring-4 ring-white dark:ring-gray-900">
                                            <RotateCcw className="w-4 h-4 text-green-600 dark:text-green-400" />
                                        </span>
                                    )}
                                </div>

                                <div className="flex min-w-0 flex-1 justify-between space-x-4 pt-1.5">
                                    <div>
                                        {item.type === 'feedback' && item.persona && (
                                            <button
                                                onClick={() => item.feedbackId && onSelectFeedback?.(item.feedbackId)}
                                                className={`text-left hover:underline ${selectedId === item.feedbackId
                                                    ? 'font-semibold text-gray-900 dark:text-white'
                                                    : 'text-gray-900 dark:text-white'
                                                    }`}
                                            >
                                                <p className="text-sm font-medium">
                                                    {getPersonaName(item.persona)}
                                                </p>
                                                {item.score !== undefined && (
                                                    <p className="text-xs text-gray-500 dark:text-gray-400">
                                                        Score: {item.score}/100
                                                    </p>
                                                )}
                                            </button>
                                        )}

                                        {item.type === 'version' && (
                                            <div>
                                                <p className="text-sm font-medium text-gray-900 dark:text-white">
                                                    Version {item.version}
                                                </p>
                                                {item.diffSummary && (
                                                    <p className="text-xs text-gray-500 dark:text-gray-400">
                                                        <span className="text-green-600">+{item.diffSummary.added}</span>
                                                        {' '}
                                                        <span className="text-red-600">-{item.diffSummary.removed}</span>
                                                        {' '}
                                                        <span className="text-amber-600">~{item.diffSummary.modified}</span>
                                                    </p>
                                                )}
                                                {onRestoreVersion && (
                                                    <button
                                                        onClick={() => item.version && onRestoreVersion(item.version)}
                                                        className="inline-flex items-center gap-1 text-xs font-medium text-gray-900 dark:text-white hover:text-gray-600 dark:hover:text-gray-300 transition-colors"
                                                    >
                                                        Restore
                                                    </button>
                                                )}
                                            </div>
                                        )}

                                        {item.type === 'restore' && (
                                            <p className="text-sm text-gray-600 dark:text-gray-400">
                                                Restored to v{item.version}
                                            </p>
                                        )}
                                    </div>

                                    <div className="whitespace-nowrap text-right text-xs text-gray-500 dark:text-gray-400">
                                        {formatRelativeTime(item.timestamp)}
                                    </div>
                                </div>
                            </div>
                        </div>
                    </li>
                ))}
            </ul>
        </div>
    );
};

export default ActivityFeed;
