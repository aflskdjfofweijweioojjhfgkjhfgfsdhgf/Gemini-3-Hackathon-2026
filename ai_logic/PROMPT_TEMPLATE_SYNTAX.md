# Firebase AI Logic — Template Format, Syntax, and Examples

> **Reference**: [Firebase AI Logic — Template format, syntax, and examples](https://firebase.google.com/docs/ai-logic/prompt-templates-format)
>
> **Preview**: Server prompt templates are in Preview and not subject to any SLA
> or deprecation policy. May change in backwards-incompatible ways.

Server prompt templates use a **Dotprompt-based syntax**. Templates have two parts:

1. **YAML frontmatter** (between `---` delimiters) — model name, config, input/output schema
2. **Prompt body** — the actual prompt text, system instructions, and Handlebars expressions

---

## Gemini

### Hello World

```yaml
---
model: 'gemini-2.5-flash'
---

Write a story about a magic backpack.
```

---

## Control Generation of Responses

### Model Configuration

Control how the model generates a response: `temperature`, `topP`, `topK`,
`maxOutputTokens`, `stopSequences`, `candidateCount`.

```yaml
---
model: 'gemini-2.5-flash'
config:
  candidateCount: 1
  temperature: 0.9
  topP: 0.1
  topK: 16
  maxOutputTokens: 200
  stopSequences: ["red"]
---

Write a story about a magic backpack.
```

### Thinking Configuration

#### Gemini 3 Models (Thinking Levels)

```yaml
---
model: 'gemini-3-flash-preview'
config:
  thinkingConfig:
    thinkingLevel: medium
    includeThoughts: true
---

Solve x^2 + 4x + 4 = 0
```

#### Gemini 2.5 Models (Thinking Budgets)

```yaml
---
model: 'gemini-2.5-flash'
config:
  thinkingConfig:
    thinkingBudget: 1024
    includeThoughts: true
---

Solve x^2 + 4x + 4 = 0
```

> **Note:** Gemini 3 models support thinking budgets for backwards-compatibility,
> but this is not recommended. Setting both `thinkingLevel` and `thinkingBudget`
> in the same config returns an error.

### Safety Settings

One setting:

```yaml
---
model: 'gemini-2.5-flash'
config:
  safetySettings:
    - category: HARM_CATEGORY_HARASSMENT
      threshold: BLOCK_ONLY_HIGH
---
```

Multiple settings:

```yaml
---
model: 'gemini-2.5-flash'
config:
  safetySettings:
    - category: HARM_CATEGORY_HARASSMENT
      threshold: BLOCK_ONLY_HIGH
    - category: HARM_CATEGORY_HATE_SPEECH
      threshold: BLOCK_MEDIUM_AND_ABOVE
---
```

---

## System Instructions

System instructions go in the **prompt body** using `{{role "system"}}` and
`{{role "user"}}` markers — they are NOT a separate frontmatter key.

```yaml
---
model: 'gemini-2.5-flash'
---

{{role "system"}}
All output must be a clearly structured invoice document.
Use a tabular or clearly delineated list format for line items.

{{role "user"}}
Create an example customer invoice for a customer.
```

---

## Input Variables

Dynamic values use Handlebars expressions: `{{variableName}}` or
`{{object.propertyName}}` (e.g., `Hello, {{name}} from {{address.city}}`).

```yaml
---
model: 'gemini-2.5-flash'
---

Create an example customer invoice for a customer named {{customerName}}.
```

> **Important:** Always provide input validation to ensure data matches
> expectations. If a variable is used in the prompt and present in the input
> schema, it is **required** unless marked optional with `?`.

### Client-Side Request (Web)

```typescript
const result = await model.generateContent(
  'my-first-template-v1-0-0',
  {
    customerName: customerName,
  }
);
```

---

## Control Flows (Loops & Conditionals)

Use `#each` for iteration and `#if` / `else` / `#unless` for conditionals.

Special variables inside `#each`: `@first`, `@last`, `@index`.

```yaml
---
model: 'gemini-2.5-flash'
---

Create an invoice for {{customerName}}.

{{#each productNames}}
  {{#if @first}}
  Include line items for the following purchases
  {{/if}}
  - {{this}}
{{/each}}

{{#if isVipCustomer}}
Give the customer a 5% discount.
{{/if}}
```

> **Limitation:** Conditionals only accept variable references, not expressions.
> `{{#if isVipCustomer}}` works; `{{#if customer.type == 'vip'}}` does **not**.

### Optional Input Handling

```handlebars
{{#if customerName}}
Hello {{customerName}}
{{else}}
Hello Guest
{{/if}}
```

---

## Input Validation and Schema

Schema goes in the **frontmatter** under `input.schema`. Uses an **inline syntax**:

- Scalar types: `string`, `integer`, `number`, `boolean`
- Complex types in parentheses: `(object, description)`, `(array, description)`, `(enum, description)`
- Optional fields marked with `?` (also made nullable)
- Defaults under `input.default`

> **Note:** If you specify an input schema and the client fails to pass valid
> inputs, the request is rejected with a **400 error**.

```yaml
---
model: 'gemini-2.5-flash'
input:
  default:
    isVipCustomer: false
  schema:
    customerName: string, the customers name
    productNames?(array, list of products to include in the invoice): string
    isVipCustomer?: boolean, whether or not the customer is a VIP
---

Create an invoice for {{customerName}}.

{{#each productNames}}
  {{#if @first}}
  Include line items for the following purchases
  {{/if}}
  - {{this}}
{{/each}}

{{#if isVipCustomer}}
Give the customer a 5% discount.
{{/if}}
```

---

## Output Schema

Specify `output.format: json` to constrain the model to return structured JSON.
Schema uses the same inline syntax as input schema.

> **Note:** Server prompt templates do not yet support constraining output to
> a list of enums.

### Basic

```yaml
---
model: gemini-2.5-flash
output:
  format: json
  schema:
    invoiceId: string
    invoiceFile(object, an invoice file):
      url?: string
      contents: string
      mimeType: string
---

Create an example customer invoice.
```

### Advanced (All Types)

```yaml
---
model: gemini-2.5-flash
output:
  format: json
  schema:
    title: string
    subtitle?: string
    draft?: boolean, true when in draft state
    status?(enum, approval status): [PENDING, APPROVED]
    date: string, the date of publication for example '2024-04-09'
    tags(array, relevant tags for article): string
    authors(array):
      name: string
      email?: string
    metadata?(object):
      updatedAt?: string, ISO timestamp of last update
      approvedBy?: integer, id of approver
    extra?: any, arbitrary extra data
    (*): string, wildcard field
---

Store all the specified information about the provided article.
```

---

## Multimodal Input

- **File by URL:** `{{media url}}` or `{{media url="variableName"}}`
- **Inline file:** `{{media type="mimeTypeVar" data="dataVar"}}`

The `type` and `data` attributes reference **input variable names** as strings.

### Basic

```yaml
---
model: 'gemini-2.5-flash'
---

Describe this image

{{media type="mimeType" data="imageData"}}
```

### Testing Base64-Encoded Data in the Console

Test data is provided as a **JSON payload** in the Firebase console. For
base64-encoded inputs, structure the test data like this:

```json
{
  "mimeType": "image/png",
  "imageData": "iVBORw0KGgoAAAANSUhEUgAA..."
}
```

### Advanced (Multiple Images)

```yaml
---
model: gemini-2.5-flash
input:
  schema:
    image_urls?(array, urls of external images): string
    inline_images?(array, inline image data):
      type: object
      properties:
        mime_type: string
        contents: string  # inline data must be base64-encoded
---

{{role "system"}}
Use the following image as the basis for comparisons
{{media url="http://example.com/reference_img.bmp"}}

{{role "user"}}
What do the following images have in common?

{{#each image_urls}}
  {{media url="this"}}
{{/each}}

{{#each inline_images}}
  {{media type="mime_type" data="contents"}}
{{/each}}
```

---

## Imagen (Image Generation)

### Basic

```yaml
---
model: 'imagen-4.0-generate-001'
input:
  schema:
    prompt: 'string'
---

Create an image containing {{prompt}}
```

### Advanced

```yaml
---
model: 'imagen-4.0-fast-generate-001'
config:
  sampleCount: 1
  aspectRatio: "16:9"
  personGeneration: dont_allow
  includeRaiReason: true
  safetySetting: block_medium_and_above
input:
  schema:
    style(enum, The style of image): [photo, sketch, painting]
    subject: string, The object or animal or scenery to generate.
    context?: string, Optional background or context description.
  default:
    style: photo
---

A {{style}} of {{subject}}{{#if context}}{{context}}{{/if}}.
```

---

## Not-Yet-Supported Features

Review the [Firebase docs](https://firebase.google.com/docs/ai-logic) for the
latest list of features not yet supported in the initial release of server
prompt templates.
