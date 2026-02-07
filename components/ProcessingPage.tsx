import { AlertTriangle, ArrowLeft, CheckCircle2, FileText, Sparkles } from 'lucide-react';
import React, { useEffect, useRef, useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { createRoot } from '../services/branchService';
import { parseResume } from '../services/geminiService';
import { generateMarkdown } from '../utils/markdownBlocks';
import ActivityFeed, { ActivityStep } from './ActivityFeed';

/** Shape of the route state passed from UploadPage. */
interface ProcessingState {
    data: string;       // base64 file content or raw text
    mimeType: string;   // e.g. "application/pdf" or "text/plain"
    fileName?: string;  // original file name (for display)
    fileSize?: number;  // original file size in bytes
}

/**
 * Full-page processing experience shown after a user uploads or pastes a resume.
 * Runs AI parsing, saves to Firestore, then auto-navigates to the editor.
 */
const ProcessingPage: React.FC = () => {
    const location = useLocation();
    const navigate = useNavigate();
    const { currentUser } = useAuth();
    const hasStarted = useRef(false);

    const state = location.state as ProcessingState | undefined;

    const [steps, setSteps] = useState<ActivityStep[]>([]);
    const [error, setError] = useState<string | null>(null);
    const [resumeName, setResumeName] = useState<string>('');

    useEffect(() => {
        // Guard: if someone navigates here directly without state, bounce back
        if (!state) {
            navigate('/resumes/uploader', { replace: true });
            return;
        }

        // Prevent double-run in React strict mode
        if (hasStarted.current) return;
        hasStarted.current = true;

        processResume(state);
    }, [state]); // eslint-disable-line react-hooks/exhaustive-deps

    const processResume = async (input: ProcessingState) => {
        const isFile = input.mimeType !== 'text/plain';
        const inputLabel = isFile
            ? `${input.fileName || 'Document'} (${((input.fileSize || 0) / 1024).toFixed(1)} KB)`
            : `${input.data.length.toLocaleString()} characters`;

        // Step 1: Input received
        setSteps([
            {
                id: '1',
                label: isFile ? 'File received' : 'Text input received',
                status: 'complete',
                timestamp: new Date().toLocaleTimeString(),
                detail: inputLabel,
            },
            { id: '2', label: 'Analyzing document structure', status: 'active' },
        ]);

        try {
            // Simulate brief progress for analysis phase
            await delay(1200);

            setSteps(prev => [
                ...prev.slice(0, 1),
                { id: '2', label: 'Analysis complete', status: 'complete', timestamp: new Date().toLocaleTimeString() },
                { id: '3', label: 'Extracting structured data', status: 'active' },
            ]);

            // Actual AI parsing
            const parsedData = await parseResume(input.data, input.mimeType);
            setResumeName(parsedData.person?.name || 'Resume');

            setSteps(prev => [
                ...prev.slice(0, 2),
                { id: '3', label: 'Data extraction complete', status: 'complete', timestamp: new Date().toLocaleTimeString() },
                { id: '4', label: 'Saving to your library', status: 'active' },
            ]);

            // Save to Firestore
            const uid = currentUser?.uid || 'anonymous';
            const markdown = generateMarkdown(parsedData);
            const node = await createRoot(uid, parsedData, markdown);

            if (!node) {
                throw new Error('Failed to save resume to Firestore');
            }

            setSteps(prev => [
                ...prev.slice(0, 3),
                { id: '4', label: 'Saved to library', status: 'complete', timestamp: new Date().toLocaleTimeString() },
                { id: '5', label: 'Opening editor', status: 'complete', timestamp: new Date().toLocaleTimeString() },
            ]);

            // Brief pause so the user sees the final success state
            await delay(1200);

            navigate(`/resumes/${node.id}`, { replace: true });
        } catch (err: any) {
            console.error('Processing failed:', err);
            setError(err.message || 'Failed to process resume');
            setSteps(prev => {
                const updated = [...prev];
                const last = updated[updated.length - 1];
                if (last) {
                    last.status = 'error';
                    last.detail = err.message;
                }
                return updated;
            });
        }
    };

    const delay = (ms: number) => new Promise(r => setTimeout(r, ms));

    return (
        <div className="min-h-full flex flex-col items-center justify-center px-4 py-12">
            {/* Header */}
            <div className="w-full max-w-md mb-10 text-center">
                <div className="inline-flex items-center justify-center w-16 h-16 rounded-2xl bg-gray-900 dark:bg-white text-white dark:text-gray-900 mb-6 shadow-lg shadow-gray-200 dark:shadow-gray-900/40">
                    {error ? (
                        <AlertTriangle className="w-8 h-8" />
                    ) : resumeName ? (
                        <CheckCircle2 className="w-8 h-8" />
                    ) : (
                        <Sparkles className="w-8 h-8 animate-pulse" />
                    )}
                </div>
                <h1 className="text-2xl font-bold text-gray-900 dark:text-white mb-2">
                    {error
                        ? 'Something went wrong'
                        : resumeName
                            ? `Processing ${resumeName}`
                            : 'Analyzing your resume'
                    }
                </h1>
                <p className="text-sm text-gray-500 dark:text-gray-400">
                    {error
                        ? 'We couldn\'t process your resume. Please try again.'
                        : 'Sit tight — our AI is extracting and organizing your data.'
                    }
                </p>
            </div>

            {/* Progress Feed */}
            <div className="w-full max-w-md bg-white dark:bg-gray-800 rounded-2xl border border-gray-200 dark:border-gray-700 shadow-sm p-6">
                <div className="flex items-center gap-2 mb-5">
                    <FileText className="w-4 h-4 text-gray-400" />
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
                        onClick={() => navigate('/resumes/uploader', { replace: true })}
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

export default ProcessingPage;
