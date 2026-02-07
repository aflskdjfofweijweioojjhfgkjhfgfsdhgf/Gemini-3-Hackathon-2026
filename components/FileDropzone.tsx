import { AlertCircle, FileText, UploadCloud } from 'lucide-react';
import React, { useCallback } from 'react';
import { useDropzone } from 'react-dropzone';

interface FileDropzoneProps {
    onFileAccepted: (file: File) => void;
    isLoading?: boolean;
}

const FileDropzone: React.FC<FileDropzoneProps> = ({ onFileAccepted, isLoading = false }) => {
    const onDrop = useCallback((acceptedFiles: File[]) => {
        if (acceptedFiles.length > 0) {
            onFileAccepted(acceptedFiles[0]);
        }
    }, [onFileAccepted]);

    const { getRootProps, getInputProps, isDragActive, isDragReject, fileRejections } = useDropzone({
        onDrop,
        accept: {
            'application/pdf': ['.pdf'],
            'text/plain': ['.txt'],
            'text/markdown': ['.md']
        },
        maxFiles: 1,
        multiple: false,
        disabled: isLoading
    } as any);

    return (
        <div
            {...getRootProps()}
            className={`relative border-2 border-dashed rounded-lg p-12 text-center transition-all duration-200 cursor-pointer h-full flex flex-col items-center justify-center min-h-[300px]
        ${isDragActive
                    ? 'border-gray-900 dark:border-white bg-gray-50 dark:bg-gray-700/50 ring-2 ring-gray-900/10 dark:ring-white/10'
                    : 'border-gray-300 dark:border-gray-700 hover:border-gray-400 dark:hover:border-gray-600 bg-gray-50 dark:bg-gray-800/50'
                }
        ${isDragReject ? 'border-red-500 bg-red-50 dark:bg-red-900/10' : ''}
        ${isLoading ? 'opacity-50 cursor-not-allowed pointer-events-none' : ''}
      `}
        >
            <input {...getInputProps()} />

            <UploadCloud className={`w-8 h-8 mb-3 ${isDragActive ? 'text-gray-900 dark:text-white' : 'text-gray-400 dark:text-gray-500'}`} />

            <h3 className="text-lg font-medium text-gray-900 dark:text-white mb-2">
                {isDragActive ? 'Drop your resume here' : 'Drop or browse for your resume'}
            </h3>

            <p className="text-sm text-gray-500 dark:text-gray-400 max-w-xs mx-auto mb-6">
                Drag & drop a PDF, TXT, or MD file here, or click to select from your computer.
            </p>

            <div className="inline-flex items-center gap-2 text-xs text-gray-400 dark:text-gray-500 uppercase tracking-widest font-medium">
                <FileText className="w-3 h-3" />
                <span>PDF, TXT, MD up to 10MB</span>
            </div>

            {fileRejections.length > 0 && (
                <div className="absolute bottom-4 left-0 right-0 mx-auto w-max max-w-[90%] bg-red-50 dark:bg-red-900/30 text-red-600 dark:text-red-300 px-4 py-2 rounded-md text-sm flex items-center gap-2 shadow-sm border border-red-100 dark:border-red-800">
                    <AlertCircle className="w-4 h-4" />
                    <span>File type not supported or too large.</span>
                </div>
            )}
        </div>
    );
};

export default FileDropzone;
