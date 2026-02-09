/**
 * Maps a `StructuredResumeResponse` (AI extraction schema) to a `ResumeData`
 * (Schema.org based Zod schema used for persistence in ResumeNode).
 *
 * This is a **lossy** transform — enriched metadata like `bulletMeta`,
 * `sourceLines`, `proficiencyLevel`, and per-bullet classifications are
 * dropped because `ResumeData` doesn't carry them. The structured response
 * is still stored on the FlowDoc for reference.
 *
 * @module resumeMapper
 */

import { v4 as uuidv4 } from 'uuid';
import type { ResumeData } from '../types';
import type { StructuredResumeResponse } from './structuredResumeService';

/**
 * Converts a `StructuredResumeResponse` into a `ResumeData` object suitable
 * for persisting in a `ResumeNode.data` field.
 *
 * @param structured - The AI-generated structured resume response
 * @returns A valid `ResumeData` object ready for Zod validation & Firestore
 *
 * @example
 * ```ts
 * const resumeData = mapStructuredToResumeData(optimizedResponse);
 * const node: ResumeNode = { ...baseNode, data: resumeData };
 * await saveNode(node);
 * ```
 */
export function mapStructuredToResumeData(
    structured: StructuredResumeResponse,
): ResumeData {
    const now = new Date().toISOString();

    // --- Person ---
    const emailContact = structured.contactPoints.find(c => c.contactType === 'email');
    const phoneContact = structured.contactPoints.find(c => c.contactType === 'phone');
    const websiteContact = structured.contactPoints.find(c => c.contactType === 'website');
    const socialUrls = structured.socialProfiles
        .map(p => p.url)
        .filter(Boolean);

    // --- Work Experience ---
    const workExperience = (structured.workExperience ?? []).map(w => ({
        '@type': 'EmployeeRole' as const,
        roleName: w.roleName,
        startDate: w.startDate ?? null,
        endDate: w.endDate ?? null,
        worksFor: {
            '@type': 'Organization' as const,
            name: w.memberOf.name,
            url: w.memberOf.url ?? null,
            location: w.memberOf.location ? {
                '@type': 'Place' as const,
                address: w.memberOf.location.address ? {
                    '@type': 'PostalAddress' as const,
                    addressLocality: w.memberOf.location.address.addressLocality ?? null,
                    addressRegion: w.memberOf.location.address.addressRegion ?? null,
                    addressCountry: w.memberOf.location.address.addressCountry ?? null,
                } : null,
            } : null,
        },
        description: w.description ?? null,
        responsibilities: [
            ...(w.responsibilities ?? []),
            ...(w.achievements ?? []),
        ],
        keywords: w.keywords ?? [],
        employmentType: w.employmentType ?? null,
        workLocationType: w.workLocationType ?? null,
    }));

    // --- Education ---
    const education = (structured.education ?? []).map(e => ({
        institution: e.recognizedBy.name,
        degree: e.credentialCategory ?? null,
        field: e.name ?? null,
        graduationDate: e.dateCreated ?? e.expectedGraduation ?? null,
    }));

    // --- Skills (flatten to string[]) ---
    const skills = (structured.skills ?? []).map(s => s.name);

    // --- Certifications (flatten to string[]) ---
    const certifications = (structured.certifications ?? []).map(c => {
        const parts = [c.name];
        if (c.recognizedBy?.name) parts.push(`(${c.recognizedBy.name})`);
        return parts.join(' ');
    });

    return {
        '@context': 'https://schema.org',
        '@type': 'Person',
        id: uuidv4(),
        person: {
            '@type': 'Person',
            name: structured.about.name,
            email: emailContact?.email ?? null,
            telephone: phoneContact?.telephone ?? null,
            url: websiteContact?.url ?? null,
            address: structured.address ? {
                '@type': 'PostalAddress',
                addressLocality: structured.address.addressLocality ?? null,
                addressRegion: structured.address.addressRegion ?? null,
                addressCountry: structured.address.addressCountry ?? null,
            } : null,
            sameAs: socialUrls.length > 0 ? socialUrls : null,
            summary: structured.about.description ?? null,
        },
        workExperience,
        education,
        skills,
        certifications,
        warnings: structured.warnings ?? [],
        sourceMetadata: {
            inputType: 'text',
            parsedAt: now,
            parseEngine: 'resume-optimizer',
            parseModel: 'gemini-2.5-flash',
        },
    };
}
