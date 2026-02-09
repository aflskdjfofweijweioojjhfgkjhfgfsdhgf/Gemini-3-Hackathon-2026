import {
    ArrowLeft,
    ArrowRight,
    Briefcase,
    ClipboardPaste,
    FileText,
    Globe,
    Link2,
    Loader2,
    X,
} from 'lucide-react';
import React, { useEffect, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { SAMPLE_JOB_POSTINGS } from '../constants/sampleJobPostings';
import { useAuth } from '../context/AuthContext';
import { getResumeIndexEntries } from '../services/firestoreService';
import type { ResumeIndexEntry } from '../types';

/**
 * Input mode for the job posting — either a URL to extract or raw pasted text.
 */
type InputMode = 'url' | 'paste';

/**
 * Flow Builder entry page.
 *
 * Reached from "Create Flow" on the ResumeList. Reads selected resume IDs
 * from the query string (`?resumes=id1,id2,...`), fetches their index entries
 * to show preview chips, and lets the user provide a job posting URL or paste
 * the raw text.
 *
 * On submit, navigates to `/flows/processing` with the collected state.
 *
 * Route: `/flows/new?resumes=id1,id2,...`
 */
const FlowBuilderPage: React.FC = () => {
    const navigate = useNavigate();
    const { currentUser } = useAuth();
    const [searchParams] = useSearchParams();

    // Resume chip state
    const [resumes, setResumes] = useState<ResumeIndexEntry[]>([]);
    const [loadingResumes, setLoadingResumes] = useState(true);

    // Input mode and values
    const [mode, setMode] = useState<InputMode>('paste');
    const [jobUrl, setJobUrl] = useState('');
    const [pasteText, setPasteText] = useState('');

    // Parse resume IDs from query string
    const resumeIdsParam = searchParams.get('resumes') ?? '';
    const resumeIds = resumeIdsParam ? resumeIdsParam.split(',').filter(Boolean) : [];

    // Fetch resume index entries on mount
    useEffect(() => {
        if (!currentUser || resumeIds.length === 0) {
            setLoadingResumes(false);
            return;
        }
        (async () => {
            const entries = await getResumeIndexEntries(currentUser.uid, resumeIds);
            setResumes(entries);
            setLoadingResumes(false);
        })();
    }, [currentUser?.uid]); // eslint-disable-line react-hooks/exhaustive-deps

    const [validationError, setValidationError] = useState('');

    const handleSubmit = () => {
        if (!currentUser) return;

        // Validate based on current mode
        if (mode === 'url') {
            if (!/^https?:\/\/.+\..+/.test(jobUrl.trim())) {
                setValidationError('Enter a valid URL (e.g. https://careers.example.com/job/123)');
                return;
            }
        } else {
            if (pasteText.trim().length < 50) {
                setValidationError('Paste at least 50 characters of job posting text.');
                return;
            }
        }

        setValidationError('');
        navigate('/flows/processing', {
            state: {
                resumeIds,
                mode,
                jobUrl: mode === 'url' ? jobUrl.trim() : undefined,
                pasteText: mode === 'paste' ? pasteText.trim() : undefined,
            },
        });
    };

    return (
        <div className="min-h-full flex flex-col items-center px-4 py-12">
            {/* Header */}
            <div className="w-full max-w-lg mb-10 text-center">
                <div className="inline-flex items-center justify-center w-16 h-16 rounded-2xl bg-gray-900 dark:bg-white text-white dark:text-gray-900 mb-6 shadow-lg shadow-gray-200 dark:shadow-gray-900/40">
                    <Briefcase className="w-8 h-8" />
                </div>
                <h1 className="text-2xl font-bold text-gray-900 dark:text-white mb-2">
                    Flow Builder
                </h1>
                <p className="text-sm text-gray-500 dark:text-gray-400">
                    Add a job posting to compare against your selected resumes.
                </p>
            </div>

            {/* Selected resumes */}
            <div className="w-full max-w-lg mb-6">
                <label className="text-xs font-semibold text-gray-500 dark:text-gray-400 uppercase tracking-wider mb-2 flex items-center gap-1.5">
                    <FileText className="w-3.5 h-3.5" />
                    Selected Resumes ({resumeIds.length})
                </label>
                <div className="flex flex-wrap gap-2 mt-2">
                    {loadingResumes ? (
                        <div className="flex items-center gap-2 text-sm text-gray-400">
                            <Loader2 className="w-4 h-4 animate-spin" />
                            Loading…
                        </div>
                    ) : resumes.length === 0 ? (
                        <p className="text-sm text-gray-400">No resumes selected.</p>
                    ) : (
                        resumes.map(r => (
                            <span
                                key={r.id}
                                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-medium bg-gray-100 dark:bg-gray-700 text-gray-700 dark:text-gray-300 border border-gray-200 dark:border-gray-600"
                            >
                                <FileText className="w-3 h-3 text-gray-400" />
                                {r.resumeTitle || 'Untitled'}
                            </span>
                        ))
                    )}
                </div>
            </div>

            {/* Input card */}
            <div className="w-full max-w-lg bg-white dark:bg-gray-800 rounded-2xl border border-gray-200 dark:border-gray-700 shadow-sm overflow-hidden">
                {/* Mode tabs */}
                <div className="flex border-b border-gray-200 dark:border-gray-700">
                    <button
                        onClick={() => setMode('url')}
                        className={`flex-1 flex items-center justify-center gap-2 px-4 py-3 text-sm font-medium transition-colors ${mode === 'url'
                            ? 'text-gray-900 dark:text-white border-b-2 border-gray-900 dark:border-white -mb-px'
                            : 'text-gray-500 dark:text-gray-400 hover:text-gray-700 dark:hover:text-gray-300'
                            }`}
                    >
                        <Globe className="w-4 h-4" />
                        Paste URL
                    </button>
                    <button
                        onClick={() => setMode('paste')}
                        className={`flex-1 flex items-center justify-center gap-2 px-4 py-3 text-sm font-medium transition-colors ${mode === 'paste'
                            ? 'text-gray-900 dark:text-white border-b-2 border-gray-900 dark:border-white -mb-px'
                            : 'text-gray-500 dark:text-gray-400 hover:text-gray-700 dark:hover:text-gray-300'
                            }`}
                    >
                        <ClipboardPaste className="w-4 h-4" />
                        Paste Text
                    </button>
                </div>

                <div className="p-6">
                    {mode === 'url' ? (
                        <>
                            <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                                Job Posting URL
                            </label>
                            <div className="relative">
                                <Link2 className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
                                <input
                                    type="url"
                                    placeholder="https://careers.example.com/job/12345"
                                    value={jobUrl}
                                    onChange={e => setJobUrl(e.target.value)}
                                    className="w-full pl-10 pr-4 py-3 rounded-xl border border-gray-300 dark:border-gray-600 bg-gray-50 dark:bg-gray-700/50 text-gray-900 dark:text-white placeholder-gray-400 dark:placeholder-gray-500 focus:outline-none focus:ring-2 focus:ring-gray-900 dark:focus:ring-white/30 focus:border-transparent text-sm transition-colors"
                                    onKeyDown={e => e.key === 'Enter' && handleSubmit()}
                                />
                                {jobUrl && (
                                    <button
                                        onClick={() => setJobUrl('')}
                                        className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600 dark:hover:text-gray-300"
                                    >
                                        <X className="w-4 h-4" />
                                    </button>
                                )}
                            </div>
                            <p className="mt-2 text-xs text-gray-400 dark:text-gray-500">
                                We'll fetch and parse the entire job posting from this URL.
                            </p>
                        </>
                    ) : (
                        <>
                            <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                                Paste Job Posting Text
                            </label>
                            <textarea
                                placeholder="Paste the full job posting text here…"
                                value={pasteText}
                                onChange={e => setPasteText(e.target.value)}
                                rows={10}
                                className="w-full px-4 py-3 rounded-xl border border-gray-300 dark:border-gray-600 bg-gray-50 dark:bg-gray-700/50 text-gray-900 dark:text-white placeholder-gray-400 dark:placeholder-gray-500 focus:outline-none focus:ring-2 focus:ring-gray-900 dark:focus:ring-white/30 focus:border-transparent text-sm resize-none transition-colors"
                            />
                            <p className="mt-2 text-xs text-gray-400 dark:text-gray-500">
                                Minimum 50 characters. Include the full posting for best results.
                            </p>

                            {/* Sample job posting buttons */}
                            <div className="mt-3 flex flex-wrap items-center gap-2">
                                <span className="text-xs font-medium text-gray-400 dark:text-gray-500">
                                    Try a sample:
                                </span>
                                {SAMPLE_JOB_POSTINGS.map(sample => (
                                    <button
                                        key={sample.label}
                                        type="button"
                                        onClick={() => setPasteText(sample.text)}
                                        className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-xs font-medium bg-gray-100 dark:bg-gray-700 text-gray-600 dark:text-gray-300 hover:bg-gray-200 dark:hover:bg-gray-600 transition-colors"
                                    >
                                        <span>{sample.emoji}</span>
                                        {sample.label}
                                    </button>
                                ))}
                            </div>
                        </>
                    )}
                </div>
            </div>

            {/* Actions */}
            <div className="w-full max-w-lg mt-6 flex items-center justify-between">
                <button
                    onClick={() => navigate('/flows', { replace: true })}
                    className="inline-flex items-center gap-2 px-4 py-2.5 text-sm font-medium text-gray-700 dark:text-gray-300 bg-white dark:bg-gray-800 border border-gray-300 dark:border-gray-600 rounded-xl hover:bg-gray-50 dark:hover:bg-gray-700 transition-colors"
                >
                    <ArrowLeft className="w-4 h-4" />
                    Back
                </button>
                <button
                    onClick={handleSubmit}
                    className="inline-flex items-center gap-2 px-6 py-2.5 text-sm font-semibold text-white bg-gray-900 dark:bg-white dark:text-gray-900 rounded-xl hover:bg-gray-800 dark:hover:bg-gray-100 transition-colors shadow-sm"
                >
                    Build Flow
                    <ArrowRight className="w-4 h-4" />
                </button>
            </div>

            {/* Validation error */}
            {validationError && (
                <p className="w-full max-w-lg mt-3 text-xs text-center text-red-500 dark:text-red-400">
                    {validationError}
                </p>
            )}
        </div>
    );
};

export default FlowBuilderPage;
