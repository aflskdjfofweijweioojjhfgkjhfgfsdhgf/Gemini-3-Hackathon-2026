import { ArrowRight, FileText, Loader2 } from 'lucide-react';
import React, { useEffect, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { getFlow } from '../services/firestoreService';
import { FlowDoc } from '../types';

/**
 * Placeholder page for a resume flow.
 * Reads the FlowDoc from Firestore and displays the selected resumes.
 *
 * Route: `/resumes/flow/:flowId`
 */
const FlowPage: React.FC = () => {
    const { flowId } = useParams<{ flowId: string }>();
    const { currentUser } = useAuth();
    const navigate = useNavigate();

    const [flow, setFlow] = useState<FlowDoc | null>(null);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState<string | null>(null);

    useEffect(() => {
        if (!currentUser || !flowId) return;

        (async () => {
            const doc = await getFlow(currentUser.uid, flowId);
            if (doc) {
                setFlow(doc);
            } else {
                setError('Flow not found.');
            }
            setLoading(false);
        })();
    }, [currentUser, flowId]);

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
        <div className="max-w-4xl mx-auto px-4 sm:px-6 py-8">
            {/* Header */}
            <div className="flex items-center justify-between mb-8">
                <div>
                    <h1 className="text-2xl font-bold text-gray-900 dark:text-white">
                        {flow.title}
                    </h1>
                    <p className="text-sm text-gray-500 dark:text-gray-400 mt-1">
                        {flow.sourceResumeIds.length} resume{flow.sourceResumeIds.length !== 1 ? 's' : ''} in this flow
                    </p>
                </div>
                <button
                    onClick={() => navigate('/resumes')}
                    className="text-sm font-medium text-gray-500 dark:text-gray-400 hover:text-gray-900 dark:hover:text-white"
                >
                    ← Back
                </button>
            </div>

            {/* Source Resumes */}
            <div className="bg-white dark:bg-gray-800 rounded-2xl border border-gray-100 dark:border-gray-700 shadow-sm p-6 mb-6">
                <h2 className="text-sm font-semibold text-gray-900 dark:text-white mb-4 uppercase tracking-wider">
                    Source Resumes
                </h2>
                <div className="space-y-3">
                    {flow.sourceResumeIds.map((id, i) => (
                        <div
                            key={id}
                            className="flex items-center gap-3 px-4 py-3 rounded-xl bg-gray-50 dark:bg-gray-700/50"
                        >
                            <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-indigo-100 dark:bg-indigo-900/50">
                                <FileText className="h-4 w-4 text-indigo-600 dark:text-indigo-400" />
                            </div>
                            <div className="flex-1 min-w-0">
                                <p className="text-sm font-medium text-gray-900 dark:text-white truncate">
                                    Resume {i + 1}
                                </p>
                                <p className="text-xs text-gray-500 dark:text-gray-400 font-mono truncate">
                                    {id}
                                </p>
                            </div>
                            <button
                                onClick={() => navigate(`/resumes/${id}`)}
                                className="text-xs text-indigo-600 dark:text-indigo-400 hover:underline flex items-center gap-1"
                            >
                                View <ArrowRight className="h-3 w-3" />
                            </button>
                        </div>
                    ))}
                </div>
            </div>

            {/* Placeholder */}
            <div className="bg-gradient-to-br from-indigo-50 to-purple-50 dark:from-indigo-900/20 dark:to-purple-900/20 rounded-2xl border border-indigo-100 dark:border-indigo-800/50 p-8 text-center">
                <div className="flex h-16 w-16 items-center justify-center rounded-2xl bg-indigo-100 dark:bg-indigo-900/50 mx-auto mb-4">
                    <ArrowRight className="h-7 w-7 text-indigo-600 dark:text-indigo-400" />
                </div>
                <h3 className="text-lg font-semibold text-gray-900 dark:text-white mb-2">
                    Flow Processing Coming Soon
                </h3>
                <p className="text-sm text-gray-600 dark:text-gray-400 max-w-md mx-auto">
                    This is where your selected resumes will be combined, compared, and
                    processed together. Stay tuned for powerful multi-resume workflows.
                </p>
            </div>
        </div>
    );
};

export default FlowPage;
