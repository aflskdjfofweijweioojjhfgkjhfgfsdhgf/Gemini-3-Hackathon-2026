import { Check, LayoutGrid, Loader2 } from 'lucide-react';
import React, { useCallback, useEffect, useRef, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import {
    getFlow,
    getNodeShallow,
    getResumeIndexEntries,
    saveNode,
    updateFlowGraphState,
    updateFlowTitle,
} from '../services/firestoreService';
import { StructuredJobPostingResponse } from '../services/jobPostingService';
import { optimizeResume } from '../services/optimizerService';
import { mapStructuredToResumeData } from '../services/resumeMapper';
import { FlowDoc, FlowGraphState, ResumeIndexEntry, ResumeNode } from '../types';
import { generateMarkdown } from '../utils/markdownBlocks';
import FlowCanvas, { getAvailableSections, getJobPostingSections, SECTION_BLOCKS } from './FlowCanvas';

/** Debounce delay for auto-saving the title (ms). */
const SAVE_DELAY = 800;

/**
 * Flow detail page with filter bar and React Flow infinite canvas.
 *
 * Fetches full ResumeNode data (shallow — no subcollections) so the canvas
 * can expand resume cards to show structured content children.
 *
 * Route: `/resumes/flow/:flowId`
 */
const FlowPage: React.FC = () => {
    const { flowId } = useParams<{ flowId: string }>();
    const { currentUser } = useAuth();
    const navigate = useNavigate();

    const [flow, setFlow] = useState<FlowDoc | null>(null);
    const [resumes, setResumes] = useState<ResumeIndexEntry[]>([]);
    const [fullNodes, setFullNodes] = useState<ResumeNode[]>([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState<string | null>(null);

    // ── Filter state ─────────────────────────────────────────
    /** Sections that actually have data in at least one resume. */
    const [availableSections, setAvailableSections] = useState<Set<string>>(new Set());
    /** Active filter chips — initialised to match available sections after load. */
    const [activeFilters, setActiveFilters] = useState<Set<string>>(new Set());

    /** Ref for triggering a layout reset from the canvas child. */
    const resetLayoutRef = useRef<(() => void) | null>(null);

    const toggleFilter = useCallback((key: string) => {
        setActiveFilters(prev => {
            const next = new Set(prev);
            if (next.has(key)) next.delete(key);
            else next.add(key);
            return next;
        });
    }, []);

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

                // Fetch lightweight index entries for card display
                const entries = await getResumeIndexEntries(
                    currentUser.uid,
                    doc.sourceResumeIds
                );
                setResumes(entries);

                // Fetch full (shallow) nodes for expand children
                const nodes = await Promise.all(
                    doc.sourceResumeIds.map(id =>
                        getNodeShallow(currentUser.uid, id)
                    )
                );
                const validNodes = nodes.filter(Boolean) as ResumeNode[];
                setFullNodes(validNodes);

                // Auto-filter: only show section blocks that have actual data
                const available = getAvailableSections(validNodes);

                // Merge in sections from job posting data (if present)
                const jpStructured = doc.jobPostingStructured as unknown as StructuredJobPostingResponse | undefined;
                if (jpStructured) {
                    const jpSections = getJobPostingSections(jpStructured);
                    jpSections.forEach(s => available.add(s));
                }

                setAvailableSections(available);

                // Hydrate active filters from saved graphState, falling back to all-available
                if (doc.graphState?.activeFilters?.length) {
                    // Only keep saved filters that still exist in available sections
                    const savedFilters = doc.graphState.activeFilters.filter(f => available.has(f));
                    setActiveFilters(new Set(savedFilters.length ? savedFilters : available));
                } else {
                    setActiveFilters(new Set(available));
                }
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

    useEffect(() => {
        return () => { if (saveTimer.current) clearTimeout(saveTimer.current); };
    }, []);

    // ── Graph state: save on navigate away ─────────────────
    /** Holds the latest graph state without triggering re-renders. */
    const latestGraphState = useRef<FlowGraphState | null>(null);

    const handleGraphStateChange = useCallback(
        (state: FlowGraphState) => { latestGraphState.current = state; },
        [],
    );

    /** Persist the current graph state to Firestore (fire-and-forget). */
    const saveGraphState = useCallback(() => {
        if (!currentUser || !flowId || !latestGraphState.current) return;
        updateFlowGraphState(currentUser.uid, flowId, latestGraphState.current);
    }, [currentUser, flowId]);

    /** Save on back-button click. */
    const handleBack = useCallback(() => {
        saveGraphState();
        navigate('/flows');
    }, [saveGraphState, navigate]);

    /**
     * Callback passed to FlowCanvas's optimizer node.
     * Calls the AI optimizer service, maps the result to ResumeData,
     * persists as a new root-level ResumeNode, and returns the result
     * for the optimizer node UI to transition to 'done'.
     */
    const handleOptimize = useCallback(async (): Promise<{
        resumeId: string;
        resumeTitle: string;
        sectionCount: number;
    } | null> => {
        if (!currentUser || !flow) return null;

        const jpStructured = flow.jobPostingStructured as unknown as StructuredJobPostingResponse | undefined;
        if (!jpStructured) return null;

        // Collect resume data from full nodes as JSON-serializable objects
        const resumeDataBlocks = fullNodes.map(n => n.data as unknown as Record<string, unknown>);
        if (resumeDataBlocks.length === 0) return null;

        // Call the AI optimizer service
        const result = await optimizeResume(resumeDataBlocks, jpStructured);
        if (!result.ok) {
            throw result.error;
        }

        const optimized = result.value;

        // Map StructuredResumeResponse → ResumeData for persistence
        const resumeData = mapStructuredToResumeData(optimized);
        const now = Date.now();
        const nodeId = resumeData.id;

        // Compute section count for the result node display
        const sectionCount =
            (optimized.workExperience?.length ? 1 : 0) +
            (optimized.education?.length ? 1 : 0) +
            (optimized.skills?.length ? 1 : 0) +
            (optimized.certifications?.length ? 1 : 0) +
            (optimized.projects?.length ? 1 : 0) +
            (optimized.volunteering?.length ? 1 : 0) +
            (optimized.awards?.length ? 1 : 0);

        const jobTitle = jpStructured.jobMeta?.jobTitle ?? 'Target Role';
        const company = jpStructured.about?.name ?? '';
        const resumeTitle = `Optimized for ${jobTitle}${company ? ` at ${company}` : ''}`;

        // Create the new ResumeNode (root-level, no parent)
        const newNode: ResumeNode = {
            id: nodeId,
            uid: currentUser.uid,
            parentId: null,
            rootId: nodeId,
            branchName: 'main',
            description: `ATS-optimized resume generated for "${jobTitle}" at "${company}" from ${fullNodes.length} source resume(s).`,
            resumeTitle,
            data: resumeData,
            markdown: generateMarkdown(resumeData),
            metadata: {
                source: 'optimizer',
                flowId: flow.id,
                generatedAt: new Date(now).toISOString(),
            },
            createdFor: {
                organization: company,
                url: flow.jobPostingUrl ?? '',
            },
            currentVersion: 0,
            versions: [],
            feedback: [],
            insights: [],
            createdAt: now,
            updatedAt: now,
        };

        // Persist to Firestore
        const saved = await saveNode(newNode);
        if (!saved) throw new Error('Failed to save optimized resume to Firestore');

        console.log(`[FlowPage] Optimized resume saved: ${nodeId} — "${resumeTitle}"`);

        // Eagerly persist graph state with the new generated resume entry
        // so it survives even if the user navigates away before unmount fires
        const entry = { resumeId: nodeId, resumeTitle, sectionCount };
        if (latestGraphState.current) {
            latestGraphState.current = {
                ...latestGraphState.current,
                generatedResumes: [
                    ...(latestGraphState.current.generatedResumes ?? []),
                    entry,
                ],
            };
        }
        saveGraphState();

        return { resumeId: nodeId, resumeTitle, sectionCount };
    }, [currentUser, flow, fullNodes, saveGraphState]);

    /** Save on browser tab close / reload. */
    useEffect(() => {
        const onBeforeUnload = () => saveGraphState();
        window.addEventListener('beforeunload', onBeforeUnload);
        return () => window.removeEventListener('beforeunload', onBeforeUnload);
    }, [saveGraphState]);

    /** Save on React unmount (in-app route change). */
    useEffect(() => {
        return () => saveGraphState();
    }, [saveGraphState]);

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
                    onClick={() => navigate('/flows')}
                    className="mt-4 text-sm font-medium text-indigo-600 dark:text-indigo-400 hover:underline"
                >
                    ← Back to Flows
                </button>
            </div>
        );
    }

    return (
        <div className="flex flex-col -m-4 md:-m-6 overflow-hidden" style={{ height: 'calc(100vh - 4rem)' }}>
            {/* ── Header bar ──────────────────────────────────── */}
            <div className="bg-white/80 dark:bg-gray-800/80 backdrop-blur-lg border-b border-gray-200/60 dark:border-gray-700/60 shrink-0 z-10">
                <div className="max-w-full mx-auto px-4 sm:px-6 lg:px-8">
                    <div className="flex items-center justify-between h-14 gap-4">
                        <div className="flex items-center gap-3 flex-1 min-w-0">
                            <button
                                onClick={handleBack}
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
                            {saving && <Loader2 className="h-4 w-4 animate-spin text-indigo-500 shrink-0" />}
                            {saved && <Check className="h-4 w-4 text-emerald-500 shrink-0" />}
                        </div>
                        <p className="text-xs text-gray-500 dark:text-gray-400 shrink-0">
                            {resumes.length} resume{resumes.length !== 1 ? 's' : ''}
                        </p>
                    </div>
                </div>
            </div>

            {/* ── Filter bar ──────────────────────────────────── */}
            <div className="bg-white/60 dark:bg-gray-800/60 backdrop-blur-sm border-b border-gray-100 dark:border-gray-700/40 shrink-0 overflow-x-auto z-10">
                <div className="flex items-center gap-1 px-4 sm:px-6 lg:px-8 py-2">
                    <span className="text-[10px] font-semibold text-gray-400 dark:text-gray-500 uppercase tracking-wider mr-2 shrink-0">
                        Filter
                    </span>
                    {SECTION_BLOCKS.filter(b => availableSections.has(b.key)).map(block => {
                        const Icon = block.icon;
                        const active = activeFilters.has(block.key);
                        return (
                            <button
                                key={block.key}
                                onClick={() => toggleFilter(block.key)}
                                className={`flex items-center gap-1 px-2 py-1 rounded-lg text-[11px] font-medium transition-colors border shrink-0 ${active
                                    ? 'bg-white dark:bg-gray-700 border-gray-200 dark:border-gray-600 text-gray-700 dark:text-gray-200 shadow-sm'
                                    : 'bg-transparent border-transparent text-gray-400 dark:text-gray-600 hover:text-gray-500 dark:hover:text-gray-400'
                                    }`}
                                title={block.label}
                            >
                                <Icon className="h-3 w-3" />
                                <span className="hidden sm:inline">{block.label}</span>
                            </button>
                        );
                    })}

                    {/* Spacer */}
                    <div className="flex-1" />

                    {/* Reset Layout */}
                    <button
                        onClick={() => resetLayoutRef.current?.()}
                        className="flex items-center gap-1 px-2 py-1 rounded-lg text-[11px] font-medium transition-colors border border-transparent text-gray-400 dark:text-gray-500 hover:text-gray-600 dark:hover:text-gray-300 hover:bg-gray-100 dark:hover:bg-gray-700/50 shrink-0"
                        title="Reset layout to auto-arranged positions"
                    >
                        <LayoutGrid className="h-3 w-3" />
                        <span className="hidden sm:inline">Reset Layout</span>
                    </button>
                </div>
            </div>

            {/* ── Canvas — fills remaining space ──────────────── */}
            <div className="flex-1 min-h-0 relative">
                <FlowCanvas
                    flow={flow}
                    resumes={resumes}
                    fullNodes={fullNodes}
                    uid={currentUser!.uid}
                    activeFilters={activeFilters}
                    jobPostingStructured={flow.jobPostingStructured as unknown as import('../services/jobPostingService').StructuredJobPostingResponse | undefined}
                    initialGraphState={flow.graphState}
                    onGraphStateChange={handleGraphStateChange}
                    onResetLayoutRef={resetLayoutRef}
                    onOptimize={handleOptimize}
                />
            </div>
        </div>
    );
};

export default FlowPage;
