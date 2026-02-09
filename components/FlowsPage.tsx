import {
    Archive,
    GitMerge,
    Lock,
    Sparkles,
} from 'lucide-react';
import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { useSubscription } from '../context/SubscriptionContext';
import {
    deleteFlow,
    onFlowIndexChange,
} from '../services/firestoreService';
import { FlowIndexEntry } from '../types';
import ConfirmDialog from './ConfirmDialog';
import FlowCard from './FlowCard';

/**
 * Top-level Flows page — Pro-gated.
 *
 * Shows a grid of `FlowCard` components for the authenticated user.
 * Non-Pro users see an upgrade prompt instead.
 */
const FlowsPage: React.FC = () => {
    const { currentUser } = useAuth();
    const { isPro } = useSubscription();

    const [flows, setFlows] = useState<FlowIndexEntry[]>([]);
    const [showDeleteDialog, setShowDeleteDialog] = useState(false);
    const [deleteTargetId, setDeleteTargetId] = useState<string | null>(null);

    const uid = currentUser?.uid;

    // Subscribe to realtime flow index updates
    useEffect(() => {
        if (!uid) return;
        return onFlowIndexChange(uid, setFlows);
    }, [uid]);

    const handleDeleteClick = (id: string) => {
        setDeleteTargetId(id);
        setShowDeleteDialog(true);
    };

    const handleConfirmDelete = async () => {
        if (deleteTargetId && uid) {
            await deleteFlow(uid, deleteTargetId);
        }
        setShowDeleteDialog(false);
        setDeleteTargetId(null);
    };

    const sortedFlows = [...flows].sort((a, b) => b.updatedAt - a.updatedAt);

    return (
        <div className="-m-4 md:-m-6">
            {/* ── Header bar ──────────────────────────────────────── */}
            <div className="bg-white/80 dark:bg-gray-800/80 backdrop-blur-lg border-b border-gray-200/60 dark:border-gray-700/60">
                <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8">
                    <div className="flex items-center justify-between h-12">
                        <div className="flex items-center gap-3 min-w-0">
                            <h1 className="text-sm font-semibold text-gray-900 dark:text-white truncate">
                                My Flows
                            </h1>
                            {isPro && (
                                <>
                                    <span className="text-gray-300 dark:text-gray-600 shrink-0">·</span>
                                    <span className="text-xs text-gray-400 dark:text-gray-500 shrink-0">
                                        {flows.length} flow{flows.length !== 1 ? 's' : ''}
                                    </span>
                                </>
                            )}
                        </div>
                    </div>
                </div>
            </div>

            {/* ── Content ───────────────────────────────────────────── */}
            <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-6">
                {!isPro ? (
                    /* Pro upgrade prompt */
                    <div className="flex flex-col items-center justify-center py-16 px-4">
                        <div className="flex h-16 w-16 items-center justify-center rounded-full bg-indigo-100 dark:bg-indigo-900/40 mb-4">
                            <Lock className="h-8 w-8 text-indigo-500" />
                        </div>
                        <h3 className="text-lg font-semibold text-gray-900 dark:text-white mb-2">
                            Flows is a Pro Feature
                        </h3>
                        <p className="text-sm text-gray-500 dark:text-gray-400 text-center max-w-sm mb-6">
                            Upgrade to Pro to create and manage flows that combine multiple
                            resumes for targeted job applications.
                        </p>
                        <Link
                            to="/subscribe"
                            className="inline-flex items-center gap-2 rounded-xl bg-indigo-600 px-6 py-3 text-sm font-semibold text-white shadow-sm hover:bg-indigo-700 transition-colors"
                        >
                            <Sparkles className="h-4 w-4" />
                            Upgrade to Pro
                        </Link>
                    </div>
                ) : flows.length === 0 ? (
                    <div className="flex flex-col items-center justify-center py-16 px-4">
                        <div className="flex h-16 w-16 items-center justify-center rounded-full bg-indigo-100 dark:bg-indigo-900/40 mb-4">
                            <GitMerge className="h-8 w-8 text-indigo-500" />
                        </div>
                        <h3 className="text-lg font-semibold text-gray-900 dark:text-white mb-2">
                            No flows yet
                        </h3>
                        <p className="text-sm text-gray-500 dark:text-gray-400 text-center max-w-sm mb-6">
                            Select resumes from the Resumes page, then click "Create Flow" to
                            get started.
                        </p>
                        <Link
                            to="/resumes"
                            className="inline-flex items-center gap-2 rounded-xl bg-indigo-600 px-6 py-3 text-sm font-semibold text-white shadow-sm hover:bg-indigo-700 transition-colors"
                        >
                            <Archive className="h-4 w-4" />
                            Go to Resumes
                        </Link>
                    </div>
                ) : (
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                        {sortedFlows.map(flow => (
                            <FlowCard
                                key={`f-${flow.id}`}
                                flow={flow}
                                onDelete={handleDeleteClick}
                            />
                        ))}
                    </div>
                )}

                <ConfirmDialog
                    isOpen={showDeleteDialog}
                    title="Delete Flow"
                    message="Are you sure? This cannot be undone."
                    confirmLabel="Delete"
                    onConfirm={handleConfirmDelete}
                    onCancel={() => setShowDeleteDialog(false)}
                />
            </div>
        </div>
    );
};

export default FlowsPage;
