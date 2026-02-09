# Flows

Flows are a **Pro** feature that let you map one or more resumes against a specific job posting. The result is a visual graph that shows how your qualifications connect to what the role requires.

## Creating a Flow

1. Go to the [Resumes](/resumes) page.
2. Select one or more resume cards using the checkboxes.
3. Click **Create Flow** in the selection bar that appears at the top.
4. You'll be taken to the Flow Builder, where you can add the job posting details.

## The Flow Canvas

The flow canvas is a **node-based graph** powered by React Flow. It visualizes:

- **Resume nodes** — Your selected resumes, broken down by section.
- **Job posting node** — The parsed job posting with its requirements.
- **Connection edges** — Lines showing which parts of your resume map to which requirements.
- **Gap indicators** — Areas where the job posting asks for something not covered by your resume.

You can pan, zoom, and rearrange nodes on the canvas. The layout is automatically calculated using the ELK.js algorithm for clean hierarchical display.

## Job Posting Parsing

When you add a job posting URL or paste its text, Gemini parses it into structured data:

- **Required skills and qualifications**
- **Preferred qualifications**
- **Responsibilities**
- **Company and role metadata**

This structured data is what the flow engine uses to draw connections between your resume and the role.

## Flow Cards

Back on the [Flows](/flows) page, each flow appears as a card showing:

- **Title** — Editable inline.
- **Description** — Editable inline.
- **Job posting title and URL** — Editable inline, with a direct link to the posting.
- **Resume count** — How many resumes are included in this flow.
- **Timestamp** — When the flow was last updated.
