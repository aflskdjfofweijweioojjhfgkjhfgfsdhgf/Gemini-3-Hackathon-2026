import { AlertTriangle, ArrowLeft, CheckCircle2, Sparkles } from 'lucide-react';
import React, { useEffect, useRef, useState } from 'react';
import { useLocation, useNavigate, useParams } from 'react-router-dom';
import { PERSONA_MAP } from '../ai_personas';
import { useAuth } from '../context/AuthContext';
import { onNodeChange } from '../services/firestoreService';
import { analyzeResume } from '../services/rubricService';
import { saveFeedback } from '../services/versionService';
import {
    Persona,
    PromptKnobs,
    ResumeNode,
} from '../types';
import ActivityFeed, { ActivityStep } from './ActivityFeed';

/** Shape of the route state passed from InsightsSettingsPage. */
interface InsightsProcessingState {
    persona: Persona;
    knobs: PromptKnobs;
    resumeId: string;
}

/**
 * Page 2 of the Insights flow — real-time analysis progress.
 *
 * Mirrors the upload ProcessingPage pattern: shows step-by-step progress
 * while Gemini analyzes the resume. On completion, auto-navigates to
 * the results page with the feedback data.
 */
const InsightsProcessingPage: React.FC = () => {
    const { id } = useParams<{ id: string }>();
    const location = useLocation();
    const navigate = useNavigate();
    const { currentUser } = useAuth();
    const hasStarted = useRef(false);

    const state = location.state as InsightsProcessingState | undefined;

    const [steps, setSteps] = useState<ActivityStep[]>([]);
    const [error, setError] = useState<string | null>(null);
    const [resumeNode, setResumeNode] = useState<ResumeNode | null>(null);

    const uid = currentUser?.uid;

    // ─── Load resume data ───────────────────────────────────────────
    useEffect(() => {
        if (!id || !uid) return;
        return onNodeChange(uid, id, (node) => {
            if (node) setResumeNode(node);
        });
    }, [id, uid]);

    // ─── Run analysis when resume is loaded ─────────────────────────
    useEffect(() => {
        if (!state) {
            navigate(`/resumes/${id}/insights/options`, { replace: true });
            return;
        }
        if (!resumeNode || hasStarted.current) return;
        hasStarted.current = true;
        runAnalysis(state);
    }, [state, resumeNode]); // eslint-disable-line react-hooks/exhaustive-deps

    /** Marks the last activity step as errored with the given detail message. */
    const markLastStepError = (prev: ActivityStep[], detail: string): ActivityStep[] => {
        const updated = [...prev];
        const last = updated[updated.length - 1];
        if (last) {
            last.status = 'error';
            last.detail = detail;
        }
        return updated;
    };

    const runAnalysis = async (input: InsightsProcessingState) => {
        const personaName = PERSONA_MAP[input.persona].name;

        // Step 1: Settings confirmed
        setSteps([
            {
                id: '1',
                label: 'Settings confirmed',
                status: 'complete',
                timestamp: new Date().toLocaleTimeString(),
                detail: `${personaName} • ${input.knobs.severity} severity`,
            },
            { id: '2', label: `Sending to ${personaName}`, status: 'active' },
        ]);

        try {
            await delay(800);

            setSteps(prev => [
                ...prev.slice(0, 1),
                {
                    id: '2',
                    label: `Analyzing with ${personaName}`,
                    status: 'active',
                    timestamp: new Date().toLocaleTimeString(),
                },
            ]);

            // Actual Gemini analysis — returns Result<RubricResult>
            const analysisResult = await analyzeResume(resumeNode!.data, input.persona, input.knobs);

            if (analysisResult.ok === false) {
                const msg = analysisResult.error.message;
                console.error('[InsightsProcessing] Analysis failed:', analysisResult.error);
                setError(msg);
                setSteps(prev => markLastStepError(prev, msg));
                return;
            }
            const result = analysisResult.value;

            setSteps(prev => [
                ...prev.slice(0, 1),
                {
                    id: '2',
                    label: 'Analysis complete',
                    status: 'complete',
                    timestamp: new Date().toLocaleTimeString(),
                    detail: `Score: ${result.overallScore}/100`,
                },
                { id: '3', label: 'Saving results', status: 'active' },
            ]);

            // Save feedback to Firestore
            const saved = await saveFeedback(uid!, id!, input.persona, input.knobs, result);

            setSteps(prev => [
                ...prev.slice(0, 2),
                {
                    id: '3',
                    label: 'Results saved',
                    status: 'complete',
                    timestamp: new Date().toLocaleTimeString(),
                },
                {
                    id: '4',
                    label: 'Opening results',
                    status: 'complete',
                    timestamp: new Date().toLocaleTimeString(),
                },
            ]);

            // Brief pause so the user sees the success state
            await delay(1000);

            navigate(`/resumes/${id}/insights/details`, {
                replace: true,
                state: {
                    feedbackId: saved?.id ?? null,
                    persona: input.persona,
                    result,
                },
            });
        } catch (err: any) {
            // Catch any remaining unexpected errors (e.g. from saveFeedback)
            console.error('[InsightsProcessing] Unexpected error:', err);
            setError(err.message || 'An unexpected error occurred');
            setSteps(prev => markLastStepError(prev, err.message));
        }
    };

    const delay = (ms: number) => new Promise(r => setTimeout(r, ms));

    const resumeName = resumeNode?.data?.person?.name || 'Resume';

    return (
        <div className="min-h-full flex flex-col items-center justify-center px-4 py-12">
            {/* Header */}
            <div className="w-full max-w-md mb-10 text-center">
                <div className="inline-flex items-center justify-center w-16 h-16 rounded-2xl bg-gray-900 dark:bg-white text-white dark:text-gray-900 mb-6 shadow-lg shadow-gray-200 dark:shadow-gray-900/40">
                    {error ? (
                        <AlertTriangle className="w-8 h-8" />
                    ) : steps.every(s => s.status === 'complete') ? (
                        <CheckCircle2 className="w-8 h-8" />
                    ) : (
                        <Sparkles className="w-8 h-8 animate-pulse" />
                    )}
                </div>
                <h1 className="text-2xl font-bold text-gray-900 dark:text-white mb-2">
                    {error
                        ? 'Analysis failed'
                        : steps.every(s => s.status === 'complete')
                            ? `Results ready for ${resumeName}`
                            : `Analyzing ${resumeName}`
                    }
                </h1>
                <p className="text-sm text-gray-500 dark:text-gray-400">
                    {error
                        ? 'Something went wrong during analysis. Please try again.'
                        : 'Sit tight — our AI reviewer is scoring your resume.'
                    }
                </p>
            </div>

            {/* Progress Feed */}
            <div className="w-full max-w-md bg-white dark:bg-gray-800 rounded-2xl border border-gray-200 dark:border-gray-700 shadow-sm p-6">
                <div className="flex items-center gap-2 mb-5">
                    <Sparkles className="w-4 h-4 text-gray-400" />
                    <span className="text-xs font-semibold text-gray-500 dark:text-gray-400 uppercase tracking-wider">
                        Progress
                    </span>
                </div>
                <ActivityFeed steps={steps} />
            </div>

            {/* Error actions */}
            {error && (
                <div className="mt-6 flex items-center gap-3">
                    <button
                        onClick={() => navigate(`/resumes/${id}/insights/options`, { replace: true })}
                        className="inline-flex items-center gap-2 px-4 py-2.5 text-sm font-medium text-gray-700 dark:text-gray-300 bg-white dark:bg-gray-800 border border-gray-300 dark:border-gray-600 rounded-xl hover:bg-gray-50 dark:hover:bg-gray-700 transition-colors"
                    >
                        <ArrowLeft className="w-4 h-4" />
                        Back to Options
                    </button>
                </div>
            )}
        </div>
    );
};

export default InsightsProcessingPage;
