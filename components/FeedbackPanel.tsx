import { AlertTriangle, ArrowRight, Award, CheckCircle, ChevronDown, ChevronRight, Lightbulb, Target, TrendingUp, XCircle } from 'lucide-react';
import React, { useState } from 'react';
import { BulletFeedback, HighlightType, JobFeedback, RubricResult } from '../types';

interface FeedbackPanelProps {
    result: RubricResult | null;
    onHighlight?: (jobIndex: number, bulletIndex: number) => void;
}

// ─── Score ring ────────────────────────────────────────────────────

const ScoreRing: React.FC<{ score: number; size?: number }> = ({ score, size = 96 }) => {
    const radius = (size - 10) / 2;
    const circumference = 2 * Math.PI * radius;
    const progress = (score / 100) * circumference;

    const color =
        score >= 80 ? 'text-emerald-500' :
            score >= 60 ? 'text-yellow-500' :
                score >= 40 ? 'text-orange-500' :
                    'text-red-500';

    const trackColor =
        score >= 80 ? 'text-emerald-100 dark:text-emerald-900/30' :
            score >= 60 ? 'text-yellow-100 dark:text-yellow-900/30' :
                score >= 40 ? 'text-orange-100 dark:text-orange-900/30' :
                    'text-red-100 dark:text-red-900/30';

    return (
        <div className="relative" style={{ width: size, height: size }}>
            <svg className="transform -rotate-90" width={size} height={size}>
                <circle
                    cx={size / 2} cy={size / 2} r={radius}
                    fill="none" strokeWidth="6"
                    className={`stroke-current ${trackColor}`}
                />
                <circle
                    cx={size / 2} cy={size / 2} r={radius}
                    fill="none" strokeWidth="6" strokeLinecap="round"
                    strokeDasharray={circumference}
                    strokeDashoffset={circumference - progress}
                    className={`stroke-current ${color} transition-all duration-1000 ease-out`}
                />
            </svg>
            <div className="absolute inset-0 flex flex-col items-center justify-center">
                <span className="text-2xl font-bold text-gray-900 dark:text-white leading-none">{score}</span>
                <span className="text-[10px] text-gray-400 font-medium mt-0.5">/100</span>
            </div>
        </div>
    );
};

// ─── Inline badge ──────────────────────────────────────────────────

const ScoreBadge: React.FC<{ score: number }> = ({ score }) => {
    const color = score >= 80 ? 'bg-emerald-100 text-emerald-700 dark:bg-emerald-900/40 dark:text-emerald-300'
        : score >= 60 ? 'bg-yellow-100 text-yellow-700 dark:bg-yellow-900/40 dark:text-yellow-300'
            : score >= 40 ? 'bg-orange-100 text-orange-700 dark:bg-orange-900/40 dark:text-orange-300'
                : 'bg-red-100 text-red-700 dark:bg-red-900/40 dark:text-red-300';

    return (
        <span className={`inline-flex items-center justify-center min-w-[32px] px-2 py-0.5 text-xs font-bold rounded-full ${color}`}>
            {score}
        </span>
    );
};

// ─── Highlight styling ─────────────────────────────────────────────

const highlightStyles: Record<HighlightType, { bg: string; text: string; icon: React.ReactNode; border: string }> = {
    strength: {
        bg: 'bg-emerald-50 dark:bg-emerald-900/10',
        border: 'border-emerald-200/60 dark:border-emerald-800/40',
        text: 'text-emerald-700 dark:text-emerald-400',
        icon: <CheckCircle className="w-4 h-4 text-emerald-500 shrink-0" />,
    },
    warning: {
        bg: 'bg-amber-50 dark:bg-amber-900/10',
        border: 'border-amber-200/60 dark:border-amber-800/40',
        text: 'text-amber-700 dark:text-amber-400',
        icon: <AlertTriangle className="w-4 h-4 text-amber-500 shrink-0" />,
    },
    critical: {
        bg: 'bg-red-50 dark:bg-red-900/10',
        border: 'border-red-200/60 dark:border-red-800/40',
        text: 'text-red-700 dark:text-red-400',
        icon: <XCircle className="w-4 h-4 text-red-500 shrink-0" />,
    },
};

// ─── Bullet feedback card ──────────────────────────────────────────

const BulletItem: React.FC<{ bullet: BulletFeedback; onClick?: () => void }> = ({ bullet, onClick }) => {
    const s = highlightStyles[bullet.highlightType];

    return (
        <button
            onClick={onClick}
            className={`w-full text-left p-3 rounded-xl border ${s.bg} ${s.border} transition-all hover:shadow-sm group`}
        >
            <div className="flex items-start gap-2.5">
                <div className="mt-0.5">{s.icon}</div>
                <div className="flex-1 min-w-0">
                    <p className="text-xs text-gray-400 dark:text-gray-500 truncate font-mono leading-relaxed">
                        "{bullet.originalText.slice(0, 70)}{bullet.originalText.length > 70 ? '…' : ''}"
                    </p>
                    <p className={`text-sm mt-1 leading-relaxed ${s.text}`}>{bullet.feedback}</p>
                    {bullet.suggestion && (
                        <div className="flex items-center gap-1.5 mt-2 pt-2 border-t border-gray-200/50 dark:border-gray-700/50">
                            <div className="flex-shrink-0 w-5 h-5 rounded-full bg-gray-100 dark:bg-gray-700 flex items-center justify-center">
                                <Lightbulb className="w-3 h-3 text-gray-500 dark:text-gray-400" />
                            </div>
                            <span className="text-xs text-gray-600 dark:text-gray-400 leading-relaxed italic">
                                {bullet.suggestion}
                            </span>
                        </div>
                    )}
                </div>
                <ScoreBadge score={bullet.score} />
            </div>
        </button>
    );
};

// ─── Collapsible job section ───────────────────────────────────────

const JobSection: React.FC<{ job: JobFeedback; index: number; onBulletClick?: (bulletIndex: number) => void }> = ({ job, index, onBulletClick }) => {
    const [expanded, setExpanded] = useState(index === 0);

    return (
        <div className="border border-gray-200 dark:border-gray-700/60 rounded-xl overflow-hidden bg-white dark:bg-gray-800/50">
            <button
                onClick={() => setExpanded(!expanded)}
                className="w-full flex items-center justify-between p-4 hover:bg-gray-50 dark:hover:bg-gray-700/30 transition-colors"
            >
                <div className="flex items-center gap-3 text-left">
                    <div className="flex items-center justify-center w-7 h-7 rounded-lg bg-gray-100 dark:bg-gray-700 text-xs font-bold text-gray-500 dark:text-gray-400">
                        {index + 1}
                    </div>
                    <div>
                        <p className="text-sm font-semibold text-gray-900 dark:text-white">{job.roleName}</p>
                        <p className="text-xs text-gray-400 dark:text-gray-500">{job.companyName}</p>
                    </div>
                </div>
                <div className="flex items-center gap-3">
                    <ScoreBadge score={job.score} />
                    {expanded
                        ? <ChevronDown className="w-4 h-4 text-gray-400" />
                        : <ChevronRight className="w-4 h-4 text-gray-400" />
                    }
                </div>
            </button>

            {expanded && (
                <div className="px-4 pb-4 space-y-3">
                    <p className="text-sm text-gray-600 dark:text-gray-300 bg-gray-50 dark:bg-gray-900/40 p-3 rounded-lg leading-relaxed border border-gray-100 dark:border-gray-800">
                        {job.summary}
                    </p>
                    <div className="space-y-2">
                        {job.bullets.map((bullet, idx) => (
                            <BulletItem
                                key={idx}
                                bullet={bullet}
                                onClick={() => onBulletClick?.(bullet.bulletIndex)}
                            />
                        ))}
                    </div>
                </div>
            )}
        </div>
    );
};

// ─── Main panel ────────────────────────────────────────────────────

/**
 * Hierarchical feedback display showing overall, job, and bullet-level analysis.
 *
 * Designed as a scrollable content panel within the InsightsResultsPage.
 * Renders the score ring, inferred profile, summary, strengths/improvements,
 * and per-job drill-down.
 */
const FeedbackPanel: React.FC<FeedbackPanelProps> = ({ result, onHighlight }) => {
    if (!result) {
        return (
            <div className="flex flex-col items-center justify-center h-64 text-gray-400 dark:text-gray-500 gap-2">
                <Target className="w-8 h-8 opacity-50" />
                <p className="text-sm">Run analysis to see feedback</p>
            </div>
        );
    }

    return (
        <div className="space-y-6">
            {/* Hero: Score + Profile + Summary */}
            <div className="flex items-start gap-6 flex-wrap sm:flex-nowrap">
                {/* Score Ring */}
                <div className="shrink-0">
                    <ScoreRing score={result.overallScore} />
                    <p className="text-[10px] text-center text-gray-400 mt-1.5 font-medium uppercase tracking-wider">
                        Overall
                    </p>
                </div>

                {/* Profile + Summary */}
                <div className="flex-1 min-w-0 space-y-3">
                    {/* Inferred profile chips */}
                    <div className="flex flex-wrap gap-1.5">
                        {[
                            result.inferredProfile.profession,
                            result.inferredProfile.level,
                            result.inferredProfile.industry,
                            result.inferredProfile.sector,
                        ].map((tag, i) => (
                            <span
                                key={i}
                                className="px-2.5 py-1 text-xs font-medium rounded-full bg-gray-100 text-gray-600 dark:bg-gray-700 dark:text-gray-300 border border-gray-200 dark:border-gray-600"
                            >
                                {tag}
                            </span>
                        ))}
                    </div>

                    {/* Summary */}
                    <p className="text-sm text-gray-600 dark:text-gray-300 leading-relaxed">
                        {result.overallSummary}
                    </p>

                    <p className="text-xs text-gray-400">
                        Based on {result.jobs.length} position{result.jobs.length !== 1 ? 's' : ''} analyzed
                    </p>
                </div>
            </div>

            {/* Divider */}
            <hr className="border-gray-100 dark:border-gray-800" />

            {/* Strengths & Improvements — side by side */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {/* Strengths */}
                <div className="rounded-xl border border-emerald-200/60 dark:border-emerald-800/40 bg-emerald-50/50 dark:bg-emerald-900/10 p-4">
                    <div className="flex items-center gap-2 mb-3">
                        <TrendingUp className="w-4 h-4 text-emerald-500" />
                        <h3 className="text-xs font-bold text-emerald-700 dark:text-emerald-400 uppercase tracking-wide">
                            Strengths
                        </h3>
                    </div>
                    <ul className="space-y-2">
                        {result.strengths.map((s, i) => (
                            <li key={i} className="flex items-start gap-2 text-sm text-emerald-800 dark:text-emerald-300 leading-relaxed">
                                <CheckCircle className="w-3.5 h-3.5 shrink-0 mt-0.5 text-emerald-500/70" />
                                <span>{s}</span>
                            </li>
                        ))}
                    </ul>
                </div>

                {/* Improvements */}
                <div className="rounded-xl border border-amber-200/60 dark:border-amber-800/40 bg-amber-50/50 dark:bg-amber-900/10 p-4">
                    <div className="flex items-center gap-2 mb-3">
                        <Award className="w-4 h-4 text-amber-500" />
                        <h3 className="text-xs font-bold text-amber-700 dark:text-amber-400 uppercase tracking-wide">
                            To Improve
                        </h3>
                    </div>
                    <ul className="space-y-2">
                        {result.improvements.map((s, i) => (
                            <li key={i} className="flex items-start gap-2 text-sm text-amber-800 dark:text-amber-300 leading-relaxed">
                                <ArrowRight className="w-3.5 h-3.5 shrink-0 mt-0.5 text-amber-500/70" />
                                <span>{s}</span>
                            </li>
                        ))}
                    </ul>
                </div>
            </div>

            {/* Divider */}
            <hr className="border-gray-100 dark:border-gray-800" />

            {/* Job-by-Job Breakdown */}
            <div>
                <h3 className="text-xs font-bold text-gray-500 dark:text-gray-400 uppercase tracking-wide mb-3">
                    Position Analysis
                </h3>
                <div className="space-y-3">
                    {result.jobs.map((job, idx) => (
                        <JobSection
                            key={idx}
                            job={job}
                            index={idx}
                            onBulletClick={(bulletIndex) => onHighlight?.(job.jobIndex, bulletIndex)}
                        />
                    ))}
                </div>
            </div>
        </div>
    );
};

export default FeedbackPanel;
