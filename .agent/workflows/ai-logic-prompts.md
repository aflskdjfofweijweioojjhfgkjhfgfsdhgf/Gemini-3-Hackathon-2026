---
description: How to create or modify Firebase AI Logic server prompt templates
---

# Firebase AI Logic — Prompt Template Workflow

## MANDATORY: Read the Reference Guides First

Before creating, modifying, or debugging ANY server prompt template (`.yaml` files in `ai_logic_prompts/`), you **MUST** read the relevant reference documentation in `ai_logic/`. Do NOT guess at syntax — every guess costs real API calls and money.

The reference guides are:

| File | Covers |
|---|---|
| `ai_logic/PROMPT_TEMPLATE_SYNTAX.md` | YAML frontmatter format, input/output schemas, Dotprompt inline syntax, nested objects, arrays, control flow, multimodal input |
| `ai_logic/SAFETY_SETTINGS.md` | Safety setting categories and thresholds |
| `ai_logic/DOCUMENT_ANALYSIS.md` | Document/file analysis patterns |
| `ai_logic/FUNCTION_CALLING.md` | Function calling configuration |
| `ai_logic/MULTI_TURN_CHAT.md` | Multi-turn conversation templates |
| `ai_logic/LIVE_API.md` | Live/streaming API patterns |

// turbo-all

## Known Limitations

> [!CAUTION]
> **Firebase AI Logic silently drops `(array)` definitions with nested object properties from `responseSchema`.** Only `(object)` with scalar fields and `(array): scalarType` survive the YAML-to-Gemini schema conversion. For complex/nested output structures, use `format: text` and have the system instructions define the JSON shape. Add fence-stripping logic client-side in case the model wraps JSON in markdown code fences.

## Steps

1. **Read `ai_logic/PROMPT_TEMPLATE_SYNTAX.md`** — Always. This is the canonical source for schema syntax (nested `(object)`, `(array)`, optional `?`, defaults, etc.).

2. **Read any other relevant guide** from `ai_logic/` based on the template's use case.

3. **Study the existing working template** `ai_logic_prompts/raw_text_extraction.yaml` as a proven reference for the project's conventions (model config, safety settings, test data patterns).

4. **Check `ai_logic_prompts/structured_resume_blocks/`** for JSON schemas and `.md` documentation that define the expected data shapes for resume parsing templates.

5. **Create or edit the `.yaml` template** following the documented syntax exactly.

6. **Create or update the `_test.json` file** with sample input data matching the template's input schema, for testing in the Firebase console.

7. **Create or update the corresponding service file** in `services/` (e.g., `structuredResumeService.ts`) that calls the template via `getTemplateGenerativeModel`.

8. **Deploy** using `firebase deploy` or the Firebase console, then test with the `_test.json` payload.
