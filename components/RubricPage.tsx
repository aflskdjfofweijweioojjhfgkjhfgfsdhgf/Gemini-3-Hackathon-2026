import { ArrowLeft, ChevronDown, ChevronUp, Clock, Loader2, RefreshCw } from 'lucide-react';
import React, { useEffect, useMemo, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { PERSONA_MAP } from '../ai_personas';
import { useAuth } from '../context/AuthContext';
import { getFeedbackById, onNodeChange } from '../services/firestoreService';
import { analyzeResume, DEFAULT_KNOBS } from '../services/rubricService';
import {
    canAnalyze,
    formatCooldown,
    restoreToVersion,
    saveFeedback
} from '../services/versionService';
import {
    ActivityItem,
    ANALYSIS_COOLDOWN_MS,
    Persona,
    PromptKnobs,
    ResumeNode,
    RubricResult,
} from '../types';
import ActivityFeed from './ActivityFeed';
import FeedbackPanel from './FeedbackPanel';
import PersonaSelector from './PersonaSelector';
import PromptKnobsControl from './PromptKnobsControl';

/**
 * RubricPage - Resume analysis engine with multi-perspective feedback.
 * Uses realtime Firestore listeners so the activity feed, feedback, and
 * resume data update automatically without manual polling.
 */
const RubricPage: React.FC = () => {
    const { id } = useParams<{ id: string }>();
    const navigate = useNavigate();
    const { currentUser } = useAuth();

    const [resumeNode, setResumeNode] = useState<ResumeNode | null>(null);
    const [persona, setPersona] = useState<Persona>('corporate');
    const [knobs, setKnobs] = useState<PromptKnobs>(DEFAULT_KNOBS);
    const [result, setResult] = useState<RubricResult | null>(null);
    const [isAnalyzing, setIsAnalyzing] = useState(false);
    const [error, setError] = useState<string | null>(null);
    const [controlsExpanded, setControlsExpanded] = useState(true);

    const [selectedFeedbackId, setSelectedFeedbackId] = useState<string | null>(null);
    const [cooldownRemaining, setCooldownRemaining] = useState(0);
    // Track whether the initial feedback has been loaded (to auto-select most recent)
    const [initialLoadDone, setInitialLoadDone] = useState(false);

    const uid = currentUser?.uid;

    // ─── Realtime listener ──────────────────────────────────────────

    // Single listener: subscribe to the resume node document.
    // nodeSummary provides activity timeline + latest scores — no subcollection listeners needed.
    useEffect(() => {
        if (!id || !uid) {
            if (!id) navigate('/resumes');
            return;
        }
        const unsub = onNodeChange(uid, id, (node) => {
            if (!node) {
                navigate('/resumes');
                return;
            }
            setResumeNode(node);

            // Auto-select the most recent feedback for the current persona on first load
            if (!initialLoadDone && node.nodeSummary?.latestFeedback) {
                const latestForPersona = node.nodeSummary.latestFeedback[persona];
                if (latestForPersona) {
                    setInitialLoadDone(true);
                    setSelectedFeedbackId(latestForPersona.id);
                    // Fetch full feedback on demand
                    getFeedbackById(uid, id, latestForPersona.id).then(fb => {
                        if (fb) setResult(fb.result);
                    });
                }
            }
        });
        return unsub;
    }, [id, uid, navigate]); // eslint-disable-line react-hooks/exhaustive-deps

    // ─── Derived state ─────────────────────────────────────────────

    /**
     * Activity timeline from nodeSummary.recentActivity.
     * No subcollection reads — purely from denormalized data on the node doc.
     */
    const activityItems = useMemo<ActivityItem[]>(() => {
        return resumeNode?.nodeSummary?.recentActivity ?? [];
    }, [resumeNode?.nodeSummary?.recentActivity]);

    // ─── Cooldown (local countdown) ────────────────────────────────

    // Derive cooldown from nodeSummary, then count down locally
    useEffect(() => {
        const latestForPersona = resumeNode?.nodeSummary?.latestFeedback?.[persona];
        if (!latestForPersona) {
            setCooldownRemaining(0);
            return;
        }

        const elapsed = Date.now() - latestForPersona.createdAt;
        const remaining = ANALYSIS_COOLDOWN_MS - elapsed;
        const initial = remaining > 0 ? remaining : 0;

        setCooldownRemaining(initial);

        if (initial <= 0) return;

        const interval = setInterval(() => {
            setCooldownRemaining(prev => (prev > 0 ? prev - 1000 : 0));
        }, 1000);

        return () => clearInterval(interval);
    }, [resumeNode?.nodeSummary?.latestFeedback, persona]);

    // Auto-collapse controls when results come in
    useEffect(() => {
        if (result) {
            setControlsExpanded(false);
        }
    }, [result]);

    // ─── Actions ───────────────────────────────────────────────────

    const runAnalysis = async () => {
        if (!resumeNode || !id || !uid) return;

        // Check rate limit using existing one-shot helper
        const allowed = await canAnalyze(uid, id, persona);
        if (!allowed) {
            setError(`Please wait ${formatCooldown(cooldownRemaining)} before analyzing again`);
            return;
        }

        setIsAnalyzing(true);
        setError(null);

        try {
            const analysisResult = await analyzeResume(resumeNode.data, persona, knobs);

            if (analysisResult.ok === false) {
                setError(analysisResult.error.message);
                return;
            }

            // Save feedback — saveFeedback also updates nodeSummary + resumeIndex
            // The onNodeChange listener will pick up the nodeSummary changes
            const saved = await saveFeedback(uid, id, persona, knobs, analysisResult.value);
            if (saved) {
                setSelectedFeedbackId(saved.id);
            }

            setResult(analysisResult.value);
        } catch (err: any) {
            // Catch unexpected errors (e.g. from saveFeedback, which isn't migrated yet)
            console.error('Analysis failed:', err);
            setError(err.message || 'Failed to analyze resume');
        } finally {
            setIsAnalyzing(false);
        }
    };

    /**
     * Selects a feedback entry from the activity feed.
     * Does a single getDoc for the full feedback — no bulk cache needed.
     */
    const handleSelectFeedback = async (feedbackId: string) => {
        if (!uid || !id) return;
        const fb = await getFeedbackById(uid, id, feedbackId);
        if (fb) {
            setResult(fb.result);
            setSelectedFeedbackId(feedbackId);
            setPersona(fb.persona);
        }
    };

    const handleRestoreVersion = async (version: number) => {
        if (!id || !uid) return;
        if (confirm(`Restore resume to version ${version}? This will revert all changes made after this version.`)) {
            await restoreToVersion(uid, id, version);
            // The onNodeChange listener will auto-refresh resumeNode + nodeSummary
        }
    };

    const handleHighlight = (jobIndex: number, bulletIndex: number) => {
        console.log(`Highlight job ${jobIndex}, bullet ${bulletIndex} `);
    };

    if (!resumeNode) {
        return (
            <div className="flex items-center justify-center min-h-screen">
                <Loader2 className="w-8 h-8 animate-spin text-gray-400" />
            </div>
        );
    }

    return (
        <div className="min-h-screen bg-gray-50 dark:bg-gray-900">
            {/* Header */}
            <div className="sticky top-0 z-10 bg-white dark:bg-gray-800 border-b border-gray-200 dark:border-gray-700">
                <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-4">
                    <div className="flex items-center justify-between">
                        <button
                            onClick={() => navigate('/resumes')}
                            className="inline-flex items-center gap-2 text-gray-500 dark:text-gray-400 hover:text-gray-900 dark:hover:text-white transition-colors font-medium text-sm"
                        >
                            <ArrowLeft className="w-4 h-4" /> Back to Dashboard
                        </button>
                        <span className="text-sm text-gray-400 dark:text-gray-500 uppercase tracking-widest font-semibold">
                            Resume Rubric
                        </span>
                    </div>
                </div>
            </div>

            {/* Main Content */}
            <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6">
                {/* Error Banner */}
                {error && (
                    <div className="mb-6 p-4 bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-800 rounded-lg">
                        <p className="text-sm text-red-700 dark:text-red-400">{error}</p>
                        <button onClick={() => setError(null)} className="mt-1 text-xs text-red-600 underline">
                            Dismiss
                        </button>
                    </div>
                )}

                {/* 2-Column Grid */}
                <div className="lg:grid lg:grid-cols-[1fr_320px] lg:gap-6">
                    {/* Main Column */}
                    <div className="space-y-6">
                        {/* Collapsible Controls */}
                        <div className="bg-white dark:bg-gray-800 rounded-lg shadow-sm border border-gray-200 dark:border-gray-700 overflow-hidden">
                            <button
                                onClick={() => setControlsExpanded(!controlsExpanded)}
                                className="w-full flex items-center justify-between p-4 hover:bg-gray-50 dark:hover:bg-gray-700/50 transition-colors"
                            >
                                <div className="flex items-center gap-3">
                                    <span className="text-sm font-medium text-gray-900 dark:text-white">
                                        Analysis Settings
                                    </span>
                                    {result && (
                                        <span className="text-xs text-gray-500 dark:text-gray-400">
                                            ({PERSONA_MAP[result.persona]?.name ?? result.persona})
                                        </span>
                                    )}
                                </div>
                                {controlsExpanded ? (
                                    <ChevronUp className="w-5 h-5 text-gray-400" />
                                ) : (
                                    <ChevronDown className="w-5 h-5 text-gray-400" />
                                )}
                            </button>

                            {controlsExpanded && (
                                <div className="p-6 pt-2 space-y-4 border-t border-gray-200 dark:border-gray-700">
                                    {/* Persona Selection */}
                                    <div>
                                        <label className="text-xs font-medium text-gray-500 dark:text-gray-400 uppercase tracking-wide mb-2 block">
                                            Review As
                                        </label>
                                        <PersonaSelector
                                            selected={persona}
                                            onChange={setPersona}
                                            disabled={isAnalyzing}
                                        />
                                    </div>

                                    {/* Prompt Knobs */}
                                    <PromptKnobsControl
                                        knobs={knobs}
                                        onChange={setKnobs}
                                        disabled={isAnalyzing}
                                    />

                                    {/* Analyze Button with Cooldown */}
                                    <button
                                        onClick={runAnalysis}
                                        disabled={isAnalyzing || cooldownRemaining > 0}
                                        className="w-full inline-flex items-center justify-center gap-2 bg-indigo-600 text-white px-6 py-3 rounded-lg hover:bg-indigo-500 transition-all disabled:opacity-50 disabled:cursor-not-allowed font-medium"
                                    >
                                        {isAnalyzing ? (
                                            <>
                                                <Loader2 className="w-5 h-5 animate-spin" />
                                                Analyzing...
                                            </>
                                        ) : cooldownRemaining > 0 ? (
                                            <>
                                                <Clock className="w-5 h-5" />
                                                Wait {formatCooldown(cooldownRemaining)}
                                            </>
                                        ) : result ? (
                                            <>
                                                <RefreshCw className="w-5 h-5" />
                                                Re-Analyze
                                            </>
                                        ) : (
                                            'Analyze Resume'
                                        )}
                                    </button>
                                </div>
                            )}
                        </div>

                        {/* Results Panel */}
                        <div className="bg-white dark:bg-gray-800 rounded-lg shadow-sm border border-gray-200 dark:border-gray-700 p-6">
                            <FeedbackPanel result={result} onHighlight={handleHighlight} />
                        </div>
                    </div>

                    {/* Right Column - Activity Feed */}
                    <div className="hidden lg:block">
                        <div className="sticky top-24">
                            <div className="bg-white dark:bg-gray-800 rounded-lg shadow-sm border border-gray-200 dark:border-gray-700 p-4">
                                <h3 className="text-sm font-medium text-gray-900 dark:text-white mb-4">
                                    Activity
                                </h3>
                                <ActivityFeed
                                    items={activityItems}
                                    selectedId={selectedFeedbackId}
                                    onSelectFeedback={handleSelectFeedback}
                                    onRestoreVersion={handleRestoreVersion}
                                />
                            </div>
                        </div>
                    </div>
                </div>
            </div>
        </div>
    );
};

export default RubricPage;
