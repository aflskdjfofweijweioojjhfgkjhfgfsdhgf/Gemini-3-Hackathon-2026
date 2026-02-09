import { getAI, getGenerativeModel, getTemplateGenerativeModel, GoogleAIBackend } from 'firebase/ai';
import { getApp } from 'firebase/app';
import { Err, Ok, type Result } from '../result';
import { assertCooldown, markCooldownUsed } from './geminiCooldown';

// ============================================================
// Structured Job Posting Response — mirrors StructuredResumeResponse
// ============================================================

/**
 * Company identity block — the job posting's "about" section.
 * Maps to PersonIdentityBlock in the resume schema.
 */
export interface JobCompanyBlock {
    /** Company or employer name. */
    name: string;
    /** Company description or "about us" blurb. */
    description: string | null;
    /** Industry classification (e.g. "SaaS", "Healthcare"). */
    industry: string | null;
    /** Approximate company size (e.g. "500-1000", "startup"). */
    size: string | null;
    /** Primary office location for this posting. */
    location: {
        addressLocality: string;
        addressRegion?: string | null;
        addressCountry?: string | null;
    } | null;
    /** Department within the company. */
    department: string | null;
    /** Specific team within the department. */
    team: string | null;
    /** Company website URL. */
    website: string | null;
    /** Company values or culture statements. */
    values: string[];
}

/**
 * Job metadata — title, employment type, seniority, location policy.
 * No resume equivalent — unique to job postings.
 */
export interface JobMetaBlock {
    /** The job title as displayed in the posting. */
    jobTitle: string;
    /** Employment type classification. */
    employmentType: 'full-time' | 'part-time' | 'contract' | 'internship' | 'temporary' | 'freelance' | 'unknown';
    /** Seniority level of the role. */
    seniorityLevel: 'intern' | 'entry' | 'mid' | 'senior' | 'lead' | 'principal' | 'director' | 'vp' | 'c-level' | 'unknown';
    /** Work location policy. */
    locationPolicy: 'remote' | 'hybrid' | 'onsite' | 'unknown';
    /** Experience range as stated (e.g. "3-5 years"). */
    experienceRange: string | null;
    /** When the job was posted (ISO date or raw text). */
    postingDate: string | null;
    /** Application deadline. */
    closingDate: string | null;
    /** Internal or external job ID/requisition number. */
    jobId: string | null;
    /** The original posting URL. */
    postingUrl: string | null;
}

/**
 * Compensation details extracted from the posting.
 * No resume equivalent — unique to job postings.
 */
export interface JobCompensationBlock {
    /** Minimum salary as extracted (e.g. "$120,000"). */
    salaryMin: string | null;
    /** Maximum salary as extracted (e.g. "$180,000"). */
    salaryMax: string | null;
    /** ISO 4217 currency code (e.g. "USD"). */
    currency: string | null;
    /** Pay period classification. */
    period: 'hourly' | 'daily' | 'weekly' | 'monthly' | 'annually' | null;
    /** Additional compensation notes (equity, bonus, etc.). */
    notes: string | null;
}

/**
 * A required/preferred experience area from the job posting.
 * Maps to WorkExperienceBlock in the resume schema.
 */
export interface JobExperienceBlock {
    /** The experience area or role type required. */
    roleName: string;
    /** Additional context or detail about the requirement. */
    description: string | null;
    /** Years of experience required (e.g. "3+", "5-7"). */
    experienceYears: string | null;
    /** Whether this is required or preferred. */
    requirementLevel: 'required' | 'preferred';
    /** Keywords associated with this experience requirement. */
    keywords: string[];
    /** Exact text from the posting for traceability. */
    sourceText: string;
}

/**
 * An education requirement from the job posting.
 * Maps to EducationBlock in the resume schema.
 */
export interface JobEducationBlock {
    /** Credential type (e.g. "Bachelor's degree", "PhD"). */
    credentialCategory: string;
    /** Education level classification. */
    educationalLevel: string | null;
    /** Required field of study. */
    name: string | null;
    /** Whether this is required or preferred. */
    requirementLevel: 'required' | 'preferred';
    /** Exact text from the posting for traceability. */
    sourceText: string;
}

/**
 * A skill requirement from the job posting.
 * Maps to SkillBlock in the resume schema.
 */
export interface JobSkillBlock {
    /** Name of the required/preferred skill. */
    name: string;
    /** Skill classification matching the resume termCode taxonomy. */
    termCode: 'technical' | 'soft' | 'tool' | 'framework' | 'language' | 'methodology' | 'other';
    /** Required proficiency level if stated. */
    proficiencyLevel: string | null;
    /** Whether this is required or preferred. */
    requirementLevel: 'required' | 'preferred';
    /** Exact text from the posting for traceability. */
    sourceText: string;
}

/**
 * A certification requirement from the job posting.
 * Maps to CertificationBlock in the resume schema.
 */
export interface JobCertificationBlock {
    /** Name of the required/preferred certification. */
    name: string;
    /** Issuing organization if mentioned. */
    issuingOrg: string | null;
    /** Whether this is required or preferred. */
    requirementLevel: 'required' | 'preferred';
    /** Exact text from the posting for traceability. */
    sourceText: string;
}

/**
 * A project/portfolio expectation from the job posting.
 * Maps to ProjectBlock in the resume schema.
 */
export interface JobProjectBlock {
    /** Name or type of project expected. */
    name: string;
    /** Description of the project expectation. */
    description: string | null;
    /** Whether this is required or preferred. */
    requirementLevel: 'required' | 'preferred';
    /** Exact text from the posting for traceability. */
    sourceText: string;
}

/**
 * A language requirement from the job posting.
 * Maps to LanguageProficiencyBlock in the resume schema.
 */
export interface JobLanguageBlock {
    /** The language required. */
    language: string;
    /** Required proficiency level. */
    proficiency: string | null;
    /** Whether this is required or preferred. */
    requirementLevel: 'required' | 'preferred';
    /** Exact text from the posting for traceability. */
    sourceText: string;
}

/**
 * Section header tracking for traceability.
 * Maps to SectionBlock in the resume schema.
 */
export interface JobSectionBlock {
    /** Original heading text from the posting. */
    sectionName: string;
    /** Normalized section type for mapping. */
    sectionType: 'about' | 'requirements' | 'preferred' | 'responsibilities' | 'skills' | 'education' | 'benefits' | 'compensation' | 'application' | 'equal_opportunity' | 'other';
}

/**
 * Application submission details.
 * No resume equivalent — unique to job postings.
 */
export interface JobApplicationInfo {
    /** Direct application URL. */
    url: string | null;
    /** Application instructions text. */
    instructions: string | null;
    /** Contact email for applications. */
    contactEmail: string | null;
    /** Contact person name. */
    contactName: string | null;
}

/**
 * Extraction metadata for provenance tracking.
 */
export interface JobExtractionMetadata {
    /** Line count from the raw extraction. */
    lineCount: number | null;
    /** When the extraction was performed (ISO 8601). */
    extractedAt: string;
    /** Source URL of the job posting. */
    postingUrl: string | null;
}

/**
 * Complete structured response from the `structured-job-post-parsing` template.
 *
 * Mirrors {@link StructuredResumeResponse} — each block type has a direct
 * counterpart in the resume schema, enabling the flow graph to connect
 * resume blocks to job posting blocks using a shared vocabulary.
 */
export interface StructuredJobPostingResponse {
    /** Company identity — mirrors PersonIdentityBlock. */
    about: JobCompanyBlock;
    /** Job metadata (title, seniority, location policy). */
    jobMeta: JobMetaBlock;
    /** Compensation details. */
    compensation: JobCompensationBlock | null;
    /** Required/preferred experience — mirrors WorkExperienceBlock[]. */
    workExperience: JobExperienceBlock[];
    /** Education requirements — mirrors EducationBlock[]. */
    education: JobEducationBlock[];
    /** Required/preferred skills — mirrors SkillBlock[]. */
    skills: JobSkillBlock[];
    /** Required certifications — mirrors CertificationBlock[]. */
    certifications: JobCertificationBlock[];
    /** Project/portfolio expectations — mirrors ProjectBlock[]. */
    projects: JobProjectBlock[];
    /** Language requirements — mirrors LanguageProficiencyBlock[]. */
    languages: JobLanguageBlock[];
    /** Role responsibilities (job-posting-specific). */
    responsibilities: string[];
    /** Benefits and perks (job-posting-specific). */
    benefits: string[];
    /** Application submission details. */
    applicationInfo: JobApplicationInfo | null;
    /** Equal opportunity statement. */
    equalOpportunity: string | null;
    /** Section headers for traceability. */
    sections: JobSectionBlock[];
    /** Extraction metadata. */
    metadata: JobExtractionMetadata;
    /** Warnings generated during parsing. */
    warnings: string[];
}

// ============================================================
// Raw extraction response — from job_posting_extraction template
// ============================================================

/**
 * Response shape from the `job-posting-extraction` server prompt template (Step 0).
 * Contains the raw, flat extraction before structured parsing.
 */
export interface JobPostingExtractionResponse {
    success: boolean;
    error: string | null;
    jobTitle: string;
    company: string;
    location: string | null;
    rawText: string;
    rawLines: string[];
    lineCount: number;
}

// ============================================================
// Service Functions
// ============================================================

/**
 * Calls the `job-posting-extraction` server prompt template via Firebase AI Logic.
 *
 * Uses the URL context tool to fetch the page at the given URL, then extracts
 * every detail from the job posting into a flat JSON structure.
 *
 * IMPORTANT: This function configures the `urlContext` tool on the model instance
 * because the template itself cannot enable tools — they must be set on the
 * GenerativeModel.
 *
 * @param jobUrl - The full URL of the job posting to extract
 * @returns `Ok(JobPostingExtractionResponse)` on success, `Err(Error)` on failure
 */
export async function extractJobPosting(
    jobUrl: string
): Promise<Result<JobPostingExtractionResponse>> {
    try {
        const app = getApp();
        const ai = getAI(app, { backend: new GoogleAIBackend() });

        // Use getGenerativeModel (not template) so we can enable urlContext tool.
        // The template name is passed as the prompt text instead.
        const model = getGenerativeModel(ai, {
            model: 'gemini-2.5-flash',
            tools: [{ urlContext: {} } as any],
        });

        assertCooldown('extractJobPosting');
        console.log(`[jobPostingService] Extracting job posting from URL: ${jobUrl}`);

        const result = await model.generateContent(
            `Parse the job posting at the following URL. Extract every detail ` +
            `line by line — do not miss anything. Return the structured JSON as specified.\n\n` +
            `Job posting URL: ${jobUrl}`
        );

        markCooldownUsed('extractJobPosting');
        let responseText = result.response.text();
        if (!responseText) {
            return Err(new Error('[jobPostingService] Empty response from job posting extraction'));
        }

        // Strip markdown code fences if present
        responseText = responseText.trim();
        if (responseText.startsWith('```')) {
            responseText = responseText.replace(/^```(?:json)?\s*\n?/, '').replace(/\n?```\s*$/, '');
        }

        const parsed = JSON.parse(responseText) as JobPostingExtractionResponse;

        if (!parsed.success) {
            return Err(new Error(`[jobPostingService] Extraction failed: ${parsed.error ?? 'Unknown error'}`));
        }

        console.log(
            `[jobPostingService] Extraction complete. ${parsed.lineCount} lines, ` +
            `jobTitle="${parsed.jobTitle}", company="${parsed.company}"`
        );

        return Ok(parsed);
    } catch (e) {
        const msg = e instanceof Error ? e.message : String(e);

        // Gemini blocks responses containing copyrighted content (RECITATION).
        // Surface a user-friendly message that suggests paste mode instead.
        if (msg.includes('RECITATION')) {
            return Err(new Error(
                'This page couldn\'t be extracted because it contains protected content. ' +
                'Try using "Paste Text" mode instead — copy the job posting text from the page and paste it directly.'
            ));
        }

        return Err(e instanceof Error ? e : new Error(msg));
    }
}

/**
 * Calls the `structured-job-post-parsing` server prompt template via Firebase AI Logic.
 *
 * Takes the raw text from Step 0 (job posting extraction) and restructures it
 * into structured JSON using the same block types as resume parsing. This
 * creates the mirror representation that enables the flow graph to connect
 * resume and job posting blocks.
 *
 * @param rawText - The sanitized raw text from the job posting extraction
 * @param jobUrl - Optional original URL for metadata
 * @param lineCount - Optional line count from extraction
 * @returns `Ok(StructuredJobPostingResponse)` on success, `Err(Error)` on failure
 */
export async function parseStructuredJobPosting(
    rawText: string,
    jobUrl?: string,
    lineCount?: number,
): Promise<Result<StructuredJobPostingResponse>> {
    try {
        const app = getApp();
        const ai = getAI(app, { backend: new GoogleAIBackend() });
        const model = getTemplateGenerativeModel(ai);

        assertCooldown('parseStructuredJobPosting');
        console.log(
            `[jobPostingService] Parsing job posting into structured blocks. ` +
            `${lineCount ?? '?'} lines, url=${jobUrl ?? '(none)'}`
        );

        const result = await model.generateContent('structured-job-post-parsing', {
            rawText,
            ...(jobUrl ? { jobUrl } : {}),
            ...(lineCount != null ? { lineCount } : {}),
        });

        markCooldownUsed('parseStructuredJobPosting');
        let responseText = result.response.text();
        if (!responseText) {
            return Err(new Error('[jobPostingService] Empty response from structured-job-post-parsing template'));
        }

        // Strip markdown code fences if the model wraps the JSON
        responseText = responseText.trim();
        if (responseText.startsWith('```')) {
            responseText = responseText.replace(/^```(?:json)?\s*\n?/, '').replace(/\n?```\s*$/, '');
        }

        const parsed = JSON.parse(responseText) as StructuredJobPostingResponse;

        console.log(
            `[jobPostingService] Parsing complete. ` +
            `${parsed.workExperience.length} experience reqs, ` +
            `${parsed.skills.length} skills, ` +
            `${parsed.education.length} education reqs, ` +
            `${parsed.certifications.length} certifications, ` +
            `${parsed.responsibilities.length} responsibilities`
        );

        return Ok(parsed);
    } catch (e) {
        return Err(e instanceof Error ? e : new Error(String(e)));
    }
}

/**
 * Convenience function that runs the full two-step job posting pipeline:
 * Step 0 (extraction) → Step 1 (structured parsing).
 *
 * @param jobUrl - The URL of the job posting
 * @returns `Ok(StructuredJobPostingResponse)` on success, `Err(Error)` on failure
 */
export async function extractAndParseJobPosting(
    jobUrl: string
): Promise<Result<StructuredJobPostingResponse>> {
    // Step 0: Extract raw text from URL
    const extractionResult = await extractJobPosting(jobUrl);
    if (!extractionResult.ok) {
        return Err((extractionResult as { ok: false; error: Error }).error);
    }

    const extraction = extractionResult.value;

    // Step 1: Parse into structured blocks
    return parseStructuredJobPosting(
        extraction.rawText,
        jobUrl,
        extraction.lineCount,
    );
}

/**
 * Parses pasted job posting text directly into structured blocks.
 * Skips Step 0 (extraction) since the raw text is already available.
 *
 * @param rawText - The pasted job posting text
 * @returns `Ok(StructuredJobPostingResponse)` on success, `Err(Error)` on failure
 */
export async function parseRawJobPostingText(
    rawText: string
): Promise<Result<StructuredJobPostingResponse>> {
    const lineCount = rawText.split('\n').length;
    return parseStructuredJobPosting(rawText, undefined, lineCount);
}
