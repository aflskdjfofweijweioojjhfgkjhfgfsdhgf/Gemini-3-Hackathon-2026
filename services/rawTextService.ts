import { getAI, getTemplateGenerativeModel, GoogleAIBackend } from 'firebase/ai';
import { getApp } from 'firebase/app';
import { Err, Ok, type Result } from '../result';
import type { NumberedLine, RawTextSnapshot } from '../types';
import { assertCooldown, markCooldownUsed } from './geminiCooldown';

/**
 * Calls the `raw-text-extraction` server prompt template via Firebase AI Logic.
 *
 * Streams the response from Gemini, then assigns 1-based line numbers
 * client-side and returns the complete {@link RawTextSnapshot} ready for
 * Firestore persistence.
 *
 * @param data - Base64 file content or raw text
 * @param mimeType - MIME type of the input (e.g. "application/pdf", "text/plain")
 * @param fileName - Optional original file name for metadata
 * @returns `Ok(RawTextSnapshot)` on success, `Err(Error)` on failure
 */
export async function extractRawText(
    data: string,
    mimeType: string,
    fileName?: string
): Promise<Result<RawTextSnapshot>> {
    try {
        const app = getApp();
        const ai = getAI(app, { backend: new GoogleAIBackend() });
        const model = getTemplateGenerativeModel(ai);

        assertCooldown('extractRawText');
        console.log(`[rawTextService] Extracting raw text. mimeType=${mimeType}, fileName=${fileName ?? '(none)'}`);

        // Call the server prompt template — streaming aggregates to final result
        const result = await model.generateContent('raw-text-extraction', {
            data,
            mimeType,
            ...(fileName ? { fileName } : {}),
        });

        markCooldownUsed('extractRawText');
        const responseText = result.response.text();
        if (!responseText) {
            return Err(new Error('[rawTextService] Empty response from raw-text-extraction template'));
        }

        const parsed = JSON.parse(responseText) as {
            lines: string[];
            lineCount: number;
            rawText: string;
            contentType?: string;
            language?: string;
            resumeTitle?: string;
            resumeDescription?: string;
            targetOrganization?: string;
        };

        // Assign 1-based line numbers client-side
        const numberedLines: NumberedLine[] = parsed.lines.map((content, i) => ({
            lineNumber: i + 1,
            content,
        }));

        const snapshot: RawTextSnapshot = {
            numberedLines,
            lineCount: parsed.lineCount,
            rawText: parsed.rawText,
            contentType: parsed.contentType,
            language: parsed.language,
            resumeTitle: parsed.resumeTitle,
            resumeDescription: parsed.resumeDescription,
            targetOrganization: parsed.targetOrganization,
            extractedAt: new Date().toISOString(),
            sourceMimeType: mimeType,
            ...(fileName != null && { sourceFileName: fileName }),
        };

        console.log(
            `[rawTextService] Extraction complete. ${snapshot.lineCount} lines, ` +
            `contentType=${snapshot.contentType ?? 'unknown'}, language=${snapshot.language ?? 'unknown'}`
        );

        return Ok(snapshot);
    } catch (e) {
        return Err(e instanceof Error ? e : new Error(String(e)));
    }
}
