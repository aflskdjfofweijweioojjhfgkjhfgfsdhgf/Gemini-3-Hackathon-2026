import { ArrowLeft, Clipboard, FileText, Wand2 } from 'lucide-react';
import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { SAMPLE_RESUMES } from '../constants/sampleResumes';
import FileDropzone from './FileDropzone';

/**
 * Clean input page focused solely on providing a resume to analyze.
 * Once a file is dropped or text is submitted, navigates to the ProcessingPage
 * which handles AI parsing, progress display, and Firestore persistence.
 */
const UploadPage: React.FC = () => {
    const navigate = useNavigate();
    const [activeTab, setActiveTab] = useState<'upload' | 'paste'>('upload');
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
        <div className="min-h-full -m-4 md:-m-6">
            {/* ── Header bar ────────────────────────────────────── */}
            <div className="bg-white/80 dark:bg-gray-800/80 backdrop-blur-lg border-b border-gray-200/60 dark:border-gray-700/60">
                <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8">
                    <div className="flex items-center justify-between h-12">
                        <div className="flex items-center gap-3 min-w-0">
                            <button
                                onClick={() => navigate('/resumes')}
                                className="p-1 text-gray-400 hover:text-gray-600 dark:hover:text-gray-300 rounded-md hover:bg-gray-100 dark:hover:bg-gray-700 transition-colors shrink-0"
                            >
                                <ArrowLeft className="w-4 h-4" />
                            </button>
                            <h1 className="text-sm font-semibold text-gray-900 dark:text-white truncate">
                                New Resume
                            </h1>
                        </div>
                    </div>
                </div>
            </div>

            {/* ── Content ────────────────────────────────────────── */}
            <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-8">

                <div className="bg-white dark:bg-gray-800 rounded-2xl shadow-sm border border-gray-200 dark:border-gray-700 overflow-hidden">
                    {/* Tabs */}
                    <div className="border-b border-gray-200 dark:border-gray-700 flex">
                        <button
                            onClick={() => setActiveTab('upload')}
                            className={`flex-1 py-4 text-sm font-medium text-center transition-colors ${activeTab === 'upload'
                                ? 'bg-gray-50 dark:bg-gray-700/50 text-gray-900 dark:text-white border-b-2 border-gray-900 dark:border-white'
                                : 'text-gray-500 dark:text-gray-400 hover:text-gray-700 dark:hover:text-gray-300'
                                }`}
                        >
                            <FileText className="w-4 h-4 inline mr-2" />
                            From File
                        </button>
                        <button
                            onClick={() => setActiveTab('paste')}
                            className={`flex-1 py-4 text-sm font-medium text-center transition-colors ${activeTab === 'paste'
                                ? 'bg-gray-50 dark:bg-gray-700/50 text-gray-900 dark:text-white border-b-2 border-gray-900 dark:border-white'
                                : 'text-gray-500 dark:text-gray-400 hover:text-gray-700 dark:hover:text-gray-300'
                                }`}
                        >
                            <Clipboard className="w-4 h-4 inline mr-2" />
                            Paste Text
                        </button>
                    </div>

                    {/* ── "Try a sample" row ─────────────────────── */}
                    <div className="px-6 pt-4 flex flex-wrap items-center gap-2">
                        <span className="text-xs font-medium text-gray-400 dark:text-gray-500 uppercase tracking-wider">
                            Try a sample
                        </span>
                        {SAMPLE_RESUMES.map((sample) => (
                            <button
                                key={sample.label}
                                onClick={() => {
                                    setText(sample.text);
                                    setActiveTab('paste');
                                }}
                                className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-full border border-gray-200 dark:border-gray-600 bg-gray-50 dark:bg-gray-700/50 text-gray-700 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-gray-600/50 hover:border-gray-300 dark:hover:border-gray-500 transition-all duration-200"
                            >
                                <Wand2 className="w-3 h-3" />
                                {sample.emoji} {sample.label}
                            </button>
                        ))}
                    </div>

                    {/* Content */}
                    <div className="p-6">
                        {activeTab === 'upload' ? (
                            <FileDropzone onFileAccepted={handleFileUpload} isLoading={false} />
                        ) : (
                            <div className="flex flex-col min-h-[300px]">
                                <textarea
                                    value={text}
                                    onChange={(e) => setText(e.target.value)}
                                    placeholder="Paste your resume text here..."
                                    className="flex-1 w-full p-4 border border-gray-200 dark:border-gray-700 rounded-md focus:ring-2 focus:ring-gray-900 dark:focus:ring-white focus:border-transparent resize-none font-mono text-sm leading-relaxed text-gray-700 dark:text-gray-200 bg-gray-50 dark:bg-gray-900 placeholder:text-gray-400 dark:placeholder:text-gray-600 mb-4"
                                />
                                <button
                                    onClick={handleTextSubmit}
                                    disabled={!text.trim()}
                                    className="self-end inline-flex items-center justify-center gap-2 bg-gray-900 dark:bg-white text-white dark:text-gray-900 px-6 py-2.5 rounded-md hover:bg-gray-800 dark:hover:bg-gray-100 transition-all duration-200 disabled:opacity-50 disabled:cursor-not-allowed shadow-sm font-medium text-sm"
                                >
                                    <Clipboard className="w-4 h-4" />
                                    Analyze Text
                                </button>
                            </div>
                        )}
                    </div>
                </div>
            </div>
        </div>
    );
};

export default UploadPage;
