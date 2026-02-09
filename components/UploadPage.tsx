import { ArrowLeft, ArrowRight, Clipboard, FileText } from 'lucide-react';
import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { SAMPLE_RESUMES } from '../constants/sampleResumes';
import FileDropzone from './FileDropzone';

/**
 * Clean input page focused solely on providing a resume to analyze.
 * Once a file is dropped or text is submitted, navigates to the ProcessingPage
 * which handles AI parsing, progress display, and Firestore persistence.
 *
 * Layout mirrors the FlowBuilderPage for visual consistency: centered column
 * with an icon header, descriptive text, tabbed input card, and action row.
 */
const UploadPage: React.FC = () => {
    const navigate = useNavigate();
    const [activeTab, setActiveTab] = useState<'upload' | 'paste'>('paste');
    const [text, setText] = useState('');

    /** Reads a file to base64 and navigates to the processing page. */
    const handleFileUpload = async (file: File) => {
        const reader = new FileReader();
        reader.readAsDataURL(file);
        reader.onload = () => {
            const base64Data = reader.result?.toString().split(',')[1];
            if (!base64Data) return;

            navigate('/resumes/processing', {
                state: {
                    data: base64Data,
                    mimeType: file.type,
                    fileName: file.name,
                    fileSize: file.size,
                },
            });
        };
    };

    /** Navigates with raw text to the processing page. */
    const handleTextSubmit = () => {
        if (!text.trim()) return;

        navigate('/resumes/processing', {
            state: {
                data: text,
                mimeType: 'text/plain',
            },
        });
    };

    return (
        <div className="min-h-full flex flex-col items-center px-4 py-12">
            {/* Header — matches FlowBuilderPage pattern */}
            <div className="w-full max-w-lg mb-10 text-center">
                <div className="inline-flex items-center justify-center w-16 h-16 rounded-2xl bg-gray-900 dark:bg-white text-white dark:text-gray-900 mb-6 shadow-lg shadow-gray-200 dark:shadow-gray-900/40">
                    <FileText className="w-8 h-8" />
                </div>
                <h1 className="text-2xl font-bold text-gray-900 dark:text-white mb-2">
                    New Resume
                </h1>
                <p className="text-sm text-gray-500 dark:text-gray-400">
                    Upload a file or paste your resume text to get started.
                </p>
            </div>

            {/* Input card */}
            <div className="w-full max-w-lg bg-white dark:bg-gray-800 rounded-2xl border border-gray-200 dark:border-gray-700 shadow-sm overflow-hidden">
                {/* Tabs */}
                <div className="flex border-b border-gray-200 dark:border-gray-700">
                    <button
                        onClick={() => setActiveTab('upload')}
                        className={`flex-1 flex items-center justify-center gap-2 px-4 py-3 text-sm font-medium transition-colors ${activeTab === 'upload'
                            ? 'text-gray-900 dark:text-white border-b-2 border-gray-900 dark:border-white -mb-px'
                            : 'text-gray-500 dark:text-gray-400 hover:text-gray-700 dark:hover:text-gray-300'
                            }`}
                    >
                        <FileText className="w-4 h-4" />
                        From File
                    </button>
                    <button
                        onClick={() => setActiveTab('paste')}
                        className={`flex-1 flex items-center justify-center gap-2 px-4 py-3 text-sm font-medium transition-colors ${activeTab === 'paste'
                            ? 'text-gray-900 dark:text-white border-b-2 border-gray-900 dark:border-white -mb-px'
                            : 'text-gray-500 dark:text-gray-400 hover:text-gray-700 dark:hover:text-gray-300'
                            }`}
                    >
                        <Clipboard className="w-4 h-4" />
                        Paste Text
                    </button>
                </div>

                {/* Content */}
                <div className="p-6">
                    {activeTab === 'upload' ? (
                        <FileDropzone onFileAccepted={handleFileUpload} isLoading={false} />
                    ) : (
                        <>
                            <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                                Paste Resume Text
                            </label>
                            <textarea
                                value={text}
                                onChange={(e) => setText(e.target.value)}
                                placeholder="Paste your resume text here…"
                                rows={10}
                                className="w-full px-4 py-3 rounded-xl border border-gray-300 dark:border-gray-600 bg-gray-50 dark:bg-gray-700/50 text-gray-900 dark:text-white placeholder-gray-400 dark:placeholder-gray-500 focus:outline-none focus:ring-2 focus:ring-gray-900 dark:focus:ring-white/30 focus:border-transparent text-sm resize-none transition-colors"
                            />
                            <p className="mt-2 text-xs text-gray-400 dark:text-gray-500">
                                Include the full resume text for best results.
                            </p>

                            {/* Sample resume buttons */}
                            <div className="mt-3 flex flex-wrap items-center gap-2">
                                <span className="text-xs font-medium text-gray-400 dark:text-gray-500">
                                    Try a sample:
                                </span>
                                {SAMPLE_RESUMES.map((sample) => (
                                    <button
                                        key={sample.label}
                                        type="button"
                                        onClick={() => setText(sample.text)}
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

            {/* Actions — matches FlowBuilderPage pattern */}
            <div className="w-full max-w-lg mt-6 flex items-center justify-between">
                <button
                    onClick={() => navigate('/resumes')}
                    className="inline-flex items-center gap-2 px-4 py-2.5 text-sm font-medium text-gray-700 dark:text-gray-300 bg-white dark:bg-gray-800 border border-gray-300 dark:border-gray-600 rounded-xl hover:bg-gray-50 dark:hover:bg-gray-700 transition-colors"
                >
                    <ArrowLeft className="w-4 h-4" />
                    Back
                </button>
                {activeTab === 'paste' && (
                    <button
                        onClick={handleTextSubmit}
                        className="inline-flex items-center gap-2 px-6 py-2.5 text-sm font-semibold text-white bg-gray-900 dark:bg-white dark:text-gray-900 rounded-xl hover:bg-gray-800 dark:hover:bg-gray-100 transition-colors shadow-sm"
                    >
                        Analyze Resume
                        <ArrowRight className="w-4 h-4" />
                    </button>
                )}
            </div>
        </div>
    );
};

export default UploadPage;
