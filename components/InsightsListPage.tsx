import { ArrowLeft, Loader2, Plus, Sparkles } from 'lucide-react';
import React, { useEffect, useMemo, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { getFeedbackById, onNodeChange } from '../services/firestoreService';
import { restoreToVersion } from '../services/versionService';
import { ActivityItem, ResumeNode } from '../types';
import ActivityFeed from './ActivityFeed';

/**
 * Central hub for the Insights flow — lists past analyses.
 *
 * Route: `/resumes/:id/insights`
 *
 * Displays an activity feed of past analysis results and version history.
 * Uses frosted header bar matching the app-wide design language.
 * Clicking a past feedback item navigates to the details page.
 */
const InsightsListPage: React.FC = () => {
    const { id } = useParams<{ id: string }>();
    const navigate = useNavigate();
    const { currentUser } = useAuth();

    const [resumeNode, setResumeNode] = useState<ResumeNode | null>(null);

    const uid = currentUser?.uid;

    // ─── Realtime listener ──────────────────────────────────────────
    useEffect(() => {
        if (!id || !uid) {
            if (!id) navigate('/resumes');
            return;
        }
        return onNodeChange(uid, id, (node) => {
            if (!node) {
                navigate('/resumes');
                return;
            }
            setResumeNode(node);
        });
    }, [id, uid, navigate]);

    // ─── Derived state ─────────────────────────────────────────────

    const activityItems = useMemo<ActivityItem[]>(() => {
        return resumeNode?.nodeSummary?.recentActivity ?? [];
    }, [resumeNode?.nodeSummary?.recentActivity]);

    const analysisCount = activityItems.filter(i => i.type === 'feedback').length;

    // ─── Actions ───────────────────────────────────────────────────

    /** Navigate to the details page with a specific feedback loaded. */
    const handleSelectFeedback = async (feedbackId: string) => {
        if (!uid || !id) return;
        const fb = await getFeedbackById(uid, id, feedbackId);
        if (fb) {
            navigate(`/resumes/${id}/insights/details`, {
                state: {
                    feedbackId,
                    persona: fb.persona,
                    result: fb.result,
                },
            });
        }
    };

    /** Restores the resume to a previous version. */
    const handleRestoreVersion = async (version: number) => {
        if (!id || !uid) return;
        if (confirm(`Restore resume to version ${version}? This will revert all changes made after this version.`)) {
            await restoreToVersion(uid, id, version);
        }
    };

    // ─── Loading state ─────────────────────────────────────────────

    if (!resumeNode) {
        return (
            <div className="min-h-full -m-4 md:-m-6 flex items-center justify-center">
                <Loader2 className="w-6 h-6 animate-spin text-gray-400" />
            </div>
        );
    }

    const resumeName = resumeNode.data?.person?.name || 'Resume';
    const hasActivity = activityItems.length > 0;

    return (
        <div className="min-h-full -m-4 md:-m-6">
            {/* ── Header bar ────────────────────────────────────── */}
            <div className="bg-white/80 dark:bg-gray-800/80 backdrop-blur-lg border-b border-gray-200/60 dark:border-gray-700/60">
                <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8">
                    <div className="flex items-center justify-between h-12">
                        <div className="flex items-center gap-3 min-w-0">
                            <button
                                onClick={() => navigate(`/resumes/${id}`)}
                                className="p-1 text-gray-400 hover:text-gray-600 dark:hover:text-gray-300 rounded-md hover:bg-gray-100 dark:hover:bg-gray-700 transition-colors shrink-0"
                            >
                                <ArrowLeft className="w-4 h-4" />
                            </button>
                            <h1 className="text-sm font-semibold text-gray-900 dark:text-white truncate">
                                {resumeName}
                            </h1>
                            <span className="text-gray-300 dark:text-gray-600 shrink-0">·</span>
                            <span className="text-xs text-gray-400 dark:text-gray-500 shrink-0">
                                {analysisCount} {analysisCount === 1 ? 'analysis' : 'analyses'}
                            </span>
                        </div>

                        <button
                            onClick={() => navigate(`/resumes/${id}/insights/options`)}
                            className="inline-flex items-center gap-1.5 rounded-lg bg-gray-900 dark:bg-white px-3 py-1.5 text-xs font-semibold text-white dark:text-gray-900 hover:bg-gray-800 dark:hover:bg-gray-100 transition-colors shrink-0"
                        >
                            <Plus className="w-3.5 h-3.5" />
                            New Analysis
                        </button>
                    </div>
                </div>
            </div>

            {/* ── Content ────────────────────────────────────────── */}
            <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-6">
                {hasActivity ? (
                    <div className="bg-white dark:bg-gray-800 rounded-2xl shadow-sm border border-gray-200/60 dark:border-gray-700/60 p-5">
                        <h2 className="text-[10px] font-bold text-gray-400 dark:text-gray-500 uppercase tracking-widest mb-4">
                            History
                        </h2>
                        <ActivityFeed
                            items={activityItems}
                            onSelectFeedback={handleSelectFeedback}
                            onRestoreVersion={handleRestoreVersion}
                        />
                    </div>
                ) : (
                    <div className="bg-white dark:bg-gray-800 rounded-2xl shadow-sm border border-gray-200/60 dark:border-gray-700/60">
                        <div className="flex flex-col items-center text-center px-6 py-16">
                            <div className="w-12 h-12 rounded-full bg-gray-100 dark:bg-gray-700 flex items-center justify-center mb-4">
                                <Sparkles className="h-5 w-5 text-gray-400" />
                            </div>
                            <h3 className="text-sm font-semibold text-gray-900 dark:text-white mb-1">
                                No insights yet
                            </h3>
                            <p className="text-xs text-gray-400 dark:text-gray-500 max-w-xs mb-5 leading-relaxed">
                                Run your first AI analysis to get personalized feedback on this resume.
                            </p>
                            <button
                                onClick={() => navigate(`/resumes/${id}/insights/options`)}
                                className="inline-flex items-center gap-2 rounded-xl bg-gray-900 dark:bg-white px-5 py-2 text-sm font-semibold text-white dark:text-gray-900 shadow-sm hover:bg-gray-800 dark:hover:bg-gray-100 transition-colors"
                            >
                                <Sparkles className="h-4 w-4" />
                                Get Your First Analysis
                            </button>
                        </div>
                    </div>
                )}
            </div>
        </div>
    );
};

export default InsightsListPage;
