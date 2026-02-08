import { Check, Loader2 } from 'lucide-react';
import React, { useCallback, useEffect, useRef, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { getFlow, getResumeIndexEntries, updateFlowTitle } from '../services/firestoreService';
import { FlowDoc, ResumeIndexEntry } from '../types';
import FlowCanvas from './FlowCanvas';

/** Debounce delay for auto-saving the title (ms). */
const SAVE_DELAY = 800;

/**
 * Flow detail page with an editable title and a React Flow infinite canvas.
 *
 * The canvas displays the flow as a root node connected to its child resume
 * cards via animated edges. Layout is left-to-right: flow root → resume cards.
 *
 * Route: `/resumes/flow/:flowId`
 */
const FlowPage: React.FC = () => {
    const { flowId } = useParams<{ flowId: string }>();
    const { currentUser } = useAuth();
    const navigate = useNavigate();

    const [flow, setFlow] = useState<FlowDoc | null>(null);
    const [resumes, setResumes] = useState<ResumeIndexEntry[]>([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState<string | null>(null);

    // ── Editable title state ─────────────────────────────────
    const [title, setTitle] = useState('');
    const [saving, setSaving] = useState(false);
    const [saved, setSaved] = useState(false);
    const saveTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

    useEffect(() => {
        if (!currentUser || !flowId) return;

        (async () => {
            const doc = await getFlow(currentUser.uid, flowId);
            if (doc) {
                setFlow(doc);
                setTitle(doc.title);

                // Hydrate resume index entries for the canvas
                const entries = await getResumeIndexEntries(
                    currentUser.uid,
                    doc.sourceResumeIds
                );
                setResumes(entries);
            } else {
                setError('Flow not found.');
            }
            setLoading(false);
        })();
    }, [currentUser, flowId]);

    /** Debounced auto-save when the title changes. */
    const handleTitleChange = useCallback(
        (e: React.ChangeEvent<HTMLInputElement>) => {
            const newTitle = e.target.value;
            setTitle(newTitle);
            setSaved(false);

            // Clear any pending save
            if (saveTimer.current) clearTimeout(saveTimer.current);

            if (!currentUser || !flowId || !newTitle.trim()) return;

            saveTimer.current = setTimeout(async () => {
                setSaving(true);
                await updateFlowTitle(currentUser.uid, flowId, newTitle.trim());
                setSaving(false);
                setSaved(true);
                setTimeout(() => setSaved(false), 2000);
            }, SAVE_DELAY);
        },
        [currentUser, flowId],
    );

    // Cleanup timer on unmount
    useEffect(() => {
        return () => {
            if (saveTimer.current) clearTimeout(saveTimer.current);
        };
    }, []);

    if (loading) {
        return (
            <div className="flex h-64 items-center justify-center">
                <Loader2 className="h-8 w-8 animate-spin text-indigo-500" />
            </div>
        );
    }

    if (error || !flow) {
        return (
            <div className="max-w-3xl mx-auto px-4 py-16 text-center">
                <p className="text-gray-500 dark:text-gray-400">{error ?? 'Something went wrong.'}</p>
                <button
                    onClick={() => navigate('/resumes')}
                    className="mt-4 text-sm font-medium text-indigo-600 dark:text-indigo-400 hover:underline"
                >
                    ← Back to Resumes
                </button>
            </div>
        );
    }

    return (
        <div className="flex flex-col h-full -m-4 md:-m-6">
            {/* ── Header bar ──────────────────────────────────────── */}
            <div className="bg-white/80 dark:bg-gray-800/80 backdrop-blur-lg border-b border-gray-200/60 dark:border-gray-700/60 shrink-0">
                <div className="max-w-full mx-auto px-4 sm:px-6 lg:px-8">
                    <div className="flex items-center justify-between h-14 gap-4">
                        {/* Left: Back + title */}
                        <div className="flex items-center gap-3 flex-1 min-w-0">
                            <button
                                onClick={() => navigate('/resumes')}
                                className="text-sm font-medium text-gray-500 dark:text-gray-400 hover:text-gray-900 dark:hover:text-white shrink-0"
                            >
                                ← Back
                            </button>
                            <input
                                type="text"
                                value={title}
                                onChange={handleTitleChange}
                                className="text-lg font-bold text-gray-900 dark:text-white bg-transparent border-b-2 border-transparent hover:border-gray-300 dark:hover:border-gray-600 focus:border-indigo-500 dark:focus:border-indigo-400 focus:outline-none transition-colors min-w-0 flex-1 py-0.5"
                                placeholder="Untitled Flow"
                            />
                            {saving && (
                                <Loader2 className="h-4 w-4 animate-spin text-indigo-500 shrink-0" />
                            )}
                            {saved && (
                                <Check className="h-4 w-4 text-emerald-500 shrink-0" />
                            )}
                        </div>
                        {/* Right: Resume count */}
                        <p className="text-xs text-gray-500 dark:text-gray-400 shrink-0">
                            {resumes.length} resume{resumes.length !== 1 ? 's' : ''}
                        </p>
                    </div>
                </div>
            </div>

            {/* ── Canvas ──────────────────────────────────────────── */}
            <div className="flex-1 min-h-0">
                <FlowCanvas flow={flow} resumes={resumes} uid={currentUser!.uid} />
            </div>
        </div>
    );
};

export default FlowPage;
