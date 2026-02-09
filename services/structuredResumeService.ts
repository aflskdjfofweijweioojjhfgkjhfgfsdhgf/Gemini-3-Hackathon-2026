import { getAI, getTemplateGenerativeModel, GoogleAIBackend } from 'firebase/ai';
import { getApp } from 'firebase/app';
import { Err, Ok, type Result } from '../result';
import type { RawTextSnapshot } from '../types';
import { assertCooldown, markCooldownUsed } from './geminiCooldown';

/**
 * Response shape from the `structured-resume-parsing` server prompt template.
 * Mirrors the root structured_resume.json schema — each field corresponds
 * to a block type in `structured_resume_blocks/`.
 */
export interface StructuredResumeResponse {
    about: PersonIdentityBlock;
    address?: PostalAddressBlock;
    contactPoints: ContactPointBlock[];
    socialProfiles: SocialProfileBlock[];
    workExperience: WorkExperienceBlock[];
    education: EducationBlock[];
    volunteering: VolunteeringBlock[];
    certifications: CertificationBlock[];
    skills: SkillBlock[];
    projects: ProjectBlock[];
    awards: AwardBlock[];
    languages: LanguageProficiencyBlock[];
    publications: PublicationBlock[];
    points: ResumePointBlock[];
    sections: SectionBlock[];
    metadata: ExtractionMetadata;
    warnings: string[];
}

// --- Block type interfaces (mirrors JSON schemas) ---

export interface PersonIdentityBlock {
    givenName: string;
    familyName: string;
    name: string;
    additionalName?: string | null;
    honorificPrefix?: string | null;
    honorificSuffix?: string | null;
    jobTitle?: string | null;
    description?: string | null;
    image?: string | null;
    sourceLines: number[];
}

export interface PostalAddressBlock {
    streetAddress?: string | null;
    addressLocality: string;
    addressRegion?: string | null;
    postalCode?: string | null;
    addressCountry?: string | null;
    sourceLines: number[];
}

export interface ContactPointBlock {
    contactType: 'email' | 'phone' | 'fax' | 'website';
    email?: string | null;
    telephone?: string | null;
    faxNumber?: string | null;
    url?: string | null;
    label?: string | null;
    sourceLines: number[];
}

export interface SocialProfileBlock {
    platform: string;
    url: string;
    username?: string | null;
    displayText?: string | null;
    sourceLines: number[];
}

export interface BulletMeta {
    lineNumber: number;
    text: string;
    bulletType: 'responsibility' | 'achievement' | 'metric' | 'context' | 'leadership' | 'collaboration';
    hasQuantifiedMetric: boolean;
    extractedMetric?: string | null;
    actionVerb?: string | null;
}

export interface WorkExperienceBlock {
    roleName: string;
    startDate: string;
    endDate?: string | null;
    description?: string | null;
    memberOf: {
        name: string;
        url?: string | null;
        location?: {
            address?: {
                addressLocality?: string | null;
                addressRegion?: string | null;
                addressCountry?: string | null;
            } | null;
        } | null;
        industry?: string | null;
    };
    employmentType?: string | null;
    workLocationType?: string | null;
    department?: string | null;
    responsibilities: string[];
    achievements: string[];
    keywords: string[];
    bulletMeta: BulletMeta[];
    sourceLines: number[];
}

export interface EducationBlock {
    credentialCategory: string;
    educationalLevel?: string | null;
    name: string;
    about?: string | null;
    minor?: string | null;
    specialization?: string | null;
    recognizedBy: {
        name: string;
        location?: {
            address?: {
                addressLocality?: string | null;
                addressRegion?: string | null;
            } | null;
        } | null;
    };
    startDate?: string | null;
    dateCreated?: string | null;
    expectedGraduation?: string | null;
    gpa?: string | null;
    honors?: string | null;
    relevantCoursework?: string[] | null;
    thesis?: string | null;
    activities?: string[] | null;
    sourceLines: number[];
}

export interface VolunteeringBlock {
    roleName: string;
    startDate?: string | null;
    endDate?: string | null;
    description?: string | null;
    memberOf: {
        name: string;
        url?: string | null;
        cause?: string | null;
    };
    responsibilities: string[];
    achievements: string[];
    bulletMeta: BulletMeta[];
    sourceLines: number[];
}

export interface CertificationBlock {
    name: string;
    recognizedBy: {
        name: string;
        url?: string | null;
    };
    validFrom?: string | null;
    validThrough?: string | null;
    credentialId?: string | null;
    verificationUrl?: string | null;
    sourceLines: number[];
}

export interface SkillBlock {
    name: string;
    termCode: string;
    proficiencyLevel?: string | null;
    yearsOfExperience?: number | null;
    lastUsed?: string | null;
    mentionedInRoles?: number[] | null;
    sourceLines: number[];
}

export interface ProjectBlock {
    name: string;
    description?: string | null;
    url?: string | null;
    startDate?: string | null;
    endDate?: string | null;
    projectType?: string | null;
    role?: string | null;
    keywords: string[];
    bulletMeta: BulletMeta[];
    sourceLines: number[];
}

export interface AwardBlock {
    name: string;
    description?: string | null;
    awardedBy?: { name: string } | null;
    dateAwarded?: string | null;
    sourceLines: number[];
}

export interface LanguageProficiencyBlock {
    language: string;
    languageCode?: string | null;
    proficiency: string;
    isNative: boolean;
    certifications?: string[] | null;
    sourceLines: number[];
}

export interface PublicationBlock {
    headline: string;
    datePublished?: string | null;
    publisher?: { name: string } | null;
    url?: string | null;
    publicationType?: string | null;
    coAuthors?: string[] | null;
    doi?: string | null;
    sourceLines: number[];
}

export interface ResumePointBlock {
    lineNumber: number;
    content: string;
    category: string;
    confidence: number;
    parentBlockType?: string | null;
    parentBlockIndex?: number | null;
}

export interface SectionBlock {
    sectionName: string;
    sectionType: string;
    sourceLineStart: number;
    sourceLineEnd: number;
}

export interface ExtractionMetadata {
    extractedAt: string;
    model: string;
    templateId: string;
    templateVersion: string;
    rawTextLineCount: number;
    classifiedLineCount: number;
    unclassifiedLineCount: number;
    documentLanguage?: string;
    documentContentType?: string;
}

/**
 * Calls the `structured-resume-parsing` server prompt template via Firebase AI Logic.
 *
 * Takes the output of Step 0 (raw text extraction) and restructures it into
 * JSON Resume Language — a fully structured representation where every line
 * is accounted for and grouped into semantic blocks.
 *
 * @param rawTextSnapshot - The complete raw text extraction from Step 0
 * @returns `Ok(StructuredResumeResponse)` on success, `Err(Error)` on failure
 */
export async function parseStructuredResume(
    rawTextSnapshot: RawTextSnapshot
): Promise<Result<StructuredResumeResponse>> {
    try {
        const app = getApp();
        const ai = getAI(app, { backend: new GoogleAIBackend() });
        const model = getTemplateGenerativeModel(ai);

        assertCooldown('parseStructuredResume');
        console.log(
            `[structuredResumeService] Parsing ${rawTextSnapshot.lineCount} lines into structured resume. ` +
            `contentType=${rawTextSnapshot.contentType ?? 'unknown'}, language=${rawTextSnapshot.language ?? 'unknown'}`
        );

        // Serialize numbered lines as JSON string for the template input
        const numberedLinesJson = JSON.stringify(rawTextSnapshot.numberedLines);

        const result = await model.generateContent('structured-resume-parsing', {
            numberedLines: numberedLinesJson,
            lineCount: rawTextSnapshot.lineCount,
            ...(rawTextSnapshot.contentType ? { contentType: rawTextSnapshot.contentType } : {}),
            ...(rawTextSnapshot.language ? { language: rawTextSnapshot.language } : {}),
        });

        markCooldownUsed('parseStructuredResume');
        let responseText = result.response.text();
        if (!responseText) {
            return Err(new Error('[structuredResumeService] Empty response from structured-resume-parsing template'));
        }

        // Strip markdown code fences if the model wraps the JSON (common with format: text)
        responseText = responseText.trim();
        if (responseText.startsWith('```')) {
            responseText = responseText.replace(/^```(?:json)?\s*\n?/, '').replace(/\n?```\s*$/, '');
        }

        const parsed = JSON.parse(responseText) as StructuredResumeResponse;

        // Validate that every line is accounted for in the points array
        const pointLineNumbers = new Set(parsed.points.map(p => p.lineNumber));
        const missingLines: number[] = [];
        for (let i = 1; i <= rawTextSnapshot.lineCount; i++) {
            if (!pointLineNumbers.has(i)) {
                missingLines.push(i);
            }
        }

        if (missingLines.length > 0) {
            console.warn(
                `[structuredResumeService] WARNING: ${missingLines.length} lines not accounted for in points array: ` +
                `[${missingLines.slice(0, 10).join(', ')}${missingLines.length > 10 ? '...' : ''}]`
            );
            parsed.warnings.push(
                `${missingLines.length} input lines were not classified in the points array.`
            );
        }

        console.log(
            `[structuredResumeService] Parsing complete. ` +
            `${parsed.workExperience.length} jobs, ${parsed.education.length} education entries, ` +
            `${parsed.skills.length} skills, ${parsed.certifications.length} certifications, ` +
            `${parsed.points.length}/${rawTextSnapshot.lineCount} lines classified`
        );

        return Ok(parsed);
    } catch (e) {
        return Err(e instanceof Error ? e : new Error(String(e)));
    }
}
