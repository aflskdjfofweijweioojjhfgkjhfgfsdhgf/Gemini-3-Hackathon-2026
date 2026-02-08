# Function Calling with Firebase AI Logic (Gemini API)

> **Reference**: [Firebase AI Logic — Function Calling](https://firebase.google.com/docs/ai-logic/function-calling)
>
> Firebase AI Logic uses `firebase/ai` to proxy Gemini API calls through Firebase's servers.
> The API key **never** touches the client — App Check protects against abuse.

---

## What Is Function Calling?

Function calling lets a Gemini model use **external tools** (APIs, databases, calculations)
to generate its final response. The model doesn't call the function directly — it tells
your app *what* to call and *with what parameters*, then your app returns the result.

```
User prompt → Model decides function is needed → Model returns structured call data
→ Your app calls the function → Your app returns result → Model generates final response
```

---

## Implementation Steps

### Step 1: Write the Function

Write a regular function in your app that interacts with an external API or data source.

```typescript
// Example: hypothetical weather API
async function fetchWeather({ location, date }) {
  // Call your external API here
  return {
    temperature: 38,
    chancePrecipitation: "56%",
    cloudConditions: "partlyCloudy",
  };
}
```

### Step 2: Create a Function Declaration

Describe the function and its parameters using a schema compatible with OpenAPI.
Include **detailed descriptions** — the model uses these to decide when and how to call.

```typescript
import { Schema } from "firebase/ai";

const fetchWeatherTool = {
  functionDeclarations: [
    {
      name: "fetchWeather",
      description:
        "Get the weather conditions for a specific city on a specific date",
      parameters: Schema.object({
        properties: {
          location: Schema.object({
            description:
              "The name of the city and its state for which to get " +
              "the weather. Only cities in the USA are supported.",
            properties: {
              city: Schema.string({ description: "The city of the location." }),
              state: Schema.string({ description: "The US state of the location." }),
            },
          }),
          date: Schema.string({
            description:
              "The date for which to get the weather. " +
              "Date must be in the format: YYYY-MM-DD.",
          }),
        },
      }),
    },
  ],
};
```

### Step 3: Provide Declaration During Model Initialization

```typescript
import { initializeApp } from "firebase/app";
import { getAI, getGenerativeModel, GoogleAIBackend } from "firebase/ai";

const firebaseApp = initializeApp(firebaseConfig);
const firebaseAI = getAI(firebaseApp, { backend: new GoogleAIBackend() });

const model = getGenerativeModel(firebaseAI, {
  model: "gemini-2.5-flash",
  tools: fetchWeatherTool,  // ← provide function declaration here
});
```

### Step 4: Call the Function When the Model Requests It

Use **multi-turn chat** so the model and your app can pass data back-and-forth.

```typescript
const chat = model.startChat();
const prompt = "What was the weather in Boston on October 17, 2024?";

// Send the user's prompt to the model
let result = await chat.sendMessage(prompt);
const functionCalls = result.response.functionCalls();

let functionCall;
let functionResult;

// When the model responds with function call(s), invoke them
if (functionCalls.length > 0) {
  for (const call of functionCalls) {
    if (call.name === "fetchWeather") {
      functionResult = await fetchWeather(call.args);
      functionCall = call;
    }
  }
}
```

### Step 5: Return the Function Result to the Model

```typescript
// Send the function response back so the model can generate its final answer
result = await chat.sendMessage([
  {
    functionResponse: {
      name: functionCall.name,   // "fetchWeather"
      response: functionResult,  // { temperature: 38, ... }
    },
  },
]);

console.log(result.response.text());
// → "On October 17, 2024 in Boston, it was 38°F with partly cloudy skies."
```

---

## Function Calling Modes (`toolConfig`)

Control how the model uses functions:

| Mode   | Behavior |
|--------|----------|
| `AUTO` | **Default.** Model decides between a function call or natural language response. |
| `ANY`  | **Forced function calling.** Model must use a function. Use `allowedFunctionNames` to restrict which ones. |
| `NONE` | Model must not use functions (behaves as if none were declared). |

---

## Key Rules

- **Max 128 function declarations** per request.
- **All fields are required by default** in Firebase AI Logic SDKs (opposite of raw Gemini API). Use `optionalProperties` to mark optional fields.
- **Parallel function calling**: The model may request multiple functions at once — your app must handle all of them and return all results.
- **Iterative calls**: The model may ask for additional function calls if the first result is insufficient.
- **Schema format**: Compatible with OpenAPI schema. Supported: `type`, `nullable`, `required`, `format`, `description`, `properties`, `items`, `enum`. Not supported: `default`, `optional`, `maximum`, `oneOf`.

---

## Architecture Reminder

```
┌─────────────┐     ┌──────────────────┐     ┌──────────────┐
│  Your App   │────▶│  Firebase Proxy   │────▶│  Gemini API  │
│ (firebase/ai)│◀────│  (App Check +     │◀────│  (Google)    │
│             │     │   Key management) │     │              │
└─────────────┘     └──────────────────┘     └──────────────┘

✅ API key stays on Firebase's proxy — never in client code
✅ App Check (reCAPTCHA Enterprise) protects against abuse
✅ No .env key needed for Gemini
```
