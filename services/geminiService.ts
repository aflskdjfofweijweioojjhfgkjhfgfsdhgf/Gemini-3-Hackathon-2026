import { getAI, getGenerativeModel, GoogleAIBackend, SchemaType } from "firebase/ai";
import { getApp } from "firebase/app";
import { v4 as uuidv4 } from 'uuid';
import { ResumeData, ResumeSchema } from '../types';
import { assertCooldown, markCooldownUsed } from './geminiCooldown';

/**
 * Parses resume data (text or file) using Gemini via Firebase AI Logic.
 *
 * Firebase AI Logic proxies the Gemini API call through Firebase's servers,
 * keeping the API key server-side. App Check protects against unauthorized
 * client requests.
 *
 * @param input - Plain text, markdown, or base64-encoded PDF content.
 * @param mimeType - MIME type of the input (e.g. 'text/plain', 'application/pdf').
 * @returns Parsed and validated ResumeData.
 * @throws Error if the AI call fails or returns invalid data.
 */
export async function parseResume(input: string, mimeType: string = 'text/plain'): Promise<ResumeData> {
  const app = getApp();
  const ai = getAI(app, { backend: new GoogleAIBackend() });

  // Use a model that supports multimodal input and JSON mode
  // gemini-2.5-flash is the current recommended model
  const model = getGenerativeModel(ai, {
    model: "gemini-2.5-flash",
    generationConfig: {
      responseMimeType: "application/json",
      responseSchema: {
        type: SchemaType.OBJECT,
        properties: {
          name: { type: SchemaType.STRING },
          email: { type: SchemaType.STRING },
          phone: { type: SchemaType.STRING },
          linkedin: { type: SchemaType.STRING },
          location: { type: SchemaType.STRING },
          summary: { type: SchemaType.STRING },
          skills: { type: SchemaType.ARRAY, items: { type: SchemaType.STRING } },
          certifications: { type: SchemaType.ARRAY, items: { type: SchemaType.STRING } },
          experience: {
            type: SchemaType.ARRAY,
            items: {
              type: SchemaType.OBJECT,
              properties: {
                title: { type: SchemaType.STRING },
                company: { type: SchemaType.STRING },
                startDate: { type: SchemaType.STRING },
                endDate: { type: SchemaType.STRING },
                description: { type: SchemaType.STRING },
                highlights: { type: SchemaType.ARRAY, items: { type: SchemaType.STRING } }
              }
            }
          },
          education: {
            type: SchemaType.ARRAY,
            items: {
              type: SchemaType.OBJECT,
              properties: {
                institution: { type: SchemaType.STRING },
                degree: { type: SchemaType.STRING },
                field: { type: SchemaType.STRING },
                graduationDate: { type: SchemaType.STRING }
              }
            }
          }
        }
      }
    }
  });

  try {
    assertCooldown('parseResume');
    console.log(`AI Parsing Document. Mime: ${mimeType}`);

    let contentPart;
    if (mimeType === 'text/plain' || mimeType === 'text/markdown') {
      contentPart = { text: input };
    } else {
      // For PDF, input should be base64 string
      contentPart = { inlineData: { mimeType: mimeType, data: input } };
    }

    const prompt = `
      Extract the following information from the resume. 
      Ensure dates are in YYYY-MM format if possible.
      For 'highlights' in experience, extract distinct bullet points.
      If a field is missing, omit it or return null.
    `;

    const result = await model.generateContent([contentPart, { text: prompt }]);
    markCooldownUsed('parseResume');
    const response = result.response;
    const jsonText = response.text();

    if (!jsonText) throw new Error("Empty response from AI");

    const templateOutput = JSON.parse(jsonText);

    // Map template output to ResumeData schema
    const parsedData: ResumeData = {
      '@context': 'https://schema.org',
      '@type': 'Person',
      id: uuidv4(),
      person: {
        '@type': 'Person',
        name: templateOutput.name || 'Unknown',
        email: templateOutput.email || null,
        telephone: templateOutput.phone || null,
        url: templateOutput.linkedin || null,
        address: templateOutput.location ? {
          '@type': 'PostalAddress',
          addressLocality: templateOutput.location,
          addressRegion: null,
          addressCountry: null,
        } : null,
        sameAs: templateOutput.linkedin ? [templateOutput.linkedin] : null,
        summary: templateOutput.summary || null,
      },
      workExperience: (templateOutput.experience || []).map((exp: any) => ({
        '@type': 'EmployeeRole',
        roleName: exp.title || 'Role',
        startDate: exp.startDate || null,
        endDate: exp.endDate === 'Present' ? null : (exp.endDate || null),
        worksFor: {
          '@type': 'Organization',
          name: exp.company || 'Company',
          url: null,
          location: null,
        },
        description: exp.description || null,
        responsibilities: exp.highlights || [],
        keywords: [],
        employmentType: null,
        workLocationType: null,
      })),
      education: (templateOutput.education || []).map((edu: any) => ({
        institution: edu.institution || 'Unknown',
        degree: edu.degree || null,
        field: edu.field || null,
        graduationDate: edu.graduationDate || null,
      })),
      skills: templateOutput.skills || [],
      certifications: templateOutput.certifications || [],
      warnings: [],
      sourceMetadata: {
        inputType: mimeType === 'text/plain' ? 'text' : 'file',
        parsedAt: new Date().toISOString(),
        parseEngine: 'gemini-2.5-flash',
        parseModel: 'gemini-2.5-flash',
      },
    };

    // Zod Validation Check
    const validation = ResumeSchema.safeParse(parsedData);

    if (validation.success) {
      return parsedData;
    }

    // Log validation issues but still return data with warnings
    const errorDetails = validation.error.issues
      .map(i => `${i.path.join('.')}: ${i.message}`)
      .join('; ');

    console.warn('Validation warnings:', errorDetails);
    parsedData.warnings.push(`VALIDATION: ${errorDetails}`);
    return parsedData;

  } catch (error) {
    console.error("AI Parsing Error:", error);
    throw new Error(`Failed to parse resume: ${error instanceof Error ? error.message : 'Unknown error'}`);
  }
}
