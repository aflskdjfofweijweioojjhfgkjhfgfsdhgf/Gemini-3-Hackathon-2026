import { z } from 'zod';

// --- Schema.org Aligned Zod Schemas ---

export const PostalAddressSchema = z.object({
  '@type': z.literal('PostalAddress').default('PostalAddress'),
  addressLocality: z.string().optional().nullable(),
  addressRegion: z.string().optional().nullable(),
  addressCountry: z.string().optional().nullable(),
});

export const OrganizationSchema = z.object({
  '@type': z.literal('Organization').default('Organization'),
  name: z.string().min(1, "Company name is required"),
  url: z.string().url().optional().nullable(),
  location: z.object({
    '@type': z.literal('Place').default('Place'),
    address: PostalAddressSchema.optional().nullable(),
  }).optional().nullable(),
});

export const PersonSchema = z.object({
  '@type': z.literal('Person').default('Person'),
  name: z.string().min(1, "Name is required"),
  email: z.string().email().optional().nullable(),
  telephone: z.string().optional().nullable(),
  url: z.string().url().optional().nullable(),
  address: PostalAddressSchema.optional().nullable(),
  sameAs: z.array(z.string().url()).optional().nullable(),
  summary: z.string().optional().nullable(),
});

export const EmployeeRoleSchema = z.object({
  '@type': z.literal('EmployeeRole').default('EmployeeRole'),
  roleName: z.string().min(1, "Job title is required"),
  startDate: z.string().nullable(),
  endDate: z.string().nullable().optional(), // Null/undefined = Present
  worksFor: OrganizationSchema,
  description: z.string().optional().nullable(),
  responsibilities: z.array(z.string()).default([]),
  keywords: z.array(z.string()).default([]),
  employmentType: z.string().optional().nullable(),
  workLocationType: z.string().optional().nullable(),
});

export const EducationSchema = z.object({
  institution: z.string(),
  degree: z.string().optional().nullable(),
  field: z.string().optional().nullable(),
  graduationDate: z.string().optional().nullable(),
});

export const SourceMetadataSchema = z.object({
  inputType: z.enum(['text', 'pdf', 'docx', 'file']),
  inputHash: z.string().optional(),
  parsedAt: z.string(),
  parseEngine: z.string(),
  parseModel: z.string(),
});

// --- Raw Text Extraction Types ---

/**
 * A single numbered line of resume text — the atomic unit of "resume language."
 * Line numbers are assigned client-side and persisted so future server prompt
 * templates can reference specific lines.
 */
export interface NumberedLine {
  /** 1-based line number. */
  lineNumber: number;
  /** The exact text content of this line. */
  content: string;
}

/**
 * The resume base — sanitized raw text with line numbers, extracted by the
 * `raw_text_extraction` server prompt template and persisted to Firestore.
 * This is the initial "commit" of the resume data.
 */
export interface RawTextSnapshot {
  /** Every line of the resume with its assigned line number. */
  numberedLines: NumberedLine[];
  /** Total number of lines. */
  lineCount: number;
  /** Full text joined by newlines (for quick access without reconstruction). */
  rawText: string;
  /** Detected type: resume, cover_letter, curriculum_vitae, or unknown. */
  contentType?: string;
  /** Detected language (ISO 639-1). */
  language?: string;

  // --- Card Metadata (inferred by Gemini during extraction, v2.0.0) ---

  /** A concise title for this resume, e.g. "Senior Software Engineer Resume" */
  resumeTitle?: string;
  /** One-sentence summary of the resume's focus and career level */
  resumeDescription?: string;
  /** Target organization if mentioned in the resume */
  targetOrganization?: string;

  /** When the extraction was performed (ISO 8601). */
  extractedAt: string;
  /** Original input MIME type. */
  sourceMimeType: string;
  /** Original file name, if provided. */
  sourceFileName?: string;
}

export const ResumeSchema = z.object({
  '@context': z.literal('https://schema.org').default('https://schema.org'),
  '@type': z.literal('Person').default('Person'),
  id: z.string().uuid(),
  person: PersonSchema,
  workExperience: z.array(EmployeeRoleSchema).default([]),
  education: z.array(EducationSchema).default([]),
  skills: z.array(z.string()).default([]),
  certifications: z.array(z.string()).default([]),
  warnings: z.array(z.string()).default([]),
  sourceMetadata: SourceMetadataSchema.optional(),
});

// --- Resume Types ---

export type ResumeData = z.infer<typeof ResumeSchema>;
export type Person = z.infer<typeof PersonSchema>;
export type WorkExperience = z.infer<typeof EmployeeRoleSchema>;
export type Organization = z.infer<typeof OrganizationSchema>;

export interface FirestoreResumeDoc {
  id: string;
  uid: string;
  data: ResumeData;
  markdown: string;
  createdAt: number;
  updatedAt: number;
  // Version control fields
  currentVersion: number;
  versions: ResumeVersion[];
  feedback: StoredFeedback[];
}

// --- Legal Consent Types ---

/** Identifies which legal document was acknowledged. */
export type DocumentType = 'privacy_policy' | 'terms_and_conditions';

/**
 * Record of a user's acknowledgement of a legal document.
 * Stored in `users/{uid}/legalConsents` to provide legally defensible
 * proof that the user read and accepted each document.
 */
export interface LegalConsent {
  /** Firestore document ID (auto-generated). */
  id: string;
  /** Firebase UID of the user who accepted. */
  uid: string;
  /** Which legal document was accepted. */
  documentType: DocumentType;
  /** Semantic version of the document at time of acceptance (e.g. "2025.02.07"). */
  documentVersion: string;
  /** Public URL of the document the user viewed. */
  documentUrl: string;
  /** ISO 8601 timestamp of acceptance. */
  acceptedAt: string;
  /** User's IP address at time of acceptance. */
  ipAddress: string;
  /** Browser user-agent string at time of acceptance. */
  userAgent: string;
  /** Whether the user checked the acknowledgement checkbox. */
  checkboxAcknowledged: boolean;
}

// --- Rubric Types ---

export type Persona = 'corporate' | 'team' | 'ats';
export type HighlightType = 'strength' | 'warning' | 'critical';
export type Severity = 'gentle' | 'balanced' | 'critical';
export type FocusArea = 'impact' | 'clarity' | 'keywords' | 'progression';
export type Verbosity = 'concise' | 'detailed';

export interface PromptKnobs {
  severity: Severity;
  focusAreas: FocusArea[];
  verbosity: Verbosity;
}

export interface InferredProfile {
  profession: string;
  industry: string;
  level: string;
  sector: string;
}

export interface BulletFeedback {
  bulletIndex: number;
  originalText: string;
  score: number;
  feedback: string;
  highlightType: HighlightType;
  suggestion?: string;
}

export interface JobFeedback {
  jobIndex: number;
  companyName: string;
  roleName: string;
  score: number;
  summary: string;
  bullets: BulletFeedback[];
}

export interface RubricResult {
  persona: Persona;
  inferredProfile: InferredProfile;
  overallScore: number;
  overallSummary: string;
  strengths: string[];
  improvements: string[];
  jobs: JobFeedback[];
  analyzedAt: string;
}

// --- Version Control Types ---

export type DiffType = 'add' | 'remove' | 'modify';

/**
 * Represents a single field-level change between resume versions.
 */
export interface FieldDiff {
  path: string;           // e.g., "workExperience[0].responsibilities[2]"
  type: DiffType;
  oldValue?: string;
  newValue?: string;
}

/**
 * A snapshot of the resume at a specific version.
 */
export interface ResumeVersion {
  version: number;
  data: ResumeData;
  timestamp: number;
  diff: FieldDiff[];      // Changes from previous version
}

/**
 * Persisted feedback from Gemini analysis, anchored to a specific version.
 */
export interface StoredFeedback {
  id: string;             // UUID
  resumeId: string;
  versionId: number;      // Which version this feedback applies to
  persona: Persona;
  knobs: PromptKnobs;
  result: RubricResult;
  createdAt: number;
}

// Rate limiting constant
export const ANALYSIS_COOLDOWN_MS = 5 * 60 * 1000; // 5 minutes

// --- Activity Feed Types ---

export type ActivityType = 'feedback' | 'version' | 'restore';

/**
 * Represents a single item in the activity feed timeline.
 * Can be a feedback analysis, version snapshot, or restore event.
 */
export interface ActivityItem {
  id: string;
  type: ActivityType;
  timestamp: number;
  // For feedback items
  persona?: Persona;
  score?: number;
  feedbackId?: string;
  // For version items
  version?: number;
  diffSummary?: { added: number; removed: number; modified: number };
}

// --- Denormalized Index / Summary Types ---

/**
 * Lightweight index entry stored in `users/{uid}/resumeIndex/{nodeId}`.
 * Contains only the data needed to render a resume card (~200 bytes).
 * List pages watch this collection instead of the full resumeNodes.
 */
export interface ResumeIndexEntry {
  /** Resume node ID (matches the resumeNodes doc ID) */
  id: string;
  /** Firebase user ID of the owner */
  uid: string;
  /** Person's name from resume data */
  name: string;
  /** First role title from work experience */
  roleName: string;
  /** Branch name for display, e.g. "main" */
  branchName: string;
  /** When this resume was created (Unix ms) */
  createdAt: number;
  /** When this resume was last modified (Unix ms) */
  updatedAt: number;
  /** Most recent overall score per persona */
  latestScores?: Partial<Record<Persona, number>>;
  /** Total number of feedback analyses performed */
  analysisCount: number;

  // --- Card-display fields (synced from ResumeNode) ---

  /** User-facing title for this resume */
  resumeTitle?: string;
  /** Description of why this branch/variant exists */
  description?: string;
  /** Target organization name (from createdFor.organization) */
  createdForOrg?: string;
  /** Job posting URL (from createdFor.url) */
  createdForUrl?: string;
  /** Job posting title (from createdFor, display-only) */
  jobPostingTitle?: string;
}

/**
 * Compact score snapshot for a single persona, stored in NodeSummary.
 * Contains just enough to render the activity timeline and score badges
 * without fetching the full StoredFeedback document.
 */
export interface FeedbackSnapshot {
  /** The full StoredFeedback doc ID (for drill-down fetches) */
  id: string;
  /** Overall score from the analysis */
  score: number;
  /** Which persona generated this feedback */
  persona: Persona;
  /** When this feedback was created (Unix ms) */
  createdAt: number;
}

/**
 * Denormalized summary embedded on the ResumeNode document.
 * Contains the latest state for the RubricPage so it doesn't
 * need to subscribe to all feedback/version subcollection docs.
 * Updated atomically whenever feedback or versions are saved.
 */
export interface NodeSummary {
  /** Most recent feedback snapshot per persona */
  latestFeedback: Partial<Record<Persona, FeedbackSnapshot>>;
  /** Latest version pointer */
  latestVersion: { version: number; timestamp: number } | null;
  /** Last ~10 activity items for the timeline sidebar */
  recentActivity: ActivityItem[];
}

// --- Resume Branching Types ---

/**
 * Centralized registry of well-known metadata keys.
 * Values are the canonical string keys used in the ResumeMetadata map.
 * New metadata dimensions should be registered here for discoverability,
 * but the map is open-ended — arbitrary keys are allowed for extensibility.
 */
export const METADATA_KEYS = {
  /** Resume category, e.g. "engineering", "management", "design", "consulting" */
  category: 'category',
  /** Target company name, e.g. "Google", "Stripe" */
  targetCompany: 'targetCompany',
  /** Target role title, e.g. "Staff Engineer", "Product Manager" */
  targetRole: 'targetRole',
  /** Lifecycle status: "draft" | "active" | "archived" */
  status: 'status',
  /** JSON-encoded string[] of freeform user tags */
  tags: 'tags',
  /** Hex color for graph visualization, e.g. "#6366f1" */
  color: 'color',
  /** Stringified character count of the resume content */
  charCount: 'charCount',
  /** Stringified overall rubric score from the latest insight */
  latestScore: 'latestScore',
  /** Stringified persona used for the latest insight, e.g. "corporate" */
  latestPersona: 'latestPersona',
} as const;

/** Union type of all registered metadata key names. */
export type MetadataKey = keyof typeof METADATA_KEYS;

/**
 * Open-ended metadata map for resume nodes.
 * Well-known keys are documented in METADATA_KEYS, but any string key is valid.
 * All values are strings — consumers are responsible for parsing (e.g. JSON.parse for tags).
 */
export type ResumeMetadata = Record<string, string>;

/**
 * Records the source resumes and context when a resume was created
 * by blending N existing resumes via Gemini.
 */
export interface BlendOrigin {
  /** IDs of all source resumes that were blended (order matters — first = primary parent) */
  sourceIds: string[];
  /** Timestamp when the blend was performed */
  blendedAt: number;
  /** Optional user-provided instructions to Gemini for the blend */
  prompt?: string;
}

// --- Job Posting Context ---

/**
 * Context about the job posting this resume was created or tailored for.
 * All fields are optional — users fill them in progressively.
 */
export interface CreatedFor {
  /** Target company or organization name */
  organization?: string;
  /** External job posting ID (e.g. requisition number) */
  jobPostingId?: string;
  /** ISO date string when the job posting closes */
  dateJobPostingCloses?: string;
  /** Salary listed on the job posting (free-text, e.g. "$120k–$150k") */
  jobPostedSalary?: string;
  /** Direct URL to the job posting */
  url?: string;
  /** Arbitrary JSON blob with additional job posting data */
  jobPostingData?: Record<string, unknown>;
}

/**
 * Core resume node in the branching system.
 *
 * Each node is a single resume variant in a directed acyclic graph.
 * Nodes share a `rootId` that links them to a common ancestor.
 * Version control and feedback are tracked independently per branch.
 */
export interface ResumeNode {
  /** Unique identifier (UUID) */
  id: string;
  /** Firebase user ID of the owner */
  uid: string;

  // --- Tree Structure ---
  /** Parent node ID, or null if this is a root/trunk resume */
  parentId: string | null;
  /** ID of the root ancestor of this tree (self if this is the root) */
  rootId: string;

  // --- Identity ---
  /** User-facing branch name, e.g. "main", "google-tailored", "v2-shorter" */
  branchName: string;
  /** Description of why this branch/variant exists */
  description: string;
  /** User-facing title for this resume (displayed on cards and headers) */
  resumeTitle?: string;

  // --- Content ---
  /** Current structured resume data */
  data: ResumeData;
  /** Raw markdown representation */
  markdown: string;

  // --- Metadata ---
  /** Flexible key-value metadata for sorting, filtering, and graph display */
  metadata: ResumeMetadata;

  // --- Job Context ---
  /** The job posting this resume was created or tailored for */
  createdFor?: CreatedFor;

  // --- Blend/Merge ---
  /** Present if this node was created by blending multiple resumes via Gemini */
  blendOrigin?: BlendOrigin;

  // --- Fork Context ---
  /** The parent's version number at the time this branch was forked */
  forkPoint?: number;

  // --- Version Control (per-branch, starts at 0) ---
  /** Current version number for this branch */
  currentVersion: number;
  /** Version history snapshots */
  versions: ResumeVersion[];
  /** Feedback analyses anchored to specific versions */
  feedback: StoredFeedback[];

  // --- Insights ---
  /** Point-in-time insight snapshots, connectable as sub-nodes on the graph */
  insights: InsightSnapshot[];

  // --- Resume Base ---
  /** The resume base — sanitized raw text with numbered lines from initial upload. */
  rawTextSnapshot?: RawTextSnapshot;

  // --- Denormalized Summary ---
  /** Pre-computed latest state for fast page loads without subcollection reads */
  nodeSummary?: NodeSummary;

  // --- Timestamps ---
  /** When this node was created (Unix ms) */
  createdAt: number;
  /** When this node was last modified (Unix ms) */
  updatedAt: number;
}

/**
 * A point-in-time insight captured for a resume node.
 * Stores the full RubricResult because AI output is expensive,
 * non-reproducible, and must persist for on-demand review.
 *
 * Can be rendered as a sub-node on the resume graph timeline.
 */
export interface InsightSnapshot {
  /** Unique identifier (UUID) */
  id: string;
  /** The ResumeNode this insight is attached to */
  resumeNodeId: string;
  /** Version of the resume when this insight was captured */
  versionAtCapture: number;
  /** Which persona generated this insight */
  persona: Persona;
  /** The complete rubric result — full scores, bullet feedback, everything */
  result: RubricResult;
  /** When this insight was captured (Unix ms) */
  capturedAt: number;
}

// --- Subscription & User Profile Types ---

/** Stripe subscription lifecycle statuses. */
export type SubscriptionStatus = 'none' | 'active' | 'past_due' | 'canceled' | 'trialing';

/** Available plan tiers. */
export type PlanTier = 'basic' | 'pro';

/**
 * Subscription details synced from Stripe via Cloud Function webhook.
 * Field names match Stripe's native API schema for zero-mapping maintenance.
 * These fields are **read-only on the client** — only the admin SDK
 * (Cloud Function) can write them. Client-side security rules block
 * direct writes to prevent users from granting themselves Pro access.
 */
export interface SubscriptionInfo {
  /** Stripe subscription status (mirrors `Stripe.Subscription.status`) */
  status: SubscriptionStatus;
  /** Active plan tier (app-specific, not a Stripe field) */
  plan: PlanTier;
  /** Stripe customer ID (e.g. "cus_xxx"), null if never subscribed */
  customer: string | null;
  /** Stripe subscription ID (e.g. "sub_xxx"), null if no active subscription */
  id: string | null;
  /** Start of the current billing period (Unix ms), null if never subscribed */
  current_period_start: number | null;
  /** End of the current billing period / renewal date (Unix ms), null if never subscribed */
  current_period_end: number | null;
  /** True if the user canceled but the subscription is still active until period end */
  cancel_at_period_end: boolean;
}

/**
 * User profile document stored at `users/{uid}` in Firestore.
 * Created on first sign-in, updated by both the client (display name, email)
 * and the Stripe webhook Cloud Function (subscription fields).
 */
export interface UserProfile {
  /** Firebase user ID */
  uid: string;
  /** User's email address */
  email: string;
  /** User's display name */
  displayName: string;
  /** Subscription details — managed exclusively by Cloud Functions */
  subscription: SubscriptionInfo;
  /** When this profile was first created (Unix ms) */
  createdAt: number;
  /** When this profile was last updated (Unix ms) */
  updatedAt: number;
  /**
   * Whether the user has passed the age verification gate.
   * Set to true once the user confirms they are 18 or older.
   * Not present on profiles created before the age gate was introduced.
   */
  ageVerified?: boolean;
}

/** Default subscription info for new users (Basic/free tier). */
export const DEFAULT_SUBSCRIPTION: SubscriptionInfo = {
  status: 'none',
  plan: 'basic',
  customer: null,
  id: null,
  current_period_start: null,
  current_period_end: null,
  cancel_at_period_end: false,
};

// --- Flow Types ---

/**
 * A flow document linking one or more resume nodes for combined processing.
 * All source resumes sit at hierarchy level 0.
 *
 * Stored in `users/{uid}/flows/{flowId}`.
 */
/**
 * Serialisable snapshot of the flow canvas UI state.
 *
 * Persisted on `FlowDoc.graphState` so the graph looks exactly
 * the same when the user reloads the page.
 */
export interface FlowGraphState {
  /** IDs of resume cards whose children are expanded. */
  expandedResumes: string[];
  /** IDs of child nodes whose sub-items are expanded. */
  expandedChildren: string[];
  /** IDs of individual sub-items that are expanded. */
  expandedSubItems: string[];
  /** Active section filter keys (e.g. 'workExperience', 'education'). */
  activeFilters: string[];
  /** React Flow viewport (pan + zoom). */
  viewport?: { x: number; y: number; zoom: number };
  /** User-dragged node positions that override ELK-computed layout. */
  nodePositions?: Record<string, { x: number; y: number }>;
  /** Optimizer-generated resume results persisted across page visits. */
  generatedResumes?: Array<{
    /** Firestore resume node ID. */
    resumeId: string;
    /** Display title shown on the canvas node. */
    resumeTitle: string;
    /** Number of populated sections (work, education, skills, etc.). */
    sectionCount: number;
  }>;
}

export interface FlowDoc {
  /** Unique identifier (UUID) */
  id: string;
  /** Firebase user ID of the owner */
  uid: string;
  /** Resume node IDs included in this flow (all at hierarchy level 0) */
  sourceResumeIds: string[];
  /** User-facing title, auto-generated or user-provided */
  title: string;
  /** Optional description of the flow's purpose */
  description?: string;
  /** Job posting title this flow targets */
  jobPostingTitle?: string;
  /** Direct URL to the job posting */
  jobPostingUrl?: string;
  /** The raw sanitized text extracted from the job posting (Step 0 output). */
  jobPostingRawText?: string;
  /** Structured job posting data parsed into resume-compatible blocks (Step 1 output). */
  jobPostingStructured?: Record<string, unknown>;
  /** Processing pipeline status for the job posting. */
  jobPostingStatus?: 'idle' | 'extracting' | 'parsing' | 'done' | 'error';
  /** Error message if jobPostingStatus is 'error'. */
  jobPostingError?: string;
  /** Persisted canvas UI state (expansions, filters, viewport). */
  graphState?: FlowGraphState;
  /** When this flow was created (Unix ms) */
  createdAt: number;
  /** When this flow was last modified (Unix ms) */
  updatedAt: number;
}

/**
 * Lightweight index entry for rendering flow cards on the list page.
 * Mirrors the denormalization pattern used by ResumeIndexEntry.
 *
 * Stored in `users/{uid}/flowIndex/{flowId}`.
 */
export interface FlowIndexEntry {
  /** Flow document ID */
  id: string;
  /** Firebase user ID of the owner */
  uid: string;
  /** User-facing title */
  title: string;
  /** Optional description of the flow's purpose */
  description?: string;
  /** Number of source resumes in this flow */
  sourceResumeCount: number;
  /** Titles of the source resumes in this flow */
  resumeTitles?: string[];
  /** Job posting title this flow targets */
  jobPostingTitle?: string;
  /** Direct URL to the job posting */
  jobPostingUrl?: string;
  /** When this flow was created (Unix ms) */
  createdAt: number;
  /** When this flow was last modified (Unix ms) */
  updatedAt: number;
}
