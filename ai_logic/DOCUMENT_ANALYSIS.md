# Analyzing Documents (PDFs) — Firebase AI Logic

> **Reference**: [Firebase AI Logic — Analyze Documents](https://firebase.google.com/docs/ai-logic/document-analysis)
>
> Gemini can analyze PDFs and plain-text files provided inline (base64) or via URL,
> directly from your app using Firebase AI Logic.

---

## What You Can Do

- Analyze diagrams, charts, and tables inside documents
- Extract information into structured output formats
- Answer questions about visual and text content
- Summarize documents
- Transcribe content (e.g. into HTML) preserving layout and formatting
- Feed into downstream pipelines (e.g. RAG)

---

## Generate Text from PDF (Base64-Encoded)

### Convert File to Base64 Part

```typescript
// Converts a browser File object to a generative AI Part
async function fileToGenerativePart(file: File) {
  const base64EncodedDataPromise = new Promise<string>((resolve) => {
    const reader = new FileReader();
    reader.onloadend = () => resolve((reader.result as string).split(",")[1]);
    reader.readAsDataURL(file);
  });
  return {
    inlineData: {
      data: await base64EncodedDataPromise,
      mimeType: file.type,
    },
  };
}
```

### Call `generateContent` with Text + PDF

```typescript
import { initializeApp } from "firebase/app";
import { getAI, getGenerativeModel, GoogleAIBackend } from "firebase/ai";

const firebaseApp = initializeApp(firebaseConfig);
const ai = getAI(firebaseApp, { backend: new GoogleAIBackend() });
const model = getGenerativeModel(ai, { model: "gemini-2.5-flash" });

async function analyzePdf(file: File) {
  const prompt = "Summarize the important results in this report.";
  const pdfPart = await fileToGenerativePart(file);

  const result = await model.generateContent([prompt, pdfPart]);
  console.log(result.response.text() ?? "No text in response.");
}
```

---

## Streamed Response

Use `generateContentStream` for faster interactions — process partial results as they arrive.

```typescript
async function analyzePdfStreamed(file: File) {
  const prompt = "Summarize the important results in this report.";
  const pdfPart = await fileToGenerativePart(file);

  // Stream the response instead of waiting for the full result
  const result = await model.generateContentStream([prompt, pdfPart]);

  for await (const chunk of result.stream) {
    const chunkText = chunk.text();
    console.log(chunkText); // Process each chunk as it arrives
  }
}
```

---

## Supported MIME Types

| Type | MIME |
|------|------|
| PDF  | `application/pdf` |
| Text | `text/plain` |

---

## Limits

| Limit | Value |
|-------|-------|
| **Total request size** | 20 MB |
| **Max files per request** | 3,000 |
| **Max pages per PDF file** | 1,000 |
| **Max size per file** | 50 MB |

> **Note**: PDFs are treated as images — each page counts as one image.
> A single page of a PDF = one image against the model's image limit.

> **Note**: Inline base64 encoding increases request size in transit.
> You'll get an HTTP 413 error if the request is too large. For large files,
> use [Cloud Storage for Firebase](https://firebase.google.com/docs/storage)
> or provide a file URL instead.

---

## Usage in This Project

Our `geminiService.ts` uses this exact pattern for resume parsing:

```typescript
// From geminiService.ts — handles both text and PDF input
let contentPart;
if (mimeType === "text/plain" || mimeType === "text/markdown") {
  contentPart = { text: input };
} else {
  // For PDF: input is already base64 string
  contentPart = { inlineData: { mimeType, data: input } };
}

const result = await model.generateContent([contentPart, { text: prompt }]);
```

---

## Additional Capabilities

| Feature | Use Case |
|---------|----------|
| **Structured output** | Force JSON response schema for document extraction |
| **Multi-turn chat** | Ask follow-up questions about a document |
| **Function calling** | Connect document analysis to external tools/APIs |
| **Safety settings** | Control content filtering on document responses |
| **Remote Config** | Update model name without app release |
