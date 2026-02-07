import {
    ArrowRight,
    ArrowUpRight,
    FileText,
    Sparkles,
    Upload,
} from 'lucide-react';
import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { onIndexChange } from '../services/firestoreService';
import { Persona, ResumeIndexEntry } from '../types';

/** Persona label map for readable display. */
const PERSONA_LABELS: Record<Persona, string> = {
    recruiter: 'Recruiter',
    hiring_manager: 'Hiring Manager',
    technical_reviewer: 'Technical',
    executive: 'Executive',
    career_coach: 'Career Coach',
};

/**
 * Minimal, utility-first home dashboard.
 * Uses a realtime listener so stats and recent resumes update live.
 * No decorative gradients — every pixel earns its place.
 */
const HomePage: React.FC = () => {
    const { currentUser } = useAuth();
    const [resumes, setResumes] = useState<ResumeIndexEntry[]>([]);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        if (!currentUser?.uid) return;
        const unsub = onIndexChange(currentUser.uid, (entries) => {
            setResumes(entries);
            setLoading(false);
        });
        return unsub;
    }, [currentUser]);

    const getGreeting = () => {
        const hour = new Date().getHours();
        if (hour < 12) return 'Good morning';
        if (hour < 18) return 'Good afternoon';
        return 'Good evening';
    };

    const getFirstName = () => {
        if (currentUser?.displayName) {
            return currentUser.displayName.split(' ')[0];
        }
        return 'there';
    };

    const totalAnalyses = resumes.reduce((acc, r) => acc + (r.analysisCount || 0), 0);

    /** Get the highest score across all personas for a resume. */
    const getBestScore = (entry: ResumeIndexEntry): { score: number; persona: string } | null => {
        if (!entry.latestScores) return null;
        let best: { score: number; persona: string } | null = null;
        for (const [p, s] of Object.entries(entry.latestScores)) {
            if (s !== undefined && (!best || s > best.score)) {
                best = { score: s, persona: PERSONA_LABELS[p as Persona] || p };
            }
        }
        return best;
    };

    /** Format relative time. */
    const timeAgo = (ms: number) => {
        const diff = Date.now() - ms;
        const minutes = Math.floor(diff / 60000);
        if (minutes < 1) return 'just now';
        if (minutes < 60) return `${minutes}m ago`;
        const hours = Math.floor(minutes / 60);
        if (hours < 24) return `${hours}h ago`;
        const days = Math.floor(hours / 24);
        if (days < 7) return `${days}d ago`;
        return new Date(ms).toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
    };

    /** Score color based on value. */
    const scoreColor = (score: number) => {
        if (score >= 80) return 'text-emerald-600 dark:text-emerald-400 bg-emerald-50 dark:bg-emerald-900/30';
        if (score >= 60) return 'text-amber-600 dark:text-amber-400 bg-amber-50 dark:bg-amber-900/30';
        return 'text-red-500 dark:text-red-400 bg-red-50 dark:bg-red-900/30';
    };

    return (
        <div className="min-h-full -m-4 md:-m-6">
            {/* ── Minimal header ──────────────────────────────────── */}
            <div className="bg-white/80 dark:bg-gray-800/80 backdrop-blur-lg border-b border-gray-200/60 dark:border-gray-700/60">
                <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8">
                    <div className="flex items-center justify-between h-12">
                        <h1 className="text-sm font-semibold text-gray-900 dark:text-white">
                            {getGreeting()}, {getFirstName()}
                        </h1>
                        <Link
                            to="/resumes/uploader"
                            className="inline-flex items-center gap-1.5 text-xs font-semibold text-gray-900 dark:text-white hover:text-gray-600 dark:hover:text-gray-300 transition-colors"
                        >
                            <Upload className="w-3.5 h-3.5" />
                            New Resume
                        </Link>
                    </div>
                </div>
            </div>

            <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-6 space-y-6">

                {/* ── Metrics strip ───────────────────────────────── */}
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                    <MetricTile
                        label="Resumes"
                        value={loading ? '–' : String(resumes.length)}
                        icon={<FileText className="w-4 h-4" />}
                        accent="primary"
                    />
                    <MetricTile
                        label="Analyses"
                        value={loading ? '–' : String(totalAnalyses)}
                        icon={<Sparkles className="w-4 h-4" />}
                        accent="secondary"
                    />
                    <MetricTile
                        label="Best Score"
                        value={
                            loading
                                ? '–'
                                : resumes.length > 0
                                    ? (() => {
                                        const scores = resumes
                                            .map(getBestScore)
                                            .filter(Boolean)
                                            .map((s) => s!.score);
                                        return scores.length > 0 ? String(Math.max(...scores)) : '–';
                                    })()
                                    : '–'
                        }
                        icon={<ArrowUpRight className="w-4 h-4" />}
                        accent="emerald"
                    />
                    <Link
                        to="/resumes/uploader"
                        className="group flex flex-col justify-center items-center gap-1 rounded-2xl border-2 border-dashed border-gray-200 dark:border-gray-700 hover:border-gray-400 dark:hover:border-gray-500 bg-white/50 dark:bg-gray-800/50 p-4 transition-colors"
                    >
                        <span className="text-xs font-medium text-gray-400 group-hover:text-gray-900 dark:group-hover:text-white transition-colors">
                            + Add Resume
                        </span>
                    </Link>
                </div>

                {/* ── Resume list ─────────────────────────────────── */}
                {resumes.length > 0 && (
                    <div>
                        <div className="flex items-center justify-between mb-3">
                            <h2 className="text-xs font-bold text-gray-500 dark:text-gray-400 uppercase tracking-wide">
                                Your Resumes
                            </h2>
                            <Link
                                to="/resumes"
                                className="text-xs font-medium text-gray-400 dark:text-gray-500 hover:text-gray-900 dark:hover:text-white transition-colors flex items-center gap-1"
                            >
                                View all
                                <ArrowRight className="w-3 h-3" />
                            </Link>
                        </div>

                        <div className="bg-white dark:bg-gray-800 rounded-2xl border border-gray-200/60 dark:border-gray-700/60 shadow-sm divide-y divide-gray-100 dark:divide-gray-700/60 overflow-hidden">
                            {resumes.slice(0, 5).map((resume) => {
                                const best = getBestScore(resume);
                                return (
                                    <Link
                                        key={resume.id}
                                        to={`/resumes/${resume.id}`}
                                        className="flex items-center gap-4 px-5 py-4 hover:bg-gray-50/80 dark:hover:bg-gray-700/30 transition-colors group"
                                    >
                                        {/* Icon */}
                                        <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-gray-100 dark:bg-gray-700/50">
                                            <FileText className="h-4 w-4 text-gray-400 dark:text-gray-500" />
                                        </div>

                                        {/* Name + meta */}
                                        <div className="min-w-0 flex-1">
                                            <p className="text-sm font-medium text-gray-900 dark:text-white truncate group-hover:text-gray-600 dark:group-hover:text-gray-300 transition-colors">
                                                {resume.name || 'Untitled Resume'}
                                            </p>
                                            <div className="flex items-center gap-2 mt-0.5">
                                                {resume.roleName && (
                                                    <span className="text-xs text-gray-400 dark:text-gray-500 truncate">
                                                        {resume.roleName}
                                                    </span>
                                                )}
                                                {resume.roleName && resume.updatedAt && (
                                                    <span className="text-gray-300 dark:text-gray-600">·</span>
                                                )}
                                                {resume.updatedAt && (
                                                    <span className="text-xs text-gray-400 dark:text-gray-500 shrink-0">
                                                        {timeAgo(resume.updatedAt)}
                                                    </span>
                                                )}
                                            </div>
                                        </div>

                                        {/* Score badge */}
                                        {best && (
                                            <div className="hidden sm:flex items-center gap-2 shrink-0">
                                                <span className="text-[10px] text-gray-400 dark:text-gray-500 uppercase tracking-wide">
                                                    {best.persona}
                                                </span>
                                                <span className={`text-xs font-bold tabular-nums px-2 py-0.5 rounded-md ${scoreColor(best.score)}`}>
                                                    {best.score}
                                                </span>
                                            </div>
                                        )}

                                        {/* Analysis count */}
                                        {resume.analysisCount > 0 && (
                                            <div className="hidden sm:flex items-center gap-1 shrink-0 text-xs text-gray-400 dark:text-gray-500">
                                                <Sparkles className="w-3 h-3" />
                                                {resume.analysisCount}
                                            </div>
                                        )}

                                        <ArrowRight className="w-4 h-4 text-gray-300 dark:text-gray-600 shrink-0 group-hover:text-gray-500 group-hover:translate-x-0.5 transition-all" />
                                    </Link>
                                );
                            })}
                        </div>
                    </div>
                )}

                {/* ── Empty state ─────────────────────────────────── */}
                {!loading && resumes.length === 0 && (
                    <div className="bg-white dark:bg-gray-800 rounded-2xl border border-gray-200/60 dark:border-gray-700/60 shadow-sm">
                        <div className="flex flex-col items-center text-center px-6 py-16">
                            <div className="w-12 h-12 rounded-full bg-gray-100 dark:bg-gray-700 flex items-center justify-center mb-4">
                                <FileText className="h-5 w-5 text-gray-400" />
                            </div>
                            <h3 className="text-sm font-semibold text-gray-900 dark:text-white mb-1">
                                No resumes yet
                            </h3>
                            <p className="text-xs text-gray-400 dark:text-gray-500 max-w-xs mb-5 leading-relaxed">
                                Upload your first resume to get AI-powered feedback and start improving your applications.
                            </p>
                            <Link
                                to="/resumes/uploader"
                                className="inline-flex items-center gap-2 rounded-xl bg-gray-900 dark:bg-white px-5 py-2 text-sm font-semibold text-white dark:text-gray-900 shadow-sm hover:bg-gray-800 dark:hover:bg-gray-100 transition-colors"
                            >
                                <Upload className="h-4 w-4" />
                                Upload Resume
                            </Link>
                        </div>
                    </div>
                )}
            </div>
        </div>
    );
};

// ─── Sub-components ──────────────────────────────────────────────

interface MetricTileProps {
    label: string;
    value: string;
    icon: React.ReactNode;
    accent: 'primary' | 'secondary' | 'emerald';
}

const accentMap = {
    primary: {
        icon: 'text-gray-700 dark:text-gray-300',
        bg: 'bg-gray-100 dark:bg-gray-700/50',
    },
    secondary: {
        icon: 'text-gray-500 dark:text-gray-400',
        bg: 'bg-gray-50 dark:bg-gray-700/30',
    },
    emerald: {
        icon: 'text-emerald-500 dark:text-emerald-400',
        bg: 'bg-emerald-50 dark:bg-emerald-900/30',
    },
};

/** Compact metric tile for the dashboard strip. */
const MetricTile: React.FC<MetricTileProps> = ({ label, value, icon, accent }) => {
    const colors = accentMap[accent];
    return (
        <div className="flex flex-col gap-2 rounded-2xl bg-white dark:bg-gray-800 border border-gray-200/60 dark:border-gray-700/60 shadow-sm p-4">
            <div className={`flex h-8 w-8 items-center justify-center rounded-lg ${colors.bg}`}>
                <span className={colors.icon}>{icon}</span>
            </div>
            <div>
                <p className="text-xl font-bold text-gray-900 dark:text-white tabular-nums">{value}</p>
                <p className="text-[11px] text-gray-400 dark:text-gray-500 font-medium uppercase tracking-wide mt-0.5">{label}</p>
            </div>
        </div>
    );
};

export default HomePage;
