import { getAI, getGenerativeModel, GoogleAIBackend, SchemaType } from "firebase/ai";
import { getApp } from "firebase/app";
import {
    FOCUS_INSTRUCTIONS,
    PROMPT_TEMPLATES,
    SEVERITY_INSTRUCTIONS,
    VERBOSITY_INSTRUCTIONS
} from '../ai_personas';
import { Err, Ok, type Result } from '../result';
import {
    HighlightType,
    InferredProfile,
    JobFeedback,
    Persona,
    PromptKnobs,
    ResumeData,
    RubricResult
} from '../types';
import { assertCooldown, markCooldownUsed } from './geminiCooldown';

/**
 * Builds the complete prompt with knob substitutions.
 *
 * Replaces `{{SEVERITY_INSTRUCTION}}`, `{{FOCUS_INSTRUCTION}}`, and
 * `{{VERBOSITY_INSTRUCTION}}` placeholders in the persona template
 * with the corresponding knob-selected instructions.
 */
function buildPrompt(persona: Persona, knobs: PromptKnobs): string {
    let prompt = PROMPT_TEMPLATES[persona];

    prompt = prompt.replace('{{SEVERITY_INSTRUCTION}}', SEVERITY_INSTRUCTIONS[knobs.severity]);

    const focusInstructions = knobs.focusAreas
        .map(area => FOCUS_INSTRUCTIONS[area])
        .join(' ');
    prompt = prompt.replace('{{FOCUS_INSTRUCTION}}', focusInstructions || '');

    prompt = prompt.replace('{{VERBOSITY_INSTRUCTION}}', VERBOSITY_INSTRUCTIONS[knobs.verbosity]);

    return prompt;
}

/**
 * Formats resume data into a readable text format for Gemini.
 *
 * Converts the structured ResumeData into a human-readable markdown
 * string that the AI model can analyze effectively.
 */
function formatResumeForAnalysis(data: ResumeData): string {
    let text = `# ${data.person.name}\n\n`;

    if (data.person.email) text += `Email: ${data.person.email}\n`;
    if (data.person.telephone) text += `Phone: ${data.person.telephone}\n`;
    if (data.person.address?.addressLocality) {
        text += `Location: ${data.person.address.addressLocality}`;
        if (data.person.address.addressRegion) text += `, ${data.person.address.addressRegion}`;
        text += '\n';
    }

    if (data.person.summary) {
        text += `\n## Summary\n${data.person.summary}\n`;
    }

    if (data.workExperience.length > 0) {
        text += '\n## Work Experience\n';
        data.workExperience.forEach((job, idx) => {
            text += `\n### Job ${idx + 1}: ${job.roleName} at ${job.worksFor.name}\n`;
            text += `${job.startDate || 'Unknown'} - ${job.endDate || 'Present'}\n`;
            if (job.description) text += `${job.description}\n`;
            if (job.responsibilities.length > 0) {
                text += '\nResponsibilities:\n';
                job.responsibilities.forEach((resp, bIdx) => {
                    text += `- Bullet ${bIdx + 1}: ${resp}\n`;
                });
            }
        });
    }

    if (data.education.length > 0) {
        text += '\n## Education\n';
        data.education.forEach(edu => {
            text += `- ${edu.degree || 'Degree'} in ${edu.field || 'Field'} from ${edu.institution}`;
            if (edu.graduationDate) text += ` (${edu.graduationDate})`;
            text += '\n';
        });
    }

    if (data.skills.length > 0) {
        text += `\n## Skills\n${data.skills.join(', ')}\n`;
    }

    if (data.certifications.length > 0) {
        text += `\n## Certifications\n${data.certifications.join(', ')}\n`;
    }

    return text;
}

/**
 * Analyzes a resume with the specified persona and settings using
 * Firebase AI Logic.
 *
 * Firebase AI Logic proxies the Gemini API call through Firebase's servers,
 * keeping the API key server-side. App Check protects against unauthorized
 * client requests.
 *
 * @param data - The parsed ResumeData to analyze.
 * @param persona - Which AI persona to use (e.g. 'corporate', 'team', 'ats').
 * @param knobs - Severity, focus areas, and verbosity settings.
 * @returns `Ok(RubricResult)` on success, `Err(Error)` on failure
 */
export async function analyzeResume(
    data: ResumeData,
    persona: Persona,
    knobs: PromptKnobs
): Promise<Result<RubricResult>> {
    const app = getApp();
    const ai = getAI(app, { backend: new GoogleAIBackend() });

    const model = getGenerativeModel(ai, {
        model: "gemini-2.5-flash",
        generationConfig: {
            responseMimeType: "application/json",
            responseSchema: {
                type: SchemaType.OBJECT,
                properties: {
                    inferredProfile: {
                        type: SchemaType.OBJECT,
                        properties: {
                            profession: { type: SchemaType.STRING },
                            industry: { type: SchemaType.STRING },
                            level: { type: SchemaType.STRING },
                            sector: { type: SchemaType.STRING }
                        },
                        required: ["profession", "industry", "level", "sector"]
                    },
                    overallScore: { type: SchemaType.NUMBER },
                    overallSummary: { type: SchemaType.STRING },
                    strengths: {
                        type: SchemaType.ARRAY,
                        items: { type: SchemaType.STRING }
                    },
                    improvements: {
                        type: SchemaType.ARRAY,
                        items: { type: SchemaType.STRING }
                    },
                    jobs: {
                        type: SchemaType.ARRAY,
                        items: {
                            type: SchemaType.OBJECT,
                            properties: {
                                jobIndex: { type: SchemaType.NUMBER },
                                companyName: { type: SchemaType.STRING },
                                roleName: { type: SchemaType.STRING },
                                score: { type: SchemaType.NUMBER },
                                summary: { type: SchemaType.STRING },
                                bullets: {
                                    type: SchemaType.ARRAY,
                                    items: {
                                        type: SchemaType.OBJECT,
                                        properties: {
                                            bulletIndex: { type: SchemaType.NUMBER },
                                            originalText: { type: SchemaType.STRING },
                                            score: { type: SchemaType.NUMBER },
                                            feedback: { type: SchemaType.STRING },
                                            highlightType: { type: SchemaType.STRING },
                                            suggestion: { type: SchemaType.STRING }
                                        },
                                        required: ["bulletIndex", "originalText", "score", "feedback", "highlightType"]
                                    }
                                }
                            },
                            required: ["jobIndex", "companyName", "roleName", "score", "summary", "bullets"]
                        }
                    }
                },
                required: ["inferredProfile", "overallScore", "overallSummary", "strengths", "improvements", "jobs"]
            }
        }
    });

    const systemPrompt = buildPrompt(persona, knobs);
    const resumeText = formatResumeForAnalysis(data);

    console.log(`Rubric: Analyzing resume as ${persona}`);

    try {
        assertCooldown('analyzeResume');
        const result = await model.generateContent([
            { text: systemPrompt },
            { text: `\n\nAnalyze this resume and provide structured feedback:\n\n${resumeText}` }
        ]);

        markCooldownUsed('analyzeResume');
        const responseText = result.response.text();
        const parsed = JSON.parse(responseText);

        // Validate and normalize highlight types
        const normalizedJobs: JobFeedback[] = parsed.jobs.map((job: any) => ({
            ...job,
            bullets: job.bullets.map((bullet: any) => ({
                ...bullet,
                highlightType: normalizeHighlightType(bullet.highlightType)
            }))
        }));

        return Ok({
            persona,
            inferredProfile: parsed.inferredProfile as InferredProfile,
            overallScore: parsed.overallScore,
            overallSummary: parsed.overallSummary,
            strengths: parsed.strengths || [],
            improvements: parsed.improvements || [],
            jobs: normalizedJobs,
            analyzedAt: new Date().toISOString()
        });
    } catch (error: any) {
        console.error('Rubric analysis error:', error);
        return Err(new Error(`Failed to analyze resume: ${error.message}`));
    }
}

/**
 * Normalizes highlight type strings to valid enum values.
 *
 * Gemini may return slight variations (e.g. 'strong' vs 'strength'),
 * so this normalizes to a consistent set.
 */
function normalizeHighlightType(value: string): HighlightType {
    const normalized = value.toLowerCase();
    if (normalized === 'strength' || normalized === 'strong') return 'strength';
    if (normalized === 'warning' || normalized === 'warn' || normalized === 'caution') return 'warning';
    return 'critical';
}

/**
 * Default knobs for initial analysis.
 *
 * - `severity: 'balanced'` — honest but fair
 * - `focusAreas: ['impact', 'clarity']` — quantified achievements + readability
 * - `verbosity: 'concise'` — one sentence per bullet
 */
export const DEFAULT_KNOBS: PromptKnobs = {
    severity: 'balanced',
    focusAreas: ['impact', 'clarity'],
    verbosity: 'concise'
};
