# Safety Settings — Firebase AI Logic

> **Reference**: [Firebase AI Logic — Safety Settings](https://firebase.google.com/docs/ai-logic/safety-settings)
>
> Safety settings let you control the likelihood of getting responses
> that may be considered harmful. By default, content with **medium and/or
> high** probability of being unsafe is blocked across all dimensions.

---

## Gemini Safety Settings

Configure `SafetySettings` when creating a `GenerativeModel` instance.

> **Note**: Safety settings are **not applicable** when using the Gemini Live API.

### Available Harm Categories

| Category | Description |
|----------|-------------|
| `HARM_CATEGORY_HARASSMENT` | Harassment content |
| `HARM_CATEGORY_HATE_SPEECH` | Hate speech content |
| `HARM_CATEGORY_SEXUALLY_EXPLICIT` | Sexually explicit content |
| `HARM_CATEGORY_DANGEROUS_CONTENT` | Dangerous content |

### Available Block Thresholds

| Threshold | Behavior |
|-----------|----------|
| `BLOCK_NONE` | Never block (allow all) |
| `BLOCK_ONLY_HIGH` | Block only high-probability harmful content |
| `BLOCK_MEDIUM_AND_ABOVE` | Block medium + high probability (**default**) |
| `BLOCK_LOW_AND_ABOVE` | Block low + medium + high probability (strictest) |

### Single Safety Setting

```typescript
import {
  HarmBlockThreshold,
  HarmCategory,
  getAI,
  getGenerativeModel,
  GoogleAIBackend
} from "firebase/ai";

const ai = getAI(firebaseApp, { backend: new GoogleAIBackend() });

const safetySettings = [
  {
    category: HarmCategory.HARM_CATEGORY_HARASSMENT,
    threshold: HarmBlockThreshold.BLOCK_ONLY_HIGH,
  },
];

const model = getGenerativeModel(ai, {
  model: "gemini-2.5-flash",
  safetySettings,
});
```

### Multiple Safety Settings

```typescript
const safetySettings = [
  {
    category: HarmCategory.HARM_CATEGORY_HARASSMENT,
    threshold: HarmBlockThreshold.BLOCK_ONLY_HIGH,
  },
  {
    category: HarmCategory.HARM_CATEGORY_HATE_SPEECH,
    threshold: HarmBlockThreshold.BLOCK_MEDIUM_AND_ABOVE,
  },
];

const model = getGenerativeModel(ai, {
  model: "gemini-2.5-flash",
  safetySettings,
});
```

---

## Imagen Safety Settings

Configure `ImagenSafetySettings` when creating an `ImagenModel` instance.

### Available Imagen Settings

| Setting | Values |
|---------|--------|
| `safetyFilterLevel` | `BLOCK_LOW_AND_ABOVE`, `BLOCK_MEDIUM_AND_ABOVE`, `BLOCK_ONLY_HIGH`, `BLOCK_NONE` |
| `personFilterLevel` | `BLOCK_ALL`, `ALLOW_ADULT`, `ALLOW_ALL` |

```typescript
import {
  getAI,
  getImagenModel,
  GoogleAIBackend,
  ImagenSafetyFilterLevel,
  ImagenPersonFilterLevel
} from "firebase/ai";

const ai = getAI(firebaseApp, { backend: new GoogleAIBackend() });

const model = getImagenModel(ai, {
  model: "imagen-3.0-generate-002",
  safetySettings: {
    safetyFilterLevel: ImagenSafetyFilterLevel.BLOCK_LOW_AND_ABOVE,
    personFilterLevel: ImagenPersonFilterLevel.ALLOW_ADULT,
  },
});
```

---

## Other Content Generation Controls

| Control | Purpose |
|---------|---------|
| **Model parameters** | `temperature`, `topK`, `topP`, `maxOutputTokens` — control randomness and length |
| **System instructions** | Preamble that steers model behavior before user input |
| **Response schema** | Force specific output structure (e.g. JSON), useful for classification |
| **Prompt design** | Natural language instructions that shape the output |
