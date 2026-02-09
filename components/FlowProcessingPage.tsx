import {
    AlertTriangle,
    ArrowLeft,
    Briefcase,
    CheckCircle2,
    Sparkles
} from 'lucide-react';
import React, { useEffect, useRef, useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { v4 as uuidv4 } from 'uuid';
import { useAuth } from '../context/AuthContext';
import { createFlow, updateFlowJobPosting } from '../services/firestoreService';
import {
    extractJobPosting,
    parseRawJobPostingText,
    parseStructuredJobPosting,
    type StructuredJobPostingResponse,
} from '../services/jobPostingService';
import type { FlowDoc } from '../types';
import ActivityFeed, { ActivityStep } from './ActivityFeed';

/**
 * Route state passed from FlowBuilderPage.
 *
 * Contains the resume IDs to include in the flow and
 * either a URL to extract or raw pasted text.
 */
interface FlowProcessingState {
    /** Resume node IDs selected for this flow. */
    resumeIds: string[];
    /** Input mode — determines which pipeline branch to run. */
    mode: 'url' | 'paste';
    /** Job posting URL (present when mode === 'url'). */
    jobUrl?: string;
    /** Raw pasted text (present when mode === 'paste'). */
    pasteText?: string;
}

/**
 * Flow processing page — mirrors ProcessingPage.tsx for the job posting pipeline.
 *
 * Runs the two-step AI pipeline:
 * 1. Extract raw text from URL (or use pasted text directly)
 * 2. Parse raw text into structured job posting blocks
 *
 * Then creates a FlowDoc in Firestore with the structured data attached
 * and navigates to the existing FlowPage for graph visualization.
 *
 * Route: `/flows/processing` (state: FlowProcessingState)
 */
const FlowProcessingPage: React.FC = () => {
    const location = useLocation();
    const navigate = useNavigate();
    const { currentUser } = useAuth();
    const hasStarted = useRef(false);

    const state = location.state as FlowProcessingState | undefined;

    const [steps, setSteps] = useState<ActivityStep[]>([]);
    const [error, setError] = useState<string | null>(null);
    const [jobTitle, setJobTitle] = useState<string>('');

    useEffect(() => {
        if (!state) {
            navigate('/flows/new', { replace: true });
            return;
        }
        if (hasStarted.current) return;
        hasStarted.current = true;

        processJobPosting(state);
    }, [state]); // eslint-disable-line react-hooks/exhaustive-deps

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

    const delay = (ms: number) => new Promise(r => setTimeout(r, ms));

    const processJobPosting = async (input: FlowProcessingState) => {
        const uid = currentUser?.uid;
        if (!uid) return;

        const flowId = uuidv4();
        let rawText: string;
        let lineCount: number;
        let extractedTitle: string | undefined;
        let extractedCompany: string | undefined;
        const jobUrl = input.jobUrl;

        if (input.mode === 'url' && input.jobUrl) {
            // ── URL mode: Step 0 → extract raw text from URL ─────────────
            setSteps([
                {
                    id: '1',
                    label: 'Job posting URL received',
                    status: 'complete',
                    timestamp: new Date().toLocaleTimeString(),
                    detail: input.jobUrl,
                },
                { id: '2', label: 'Fetching and extracting job posting', status: 'active' },
            ]);

            const extractionResult = await extractJobPosting(input.jobUrl);

            if (!extractionResult.ok) {
                const msg = (extractionResult as { ok: false; error: Error }).error.message;
                console.error('Job posting extraction failed:', msg);
                setError(msg);
                setSteps(prev => markLastStepError(prev, msg));
                return;
            }

            const extraction = extractionResult.value;
            rawText = extraction.rawText;
            lineCount = extraction.lineCount;
            extractedTitle = extraction.jobTitle;
            extractedCompany = extraction.company;

            setJobTitle(extractedTitle || 'Job Posting');

            setSteps(prev => [
                ...prev.slice(0, 1),
                {
                    id: '2',
                    label: 'Extraction complete',
                    status: 'complete',
                    timestamp: new Date().toLocaleTimeString(),
                    detail: `${lineCount} lines — "${extractedTitle}" at ${extractedCompany}`,
                },
                { id: '3', label: 'Parsing structured data', status: 'active' },
            ]);
        } else {
            // ── Paste mode: skip extraction ──────────────────────────────
            rawText = input.pasteText ?? '';
            lineCount = rawText.split('\n').length;

            setSteps([
                {
                    id: '1',
                    label: 'Job posting text received',
                    status: 'complete',
                    timestamp: new Date().toLocaleTimeString(),
                    detail: `${rawText.length.toLocaleString()} characters pasted`,
                },
                { id: '3', label: 'Parsing structured data', status: 'active' },
            ]);
        }

        // ── Step 1: Parse raw text into structured blocks ────────────
        let structured: StructuredJobPostingResponse;

        if (input.mode === 'url' && jobUrl) {
            const parseResult = await parseStructuredJobPosting(rawText, jobUrl, lineCount);
            if (!parseResult.ok) {
                const msg = (parseResult as { ok: false; error: Error }).error.message;
                console.error('Structured job parsing failed:', msg);
                setError(msg);
                setSteps(prev => markLastStepError(prev, msg));
                return;
            }
            structured = parseResult.value;
        } else {
            const parseResult = await parseRawJobPostingText(rawText);
            if (!parseResult.ok) {
                const msg = (parseResult as { ok: false; error: Error }).error.message;
                console.error('Structured job parsing failed:', msg);
                setError(msg);
                setSteps(prev => markLastStepError(prev, msg));
                return;
            }
            structured = parseResult.value;
        }

        // Use parsed title if extraction didn't provide one
        const finalTitle = extractedTitle || structured.jobMeta?.jobTitle || 'Job Posting';
        const finalCompany = extractedCompany || structured.about?.name || '';
        setJobTitle(finalTitle);

        setSteps(prev => {
            // Find the last non-active step (the extraction step, or the first "received" step)
            const lastCompleteIdx = prev.findIndex(s => s.status === 'active');
            const base = lastCompleteIdx >= 0 ? prev.slice(0, lastCompleteIdx) : prev;
            return [
                ...base,
                {
                    id: '3',
                    label: 'Job posting structured',
                    status: 'complete',
                    timestamp: new Date().toLocaleTimeString(),
                    detail: `${structured.skills.length} skills, ${structured.workExperience.length} experience reqs, ${structured.education.length} education reqs`,
                },
                { id: '4', label: 'Saving flow', status: 'active' },
            ];
        });

        // ── Step 2: Create FlowDoc in Firestore ──────────────────────
        const flowTitle = finalCompany
            ? `${finalTitle} — ${finalCompany}`
            : finalTitle;

        const flow: FlowDoc = {
            id: flowId,
            uid,
            sourceResumeIds: input.resumeIds,
            title: flowTitle,
            jobPostingUrl: jobUrl ?? null,
            jobPostingRawText: rawText,
            jobPostingStructured: structured as unknown as Record<string, unknown>,
            jobPostingStatus: 'done',
            createdAt: Date.now(),
            updatedAt: Date.now(),
        };

        const ok = await createFlow(flow);

        if (!ok) {
            const saveError = 'Failed to save flow to Firestore';
            setError(saveError);
            setSteps(prev => markLastStepError(prev, saveError));
            return;
        }

        // Also persist the job posting title on the index entry
        await updateFlowJobPosting(uid, flowId, {
            jobPostingTitle: finalTitle,
            jobPostingUrl: jobUrl ?? null,
        });

        setSteps(prev => {
            const base = prev.filter(s => s.status === 'complete');
            return [
                ...base,
                {
                    id: '4',
                    label: 'Flow saved',
                    status: 'complete',
                    timestamp: new Date().toLocaleTimeString(),
                },
                {
                    id: '5',
                    label: 'Opening flow canvas',
                    status: 'complete',
                    timestamp: new Date().toLocaleTimeString(),
                },
            ];
        });

        await delay(1200);

        navigate(`/resumes/flow/${flowId}`, { replace: true });
    };

    return (
        <div className="min-h-full flex flex-col items-center justify-center px-4 py-12">
            {/* Header */}
            <div className="w-full max-w-md mb-10 text-center">
                <div className="inline-flex items-center justify-center w-16 h-16 rounded-2xl bg-gray-900 dark:bg-white text-white dark:text-gray-900 mb-6 shadow-lg shadow-gray-200 dark:shadow-gray-900/40">
                    {error ? (
                        <AlertTriangle className="w-8 h-8" />
                    ) : jobTitle ? (
                        <CheckCircle2 className="w-8 h-8" />
                    ) : (
                        <Sparkles className="w-8 h-8 animate-pulse" />
                    )}
                </div>
                <h1 className="text-2xl font-bold text-gray-900 dark:text-white mb-2">
                    {error
                        ? 'Something went wrong'
                        : jobTitle
                            ? `Processing: ${jobTitle}`
                            : 'Analyzing job posting'
                    }
                </h1>
                <p className="text-sm text-gray-500 dark:text-gray-400">
                    {error
                        ? 'We couldn\'t process this job posting. Please try again.'
                        : 'Sit tight — our AI is extracting and structuring the job posting.'
                    }
                </p>
            </div>

            {/* Progress Feed */}
            <div className="w-full max-w-md bg-white dark:bg-gray-800 rounded-2xl border border-gray-200 dark:border-gray-700 shadow-sm p-6">
                <div className="flex items-center gap-2 mb-5">
                    <Briefcase className="w-4 h-4 text-gray-400" />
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
                        onClick={() => {
                            const resumeQuery = state?.resumeIds?.length
                                ? `?resumes=${state.resumeIds.join(',')}`
                                : '';
                            navigate(`/flows/new${resumeQuery}`, { replace: true });
                        }}
                        className="inline-flex items-center gap-2 px-4 py-2.5 text-sm font-medium text-gray-700 dark:text-gray-300 bg-white dark:bg-gray-800 border border-gray-300 dark:border-gray-600 rounded-xl hover:bg-gray-50 dark:hover:bg-gray-700 transition-colors"
                    >
                        <ArrowLeft className="w-4 h-4" />
                        Try Again
                    </button>
                </div>
            )}
        </div>
    );
};

export default FlowProcessingPage;
