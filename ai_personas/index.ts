/**
 * Central loader for AI persona configurations.
 *
 * All persona display metadata, prompt templates, and knob instructions
 * are stored as JSON files in this folder and re-exported here with
 * full TypeScript types. This decouples persona content from application
 * logic, making it easy to update prompts without touching components.
 */

import { Brain, Briefcase, LucideIcon, Users } from 'lucide-react';
import { Persona, PromptKnobs } from '../types';

import atsConfig from './ats.json';
import corporateConfig from './corporate.json';
import knobsConfig from './knobs.json';
import teamConfig from './team.json';

// ── Types ────────────────────────────────────────────────────────

/** Display and prompt configuration for a single persona. */
export interface PersonaConfig {
    /** Internal ID matching the Persona union type (stored in Firestore). */
    id: Persona;
    /** User-facing display name shown in the persona selector cards. */
    name: string;
    /** Subtitle role shown below the persona name. */
    role: string;
    /** One-line description of how this persona evaluates resumes. */
    description: string;
    /** Lucide icon component rendered in the persona card avatar. */
    icon: LucideIcon;
    /** Tailwind gradient classes for the persona card avatar background. */
    avatarGradient: string;
    /** System prompt template with {{KNOB}} placeholders. */
    prompt: string;
}

// ── Icon Registry ────────────────────────────────────────────────

/** Maps icon string names from JSON to actual Lucide components. */
const ICON_MAP: Record<string, LucideIcon> = {
    Users,
    Briefcase,
    Brain,
};

// ── Persona Configs ──────────────────────────────────────────────

/**
 * Ordered list of all persona configurations.
 * The order here determines the display order in the persona selector.
 */
export const PERSONA_CONFIGS: PersonaConfig[] = [
    {
        ...corporateConfig,
        id: corporateConfig.id as Persona,
        icon: ICON_MAP[corporateConfig.icon] ?? Users,
    },
    {
        ...teamConfig,
        id: teamConfig.id as Persona,
        icon: ICON_MAP[teamConfig.icon] ?? Briefcase,
    },
    {
        ...atsConfig,
        id: atsConfig.id as Persona,
        icon: ICON_MAP[atsConfig.icon] ?? Brain,
    },
];

/**
 * Lookup map from persona ID to its full configuration.
 * Use this when you need to resolve a persona by ID (e.g. in ActivityFeed).
 */
export const PERSONA_MAP: Record<Persona, PersonaConfig> = Object.fromEntries(
    PERSONA_CONFIGS.map(p => [p.id, p])
) as Record<Persona, PersonaConfig>;

// ── Prompt Templates ─────────────────────────────────────────────

/** Prompt templates keyed by persona ID. */
export const PROMPT_TEMPLATES: Record<Persona, string> = Object.fromEntries(
    PERSONA_CONFIGS.map(p => [p.id, p.prompt])
) as Record<Persona, string>;

// ── Knob Instructions ────────────────────────────────────────────

/** Severity-level prompt instructions. */
export const SEVERITY_INSTRUCTIONS: Record<PromptKnobs['severity'], string> =
    knobsConfig.severity as Record<PromptKnobs['severity'], string>;

/** Focus-area prompt instructions. */
export const FOCUS_INSTRUCTIONS: Record<PromptKnobs['focusAreas'][number], string> =
    knobsConfig.focusAreas as Record<PromptKnobs['focusAreas'][number], string>;

/** Verbosity-level prompt instructions. */
export const VERBOSITY_INSTRUCTIONS: Record<PromptKnobs['verbosity'], string> =
    knobsConfig.verbosity as Record<PromptKnobs['verbosity'], string>;
