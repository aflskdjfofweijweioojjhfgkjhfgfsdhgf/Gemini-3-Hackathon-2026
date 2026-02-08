# Gemini Live API — Firebase AI Logic

> **Reference**: [Firebase AI Logic — Gemini Live API](https://firebase.google.com/docs/ai-logic/live-api)
>
> ⚠️ **Preview**: The Live API is not subject to any SLA or deprecation policy
> and could change in backwards-incompatible ways.

---

## What Is the Live API?

The Gemini Live API enables **low-latency, real-time, bidirectional** voice and
video interactions with Gemini. It processes continuous streams of audio, video,
or text and delivers immediate, human-like spoken responses.

| Feature | Live API | Standard Streaming |
|---------|----------|--------------------|
| Direction | **Bidirectional** (send + receive simultaneously) | One-way (request → streamed response) |
| Response type | **Audio** (spoken) | Text |
| Connection | WebSocket (stateful session) | HTTP |
| Use case | Voice conversations, live video | Text chat, document analysis |

> **Note**: For basic text streaming, use `generateContentStream` or `sendMessageStream` instead.

---

## Supported Models

### Gemini Developer API

| Model | Notes |
|-------|-------|
| `gemini-2.5-flash-native-audio-preview-12-2025` | Latest, available on free tier |
| `gemini-2.5-flash-native-audio-preview-09-2025` | Available on free tier |

### Vertex AI Gemini API

| Model | Notes |
|-------|-------|
| `gemini-live-2.5-flash-native-audio` | Released Dec 2025 |
| `gemini-live-2.5-flash-preview-native-audio-09-2025` | Preview |

> **Note**: When using Vertex AI, Live API models are **not supported** in the global location.

---

## Basic Implementation: Audio In + Audio Out

```typescript
import { initializeApp } from "firebase/app";
import {
  getAI,
  getLiveGenerativeModel,
  GoogleAIBackend,
  ResponseModality,
} from "firebase/ai";

const firebaseApp = initializeApp(firebaseConfig);
const ai = getAI(firebaseApp, { backend: new GoogleAIBackend() });

// Create a LiveGenerativeModel with audio response modality
const liveModel = getLiveGenerativeModel(ai, {
  model: "gemini-2.5-flash-native-audio-preview-12-2025",
  generationConfig: {
    responseModalities: [ResponseModality.AUDIO],
  },
});

// Connect — establishes a WebSocket session
const session = await liveModel.connect();

// Start the audio conversation
const audioConversationController = await startAudioConversation(session);

// ... Later, to stop:
// await audioConversationController.stop();
```

---

## Key Differences from Standard Models

| Aspect | Standard (`getGenerativeModel`) | Live (`getLiveGenerativeModel`) |
|--------|--------------------------------|-------------------------------|
| Function | `getGenerativeModel` | `getLiveGenerativeModel` |
| Connection | Per-request HTTP | Persistent WebSocket session |
| Input | Text, files, images | **Continuous audio/video streams** |
| Output | Text, JSON, images | **Spoken audio responses** |
| Token counting | Supported | **Not supported** |
| UsageMetadata | Supported | **Not yet supported** in Firebase AI Logic |

---

## Pricing & Token Counting

- See pricing docs: [Gemini Developer API](https://ai.google.dev/pricing) | [Vertex AI](https://cloud.google.com/vertex-ai/generative-ai/pricing)
- The Live API **does not** support the Count Tokens API
- Firebase AI Logic **does not yet** support receiving `UsageMetadata` in Live API responses

---

## Quickstart Apps

| Platform | Link |
|----------|------|
| Swift (iOS) | [Quickstart app](https://github.com/firebase/quickstart-ios/tree/main/firebaseai) |
| Android | [Quickstart app](https://github.com/firebase/quickstart-android/tree/master/firebaseai) |
| Web | [Quickstart app](https://github.com/nicholasgasior/gemini-live-api-web-demo) |
| Flutter | [Quickstart app](https://github.com/nicholasgasior/flutter-ai-playground) |
| Unity | Coming soon |
