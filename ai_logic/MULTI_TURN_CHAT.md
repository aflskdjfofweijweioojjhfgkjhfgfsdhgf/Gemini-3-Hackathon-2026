# Multi-Turn Chat — Firebase AI Logic

> **Reference**: [Firebase AI Logic — Multi-Turn Chat](https://firebase.google.com/docs/ai-logic/chat)
>
> Build freeform conversations across multiple turns. The SDK manages
> conversation state automatically — no need to store history yourself.

---

## Conversation Roles

| Role | Description |
|------|-------------|
| `user` | Provides prompts. Default for `sendMessage()`. |
| `model` | Provides responses. Can be used in `startChat()` history for initial context. |

---

## Text-Only Chat

```typescript
import { getAI, getGenerativeModel, GoogleAIBackend } from "firebase/ai";
import { getApp } from "firebase/app";

const ai = getAI(getApp(), { backend: new GoogleAIBackend() });
const model = getGenerativeModel(ai, { model: "gemini-2.5-flash" });

// Start chat with optional history for context
const chat = model.startChat({
  history: [
    {
      role: "user",
      parts: [{ text: "Hello, I have 2 dogs in my house." }],
    },
    {
      role: "model",
      parts: [{ text: "Great to meet you. What would you like to know?" }],
    },
  ],
  generationConfig: {
    maxOutputTokens: 100,
  },
});

// Send a message — history is managed automatically
const result = await chat.sendMessage("How many paws are in my house?");
console.log(result.response.text());
```

---

## Iterative Image Editing (Chat with Images)

> **Important**: Image output requires `gemini-2.5-flash-image`.
> Standard models like `gemini-2.5-flash` do **not** support image output.

```typescript
import {
  getAI,
  getGenerativeModel,
  GoogleAIBackend,
  ResponseModality,
} from "firebase/ai";

const ai = getAI(getApp(), { backend: new GoogleAIBackend() });

const model = getGenerativeModel(ai, {
  model: "gemini-2.5-flash-image",
  generationConfig: {
    responseModalities: [ResponseModality.TEXT, ResponseModality.IMAGE],
  },
});

// Convert file to base64 part
async function fileToGenerativePart(file: File) {
  const base64 = await new Promise<string>((resolve) => {
    const reader = new FileReader();
    reader.onloadend = () => resolve((reader.result as string).split(",")[1]);
    reader.readAsDataURL(file);
  });
  return { inlineData: { data: base64, mimeType: file.type } };
}

// Start chat and send image with editing instruction
const chat = model.startChat();
const imagePart = await fileToGenerativePart(myFile);

const result = await chat.sendMessage([
  "Edit this image to make it look like a cartoon",
  imagePart,
]);

// Extract the generated image
const inlineDataParts = result.response.inlineDataParts();
if (inlineDataParts?.[0]) {
  const image = inlineDataParts[0].inlineData;
  console.log(image.mimeType, image.data); // base64 image data
}

// Follow-up — no need to re-send the image, chat has context
const followUp = await chat.sendMessage(
  "But make it old-school line drawing style"
);
```

---

## Streamed Chat Response

Use `sendMessageStream()` for faster interactions — process chunks as they arrive.

```typescript
const chat = model.startChat({
  history: [
    { role: "user", parts: [{ text: "Hello, I have 2 dogs in my house." }] },
    { role: "model", parts: [{ text: "Great to meet you." }] },
  ],
  generationConfig: { maxOutputTokens: 100 },
});

const result = await chat.sendMessageStream("How many paws are in my house?");

let fullText = "";
for await (const chunk of result.stream) {
  const chunkText = chunk.text();
  console.log(chunkText); // Process each chunk as it arrives
  fullText += chunkText;
}
```

---

## Key Differences: Chat vs. `generateContent`

| Feature | `generateContent` | `startChat` + `sendMessage` |
|---------|-------------------|----------------------------|
| History management | Manual | **Automatic** |
| Multi-turn context | You pass full history each call | SDK tracks it |
| Streaming | `generateContentStream` | `sendMessageStream` |
| Best for | One-shot prompts | Conversations, iterative editing |

---

## Tips

- **System instructions**: Set via model config to steer behavior across all turns
- **History seeding**: Pass prior `user`/`model` pairs to `startChat()` for initial context
- **Image editing**: Follow-up messages don't need the image again — chat retains context
- **Token counting**: Count tokens before sending long chat histories to avoid limits
