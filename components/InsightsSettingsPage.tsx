import { ArrowLeft, Clock, Loader2, Sparkles } from 'lucide-react';
import React, { useEffect, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { onNodeChange } from '../services/firestoreService';
import { DEFAULT_KNOBS } from '../services/rubricService';
import {
    canAnalyze,
    formatCooldown,
} from '../services/versionService';
import {
    ANALYSIS_COOLDOWN_MS,
    Persona,
    PromptKnobs,
    ResumeNode,
} from '../types';
import PersonaSelector from './PersonaSelector';
import PromptKnobsControl from './PromptKnobsControl';

/**
 * Page 1 of the Insights flow — configure analysis settings.
 *
 * Presents persona selection, prompt knobs, and a cooldown-aware
 * "Analyze" button. On submit, navigates to the processing page
 * via route state carrying the selected persona, knobs, and resume ID.
 */
const InsightsSettingsPage: React.FC = () => {
    const { id } = useParams<{ id: string }>();
    const navigate = useNavigate();
    const { currentUser } = useAuth();

    const [resumeNode, setResumeNode] = useState<ResumeNode | null>(null);
    const [persona, setPersona] = useState<Persona>('corporate');
    const [knobs, setKnobs] = useState<PromptKnobs>(DEFAULT_KNOBS);
    const [cooldownRemaining, setCooldownRemaining] = useState(0);
    const [checking, setChecking] = useState(false);
    const [error, setError] = useState<string | null>(null);

    const uid = currentUser?.uid;

    // ─── Realtime listener for resume data ──────────────────────────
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

    // ─── Cooldown countdown ─────────────────────────────────────────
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

    // ─── Actions ───────────────────────────────────────────────────

    const handleAnalyze = async () => {
        if (!id || !uid) return;
        setChecking(true);
        setError(null);

        try {
            const allowed = await canAnalyze(uid, id, persona);
            if (!allowed) {
                setError(`Please wait ${formatCooldown(cooldownRemaining)} before analyzing again`);
                return;
            }

            navigate(`/resumes/${id}/insights/processing`, {
                state: { persona, knobs, resumeId: id },
            });
        } catch (err: any) {
            setError(err.message || 'Something went wrong');
        } finally {
            setChecking(false);
        }
    };

    // ─── Loading state ─────────────────────────────────────────────

    if (!resumeNode) {
        return (
            <div className="flex items-center justify-center min-h-screen">
                <Loader2 className="w-8 h-8 animate-spin text-gray-400" />
            </div>
        );
    }

    const resumeName = resumeNode.data?.person?.name || 'Resume';

    return (
        <div className="min-h-full -m-4 md:-m-6">
            {/* ── Header bar ────────────────────────────────────── */}
            <div className="bg-white/80 dark:bg-gray-800/80 backdrop-blur-lg border-b border-gray-200/60 dark:border-gray-700/60">
                <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8">
                    <div className="flex items-center justify-between h-12">
                        <div className="flex items-center gap-3 min-w-0">
                            <button
                                onClick={() => navigate(`/resumes/${id}/insights`)}
                                className="p-1 text-gray-400 hover:text-gray-600 dark:hover:text-gray-300 rounded-md hover:bg-gray-100 dark:hover:bg-gray-700 transition-colors shrink-0"
                            >
                                <ArrowLeft className="w-4 h-4" />
                            </button>
                            <h1 className="text-sm font-semibold text-gray-900 dark:text-white truncate">
                                New Analysis
                            </h1>
                        </div>
                        <span className="text-xs text-gray-500 dark:text-gray-400 font-semibold uppercase tracking-widest shrink-0">
                            {resumeName}
                        </span>
                    </div>
                </div>
            </div>

            {/* ── Content ────────────────────────────────────────── */}
            <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-6">
                {/* Bento Grid — 2 columns */}
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    {/* Left Card — Persona */}
                    <div className="bg-white dark:bg-gray-800 rounded-2xl shadow-sm border border-gray-200/60 dark:border-gray-700/60 p-5">
                        <label className="text-[10px] font-bold text-gray-400 dark:text-gray-500 uppercase tracking-widest mb-3 block">
                            Review As
                        </label>
                        <PersonaSelector
                            selected={persona}
                            onChange={setPersona}
                            disabled={checking}
                        />
                    </div>

                    {/* Right Card — Knobs */}
                    <div className="bg-white dark:bg-gray-800 rounded-2xl shadow-sm border border-gray-200/60 dark:border-gray-700/60 p-5">
                        <PromptKnobsControl
                            knobs={knobs}
                            onChange={setKnobs}
                            disabled={checking}
                        />
                    </div>
                </div>

                {/* Error */}
                {error && (
                    <div className="mt-4 p-3 bg-red-50 dark:bg-red-900/20 border border-red-200/60 dark:border-red-800/40 rounded-xl">
                        <p className="text-xs text-red-600 dark:text-red-400">{error}</p>
                    </div>
                )}

                {/* Analyze Button — full width */}
                <button
                    onClick={handleAnalyze}
                    disabled={checking || cooldownRemaining > 0}
                    className="mt-4 w-full inline-flex items-center justify-center gap-2 bg-gray-900 dark:bg-white text-white dark:text-gray-900 px-6 py-3 rounded-xl hover:bg-gray-800 dark:hover:bg-gray-100 transition-colors disabled:opacity-40 disabled:cursor-not-allowed font-semibold text-sm shadow-sm"
                >
                    {checking ? (
                        <>
                            <Loader2 className="w-4 h-4 animate-spin" />
                            Checking…
                        </>
                    ) : cooldownRemaining > 0 ? (
                        <>
                            <Clock className="w-4 h-4" />
                            Wait {formatCooldown(cooldownRemaining)}
                        </>
                    ) : (
                        <>
                            <Sparkles className="w-4 h-4" />
                            Analyze Resume
                        </>
                    )}
                </button>
            </div>
        </div>
    );
};

export default InsightsSettingsPage;
