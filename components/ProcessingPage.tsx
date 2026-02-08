import { AlertTriangle, ArrowLeft, CheckCircle2, FileText, Sparkles } from 'lucide-react';
import React, { useEffect, useRef, useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { v4 as uuidv4 } from 'uuid';
import { useAuth } from '../context/AuthContext';
import { createRoot } from '../services/branchService';
import { extractRawText } from '../services/rawTextService';
import { parseStructuredResume, type StructuredResumeResponse } from '../services/structuredResumeService';
import type { ResumeData } from '../types';
import ActivityFeed, { ActivityStep } from './ActivityFeed';

/**
 * Converts structured resume AI output into the existing ResumeData schema
 * used by Firestore and the editor.
 *
 * Maps structured blocks to the simpler Schema.org-aligned types that the
 * rest of the app expects. This is a lossy conversion — the full structured
 * response should be preserved separately for future use.
 */
function buildResumeData(
    structured: StructuredResumeResponse,
    fileName?: string,
    detectedName?: string
): ResumeData {
    return {
        '@context': 'https://schema.org',
        '@type': 'Person',
        id: uuidv4(),
        person: {
            '@type': 'Person',
            name: structured.about?.name || fileName?.replace(/\.[^.]+$/, '') || detectedName || 'Unknown',
            email: (structured.contactPoints ?? []).find(c => c.contactType === 'email')?.email ?? null,
            telephone: (structured.contactPoints ?? []).find(c => c.contactType === 'phone')?.telephone ?? null,
            url: (structured.socialProfiles ?? [])[0]?.url ?? null,
            address: structured.address ? {
                '@type': 'PostalAddress',
                addressLocality: structured.address.addressLocality ?? null,
                addressRegion: structured.address.addressRegion ?? null,
                addressCountry: structured.address.addressCountry ?? null,
            } : null,
            sameAs: (structured.socialProfiles ?? []).map(p => p.url),
            summary: structured.about?.description ?? null,
        },
        workExperience: (structured.workExperience ?? []).map(job => ({
            '@type': 'EmployeeRole' as const,
            roleName: job.roleName ?? 'Unknown Role',
            startDate: job.startDate ?? '',
            endDate: job.endDate ?? null,
            worksFor: {
                '@type': 'Organization' as const,
                name: job.memberOf?.name ?? 'Unknown Organization',
                url: job.memberOf?.url ?? null,
                location: job.memberOf?.location ? {
                    '@type': 'Place' as const,
                    address: job.memberOf.location.address ? {
                        '@type': 'PostalAddress' as const,
                        addressLocality: job.memberOf.location.address.addressLocality ?? null,
                        addressRegion: job.memberOf.location.address.addressRegion ?? null,
                        addressCountry: job.memberOf.location.address.addressCountry ?? null,
                    } : null,
                } : null,
            },
            description: job.description ?? null,
            responsibilities: job.responsibilities ?? [],
            keywords: job.keywords ?? [],
            employmentType: job.employmentType ?? null,
            workLocationType: job.workLocationType ?? null,
        })),
        education: (structured.education ?? []).map(edu => ({
            institution: edu.recognizedBy?.name ?? 'Unknown Institution',
            degree: edu.credentialCategory ?? null,
            field: edu.about ?? null,
            graduationDate: edu.dateCreated ?? null,
        })),
        skills: (structured.skills ?? []).map(s => s.name),
        certifications: (structured.certifications ?? []).map(c => c.name),
        warnings: structured.warnings ?? [],
    };
}

/**
 * Builds a human-readable markdown document from structured resume blocks.
 *
 * Follows the layout defined in structured_resume.md — sections appear
 * in standard resume order with proper markdown headings and formatting.
 */
function buildMarkdown(structured: StructuredResumeResponse): string {
    const lines: string[] = [];

    // Header — person identity
    const a = structured.about ?? { name: 'Unknown', jobTitle: '', description: '' };
    lines.push(`# ${a.name || 'Unknown'}`);
    if (a.jobTitle) lines.push(`**${a.jobTitle}**`);
    if (a.description) {
        lines.push('');
        lines.push(a.description);
    }

    // Contact info
    const contactParts: string[] = [];
    for (const cp of structured.contactPoints ?? []) {
        if (cp.contactType === 'email' && cp.email) contactParts.push(cp.email);
        if (cp.contactType === 'phone' && cp.telephone) contactParts.push(cp.telephone);
    }
    if (structured.address) {
        const addr = structured.address;
        const loc = [addr.addressLocality, addr.addressRegion, addr.addressCountry]
            .filter(Boolean).join(', ');
        if (loc) contactParts.push(loc);
    }
    if (contactParts.length > 0) {
        lines.push('');
        lines.push(contactParts.join(' | '));
    }

    // Social profiles
    if ((structured.socialProfiles ?? []).length > 0) {
        const profileLinks = (structured.socialProfiles ?? [])
            .map(p => `[${p.platform ?? 'Link'}](${p.url})`)
            .join(' · ');
        lines.push(profileLinks);
    }

    // Work Experience
    if ((structured.workExperience ?? []).length > 0) {
        lines.push('');
        lines.push('## Experience');
        for (const job of structured.workExperience ?? []) {
            lines.push('');
            lines.push(`### ${job.roleName ?? 'Role'} — ${job.memberOf?.name ?? 'Organization'}`);
            const dateRange = job.endDate ? `${job.startDate ?? ''} – ${job.endDate}` : `${job.startDate ?? ''} – Present`;
            if (dateRange.trim()) lines.push(`*${dateRange}*`);
            if (job.description) lines.push(job.description);
            for (const bullet of [...(job.responsibilities ?? []), ...(job.achievements ?? [])]) {
                lines.push(`- ${bullet}`);
            }
        }
    }

    // Education
    if ((structured.education ?? []).length > 0) {
        lines.push('');
        lines.push('## Education');
        for (const edu of structured.education ?? []) {
            lines.push('');
            const degreeLine = [edu.credentialCategory, edu.about].filter(Boolean).join(' in ');
            lines.push(`### ${degreeLine || edu.name || 'Degree'} — ${edu.recognizedBy?.name ?? 'Institution'}`);
            if (edu.dateCreated) lines.push(`*${edu.dateCreated}*`);
            if (edu.gpa) lines.push(`GPA: ${edu.gpa}`);
            if (edu.honors) lines.push(`Honors: ${edu.honors}`);
        }
    }

    // Skills
    if ((structured.skills ?? []).length > 0) {
        lines.push('');
        lines.push('## Skills');
        // Group by category
        const byCategory = new Map<string, string[]>();
        for (const skill of structured.skills ?? []) {
            const cat = skill.termCode || 'Other';
            if (!byCategory.has(cat)) byCategory.set(cat, []);
            byCategory.get(cat)!.push(skill.name);
        }
        for (const [category, skills] of byCategory) {
            lines.push(`**${category}:** ${skills.join(', ')}`);
        }
    }

    // Certifications
    if ((structured.certifications ?? []).length > 0) {
        lines.push('');
        lines.push('## Certifications');
        for (const cert of structured.certifications ?? []) {
            const parts = [cert.name];
            if (cert.recognizedBy?.name) parts.push(`(${cert.recognizedBy.name})`);
            if (cert.validFrom) parts.push(`— ${cert.validFrom}`);
            lines.push(`- ${parts.join(' ')}`);
        }
    }

    // Projects
    if ((structured.projects ?? []).length > 0) {
        lines.push('');
        lines.push('## Projects');
        for (const project of structured.projects ?? []) {
            lines.push('');
            lines.push(`### ${project.name}`);
            if (project.description) lines.push(project.description);
            if (project.url) lines.push(`[Link](${project.url})`);
        }
    }

    // Volunteering
    if ((structured.volunteering ?? []).length > 0) {
        lines.push('');
        lines.push('## Volunteering');
        for (const vol of structured.volunteering ?? []) {
            lines.push('');
            lines.push(`### ${vol.roleName ?? 'Role'} — ${vol.memberOf?.name ?? 'Organization'}`);
            for (const bullet of [...(vol.responsibilities ?? []), ...(vol.achievements ?? [])]) {
                lines.push(`- ${bullet}`);
            }
        }
    }

    // Awards
    if ((structured.awards ?? []).length > 0) {
        lines.push('');
        lines.push('## Awards');
        for (const award of structured.awards ?? []) {
            const parts = [award.name];
            if (award.awardedBy?.name) parts.push(`— ${award.awardedBy.name}`);
            if (award.dateAwarded) parts.push(`(${award.dateAwarded})`);
            lines.push(`- ${parts.join(' ')}`);
        }
    }

    // Languages
    if ((structured.languages ?? []).length > 0) {
        lines.push('');
        lines.push('## Languages');
        for (const lang of structured.languages ?? []) {
            lines.push(`- ${lang.language ?? 'Unknown'}: ${lang.proficiency ?? 'Unspecified'}${lang.isNative ? ' (native)' : ''}`);
        }
    }

    // Publications
    if ((structured.publications ?? []).length > 0) {
        lines.push('');
        lines.push('## Publications');
        for (const pub of structured.publications ?? []) {
            const parts = [pub.headline];
            if (pub.publisher?.name) parts.push(`— ${pub.publisher.name}`);
            if (pub.datePublished) parts.push(`(${pub.datePublished})`);
            lines.push(`- ${parts.join(' ')}`);
        }
    }

    lines.push('');
    return lines.join('\n');
}

/** Shape of the route state passed from UploadPage. */
interface ProcessingState {
    data: string;       // base64 file content or raw text
    mimeType: string;   // e.g. "application/pdf" or "text/plain"
    fileName?: string;  // original file name (for display)
    fileSize?: number;  // original file size in bytes
}

/**
 * Full-page processing experience shown after a user uploads or pastes a resume.
 * Runs raw text extraction via the server prompt template, assigns line numbers
 * client-side, saves the resume base to Firestore, then navigates to the editor.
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

    /** Marks the last activity step as errored with the given detail message. */
    const markLastStepError = (prev: ActivityStep[], detail: string): ActivityStep[] => {
        const updated = [...prev];
        const last = updated[updated.length - 1];
        if (last) {
            last.status = 'error';
            last.detail = detail;
        }
        return updated;
    };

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
            { id: '2', label: 'Extracting and sanitizing text', status: 'active' },
        ]);

        // Step 2: Extract raw text via server prompt template
        const rawTextResult = await extractRawText(
            input.data,
            input.mimeType,
            input.fileName
        );

        if (rawTextResult.ok === false) {
            const msg = rawTextResult.error.message;
            console.error('Raw text extraction failed:', rawTextResult.error);
            setError(msg);
            setSteps(prev => markLastStepError(prev, msg));
            return;
        }
        const rawTextSnapshot = rawTextResult.value;

        const detectedName = rawTextSnapshot.contentType === 'resume'
            ? 'Resume'
            : rawTextSnapshot.contentType === 'cover_letter'
                ? 'Cover Letter'
                : rawTextSnapshot.contentType === 'curriculum_vitae'
                    ? 'CV'
                    : 'Document';

        setResumeName(detectedName);

        setSteps(prev => [
            ...prev.slice(0, 1),
            {
                id: '2',
                label: 'Text extraction complete',
                status: 'complete',
                timestamp: new Date().toLocaleTimeString(),
                detail: `${rawTextSnapshot.lineCount} lines extracted`,
            },
            { id: '3', label: 'Structuring resume data', status: 'active' },
        ]);

        // Step 3: Parse raw lines into structured JSON Resume Language
        const structuredResult = await parseStructuredResume(rawTextSnapshot);

        if (structuredResult.ok === false) {
            const msg = structuredResult.error.message;
            console.error('Structured parsing failed:', structuredResult.error);
            setError(msg);
            setSteps(prev => markLastStepError(prev, msg));
            return;
        }
        const structuredResume = structuredResult.value;

        setSteps(prev => [
            ...prev.slice(0, 2),
            {
                id: '3',
                label: 'Resume structured',
                status: 'complete',
                timestamp: new Date().toLocaleTimeString(),
                detail: `${structuredResume.workExperience.length} jobs, ${structuredResume.education.length} education, ${structuredResume.skills.length} skills`,
            },
            { id: '4', label: 'Rendering markdown', status: 'active' },
        ]);

        // Step 4: Build ResumeData and markdown from structured blocks
        const resumeData = buildResumeData(structuredResume, input.fileName, detectedName);
        const markdown = buildMarkdown(structuredResume);

        await delay(300);

        setSteps(prev => [
            ...prev.slice(0, 3),
            {
                id: '4',
                label: 'Markdown rendered',
                status: 'complete',
                timestamp: new Date().toLocaleTimeString(),
                detail: `${structuredResume.sections.length} sections`,
            },
            { id: '5', label: 'Saving to your library', status: 'active' },
        ]);

        // Step 5: Save to Firestore (branchService still uses T | null pattern)
        const uid = currentUser?.uid || 'anonymous';

        const node = await createRoot(
            uid,
            resumeData,
            markdown,
            'main',
            {},
            rawTextSnapshot,
            {
                resumeTitle: rawTextSnapshot.resumeTitle,
                description: rawTextSnapshot.resumeDescription,
                createdFor: rawTextSnapshot.targetOrganization
                    ? { organization: rawTextSnapshot.targetOrganization }
                    : undefined,
            },
        );

        if (!node) {
            const saveError = 'Failed to save resume to Firestore';
            setError(saveError);
            setSteps(prev => markLastStepError(prev, saveError));
            return;
        }

        setSteps(prev => [
            ...prev.slice(0, 4),
            { id: '5', label: 'Saved to library', status: 'complete', timestamp: new Date().toLocaleTimeString() },
            { id: '6', label: 'Opening editor', status: 'complete', timestamp: new Date().toLocaleTimeString() },
        ]);

        // Brief pause so the user sees the final success state
        await delay(1200);

        navigate(`/resumes/${node.id}`, { replace: true });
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
