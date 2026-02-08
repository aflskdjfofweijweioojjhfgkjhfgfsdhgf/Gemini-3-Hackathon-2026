import { getAI, getTemplateGenerativeModel, GoogleAIBackend } from 'firebase/ai';
import { getApp } from 'firebase/app';
import type { NumberedLine, RawTextSnapshot } from '../types';

/**
 * Calls the `raw_text_extraction` server prompt template via Firebase AI Logic.
 *
 * Streams the response from Gemini, then assigns 1-based line numbers
 * client-side and returns the complete {@link RawTextSnapshot} ready for
 * Firestore persistence.
 *
 * @param data - Base64 file content or raw text
 * @param mimeType - MIME type of the input (e.g. "application/pdf", "text/plain")
 * @param fileName - Optional original file name for metadata
 * @returns A complete RawTextSnapshot with numbered lines
 * @throws If the template call fails or returns an unparseable response
 */
export async function extractRawText(
    data: string,
    mimeType: string,
    fileName?: string
): Promise<RawTextSnapshot> {
    const app = getApp();
    const ai = getAI(app, { backend: new GoogleAIBackend() });
    const model = getTemplateGenerativeModel(ai);

    console.log(`[rawTextService] Extracting raw text. mimeType=${mimeType}, fileName=${fileName ?? '(none)'}`);

    // Call the server prompt template — streaming aggregates to final result
    const result = await model.generateContent('raw_text_extraction', {
        data,
        mimeType,
        ...(fileName ? { fileName } : {}),
    });

    const responseText = result.response.text();
    if (!responseText) {
        throw new Error('[rawTextService] Empty response from raw_text_extraction template');
    }

    const parsed = JSON.parse(responseText) as {
        lines: string[];
        lineCount: number;
        rawText: string;
        contentType?: string;
        language?: string;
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
        extractedAt: new Date().toISOString(),
        sourceMimeType: mimeType,
        sourceFileName: fileName,
    };

    console.log(
        `[rawTextService] Extraction complete. ${snapshot.lineCount} lines, ` +
        `contentType=${snapshot.contentType ?? 'unknown'}, language=${snapshot.language ?? 'unknown'}`
    );

    return snapshot;
}
