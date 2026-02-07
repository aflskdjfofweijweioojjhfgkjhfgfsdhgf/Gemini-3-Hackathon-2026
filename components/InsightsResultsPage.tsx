import { ArrowLeft, Loader2 } from 'lucide-react';
import React, { useEffect, useState } from 'react';
import { useLocation, useNavigate, useParams } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { getFeedbackById, onNodeChange } from '../services/firestoreService';
import {
    Persona,
    ResumeNode,
    RubricResult,
} from '../types';
import FeedbackPanel from './FeedbackPanel';

/** Route state passed from InsightsProcessingPage after a fresh analysis. */
interface InsightsResultsState {
    feedbackId: string | null;
    persona: Persona;
    result: RubricResult;
}

/**
 * Page 3 of the Insights flow — display analysis results.
 *
 * Shows the FeedbackPanel with scores and per-job analysis on the left,
 * and an activity feed sidebar on the right for navigating past analyses
 * and restoring previous resume versions.
 *
 * Can be arrived at via:
 * - Fresh analysis (route state contains result data)
 * - Direct navigation (loads latest feedback from nodeSummary)
 */
const InsightsResultsPage: React.FC = () => {
    const { id } = useParams<{ id: string }>();
    const location = useLocation();
    const navigate = useNavigate();
    const { currentUser } = useAuth();

    const routeState = location.state as InsightsResultsState | undefined;

    const [resumeNode, setResumeNode] = useState<ResumeNode | null>(null);
    const [result, setResult] = useState<RubricResult | null>(routeState?.result ?? null);
    const [selectedFeedbackId, setSelectedFeedbackId] = useState<string | null>(
        routeState?.feedbackId ?? null
    );
    const [currentPersona, setCurrentPersona] = useState<Persona>(
        routeState?.persona ?? 'corporate'
    );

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

            // If we arrived without route state, auto-load the latest feedback
            if (!routeState && node.nodeSummary?.latestFeedback) {
                const firstPersona = Object.keys(node.nodeSummary.latestFeedback)[0] as Persona | undefined;
                if (firstPersona) {
                    const latest = node.nodeSummary.latestFeedback[firstPersona];
                    if (latest && !selectedFeedbackId) {
                        setSelectedFeedbackId(latest.id);
                        setCurrentPersona(firstPersona);
                        getFeedbackById(uid, id, latest.id).then(fb => {
                            if (fb) setResult(fb.result);
                        });
                    }
                }
            }
        });
    }, [id, uid, navigate]); // eslint-disable-line react-hooks/exhaustive-deps

    // ─── Actions ───────────────────────────────────────────────────

    const handleHighlight = (jobIndex: number, bulletIndex: number) => {
        console.log(`Highlight job ${jobIndex}, bullet ${bulletIndex}`);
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
            {/* Header — flush against top navbar, no gap */}
            <div className="bg-white/80 dark:bg-gray-800/80 backdrop-blur-lg border-b border-gray-200/60 dark:border-gray-700/60">
                <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8">
                    <div className="flex items-center justify-between h-12">
                        <button
                            onClick={() => navigate(`/resumes/${id}/insights`)}
                            className="inline-flex items-center gap-2 text-gray-500 dark:text-gray-400 hover:text-gray-900 dark:hover:text-white transition-colors text-sm font-medium"
                        >
                            <ArrowLeft className="w-4 h-4" />
                            <span>Back to Insights</span>
                        </button>
                        <span className="text-xs text-gray-500 dark:text-gray-400 font-semibold uppercase tracking-widest">
                            Analysis Details
                        </span>
                    </div>
                </div>
            </div>

            {/* Main Content — single centered column */}
            <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-6">
                <div className="bg-white dark:bg-gray-800 rounded-2xl shadow-sm border border-gray-200/60 dark:border-gray-700/60 p-6 lg:p-8">
                    <FeedbackPanel result={result} onHighlight={handleHighlight} />
                </div>
            </div>
        </div>
    );
};

export default InsightsResultsPage;
