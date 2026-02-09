import { getAI, getTemplateGenerativeModel, GoogleAIBackend } from 'firebase/ai';
import { getApp } from 'firebase/app';
import { Err, Ok, type Result } from '../result';
import { assertCooldown, markCooldownUsed } from './geminiCooldown';
import type { StructuredJobPostingResponse } from './jobPostingService';
import type { StructuredResumeResponse } from './structuredResumeService';

/**
 * Calls the `resume-optimizer` server prompt template via Firebase AI Logic.
 *
 * Takes structured resume data from one or more source resumes and structured
 * job posting data, then generates a new ATS-optimized resume. The optimizer
 * will reorder, reword, and emphasize content to maximize keyword matches
 * with the job posting — but will never fabricate skills or experience.
 *
 * Accepts either `StructuredResumeResponse[]` or `ResumeData[]` as input —
 * the prompt template handles both formats since the model normalizes the data.
 *
 * @param resumeBlocks - Array of resume data objects (one per source resume)
 * @param jobPostingBlocks - The structured job posting data
 * @returns `Ok(StructuredResumeResponse)` with the optimized resume on success,
 *          `Err(Error)` on failure
 */
export async function optimizeResume(
    resumeBlocks: Record<string, unknown>[],
    jobPostingBlocks: StructuredJobPostingResponse,
): Promise<Result<StructuredResumeResponse>> {
    try {
        const app = getApp();
        const ai = getAI(app, { backend: new GoogleAIBackend() });
        const model = getTemplateGenerativeModel(ai);

        assertCooldown('optimizeResume');
        console.log(
            `[optimizerService] Optimizing resume from ${resumeBlocks.length} source(s) ` +
            `for "${jobPostingBlocks.jobMeta?.jobTitle ?? 'unknown role'}" ` +
            `at "${jobPostingBlocks.about?.name ?? 'unknown company'}"`
        );

        const result = await model.generateContent('resume-optimizer', {
            resumeBlocksJson: JSON.stringify(resumeBlocks),
            jobPostingBlocksJson: JSON.stringify(jobPostingBlocks),
            resumeCount: resumeBlocks.length,
        });

        markCooldownUsed('optimizeResume');
        let responseText = result.response.text();
        if (!responseText) {
            return Err(new Error('[optimizerService] Empty response from resume-optimizer template'));
        }

        // Strip markdown code fences if the model wraps the JSON (common with format: text)
        responseText = responseText.trim();
        if (responseText.startsWith('```')) {
            responseText = responseText.replace(/^```(?:json)?\s*\n?/, '').replace(/\n?```\s*$/, '');
        }

        const parsed = JSON.parse(responseText) as StructuredResumeResponse;

        // Validate basic structure
        if (!parsed.about?.name) {
            return Err(new Error('[optimizerService] Generated resume missing required "about.name" field'));
        }

        console.log(
            `[optimizerService] Optimization complete. ` +
            `${parsed.workExperience?.length ?? 0} jobs, ${parsed.skills?.length ?? 0} skills, ` +
            `${parsed.education?.length ?? 0} education, ${parsed.certifications?.length ?? 0} certifications`
        );

        return Ok(parsed);
    } catch (e) {
        return Err(e instanceof Error ? e : new Error(String(e)));
    }
}
