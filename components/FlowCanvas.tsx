import {
    addEdge,
    Background,
    BackgroundVariant,
    BaseEdge,
    type Connection,
    Controls,
    type Edge,
    type EdgeProps,
    EdgeToolbar,
    getBezierPath,
    Handle,
    type Node,
    type NodeProps,
    Position,
    ReactFlow,
    ReactFlowProvider,
    useEdgesState,
    useNodesState,
    useReactFlow
} from '@xyflow/react';
import '@xyflow/react/dist/style.css';
import ELK from 'elkjs/lib/elk.bundled.js';
import {
    Award,
    BookOpen,
    Briefcase,
    Building2,
    ChevronDown,
    ChevronRight,
    ExternalLink,
    FileText,
    GitMerge,
    Globe,
    GraduationCap,
    Heart,
    Languages,
    Loader2,
    Mail,
    Pencil,
    Share2,
    Sparkles,
    Trash2,
    User,
    Wrench,
    X,
    Zap
} from 'lucide-react';
import React, { memo, useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import type { StructuredJobPostingResponse } from '../services/jobPostingService';
import { FlowDoc, FlowGraphState, ResumeIndexEntry, ResumeNode as ResumeNodeType } from '../types';
import ResumeCard from './ResumeCard';

// ── Layout constants (node dimensions for ELK) ─────────────────

const FLOW_NODE_W = 260;
const FLOW_NODE_H = 120;
const RESUME_NODE_W = 380;
const RESUME_NODE_H = 180;
/** Width of child / grandchild nodes in the children column. */
const CHILD_NODE_W = 340;
const CHILD_NODE_H = 36;
const GRANDCHILD_NODE_W = 300;
const GRANDCHILD_NODE_H = 28;
const SECTION_GROUP_W = 320;
const SECTION_GROUP_HEADER_H = 36;
const SECTION_GROUP_ITEM_H = 24;
const SECTION_CHILD_PAD = 10;
const STRUCTURED_RESUME_W = 280;
const STRUCTURED_RESUME_H = 160;
/** Width of category group nodes. */
const CATEGORY_GROUP_W = 360;
/** Per-item row height inside a category group node. */
const CATEGORY_ITEM_ROW_H = 32;
/** Header height for the category label. */
const CATEGORY_HEADER_H = 44;
/** Width of the job posting card terminal node. */
const JOB_CARD_W = 320;
/** Height of the job posting card terminal node. */
const JOB_CARD_H = 160;
/** Width of job posting category group nodes. */
const JOB_CAT_GROUP_W = 340;
/** Per-item row height inside a job category group node. */
const JOB_CAT_ITEM_ROW_H = 28;
/** Header height for the job category label. */
const JOB_CAT_HEADER_H = 40;
/** Width of the optimizer CTA node. */
const OPTIMIZER_NODE_W = 300;
/** Height of the optimizer CTA node. */
const OPTIMIZER_NODE_H = 200;
/** Width of the generated resume result node. */
const GENERATED_RESUME_W = 300;
/** Height of the generated resume result node. */
const GENERATED_RESUME_H = 140;

// ── ELK layout engine ────────────────────────────────────

const elk = new ELK();

/** ELK options for a horizontal layered layout (left → right). */
const ELK_OPTIONS: Record<string, string> = {
    'elk.algorithm': 'layered',
    'elk.direction': 'RIGHT',
    'elk.layered.spacing.nodeNodeBetweenLayers': '120',
    'elk.layered.spacing.edgeNodeBetweenLayers': '80',
    'elk.spacing.nodeNode': '80',
    'elk.layered.nodePlacement.strategy': 'SIMPLE',
    'elk.separateConnectedComponents': 'true',
    'elk.spacing.componentComponent': '150',
};

/**
 * Runs ELK layout on a set of React Flow nodes and edges.
 *
 * Nodes must carry `data.sourceHandles` and `data.targetHandles` arrays.
 * Each handle `{ id }` is mapped to an ELK port with `EAST` or `WEST`
 * side. ELK edges use port IDs (`sourceHandle`, `targetHandle`) instead
 * of node IDs so the engine can reorder ports to minimise crossings.
 *
 * After layout, each node's handle arrays are updated with the
 * `y` position computed by ELK, so components can position handles
 * at the optimal vertical offset.
 */
async function getLayoutedElements(
    nodes: Node[],
    edges: Edge[],
): Promise<{ nodes: Node[]; edges: Edge[] }> {
    // Only send connected nodes to ELK — orphans waste layout time
    // and can push connected nodes apart.
    const connectedNodeIds = new Set<string>();
    edges.forEach((e) => {
        connectedNodeIds.add(e.source);
        connectedNodeIds.add(e.target);
    });

    const graph = {
        id: 'root',
        layoutOptions: ELK_OPTIONS,
        children: nodes.filter((n) => connectedNodeIds.has(n.id)).map((node) => {
            /** Per-node ELK layout options for layer ordering. */
            const nodeLayoutOptions: Record<string, string> = {
                'org.eclipse.elk.portConstraints': 'FIXED_ORDER',
            };
            if (node.id === 'flow-root') {
                nodeLayoutOptions['elk.layered.layerConstraint'] = 'FIRST';
            } else if (node.id === 'structured-resume') {
                nodeLayoutOptions['elk.layered.layerConstraint'] = 'LAST';
            }

            // Build ELK ports from the node's handle arrays
            const targetHandles = (node.data?.targetHandles as HandleItem[] | undefined) ?? [];
            const sourceHandles = (node.data?.sourceHandles as HandleItem[] | undefined) ?? [];

            const ports = [
                ...targetHandles.map((h) => ({
                    id: h.id,
                    properties: { 'port.side': 'WEST', 'port.index': String(targetHandles.indexOf(h)) },
                })),
                ...sourceHandles.map((h) => ({
                    id: h.id,
                    properties: { 'port.side': 'EAST', 'port.index': String(sourceHandles.indexOf(h)) },
                })),
            ];

            return {
                ...node,
                targetPosition: 'left',
                sourcePosition: 'right',
                width: (node.style?.width as number) ?? (node.width as number) ?? 150,
                height: (node.style?.height as number) ?? (node.height as number) ?? 50,
                ports,
                layoutOptions: nodeLayoutOptions,
            };
        }),
        edges: edges.map((e) => ({
            id: e.id,
            sources: [e.sourceHandle ?? e.source],
            targets: [e.targetHandle ?? e.target],
        })),
    };

    const layoutedGraph = await elk.layout(graph);

    console.log('[ELK] Layout complete:', {
        inputNodes: nodes.length,
        inputEdges: edges.length,
        outputNodes: layoutedGraph.children?.length ?? 0,
        outputEdges: layoutedGraph.edges?.length ?? 0,
    });

    return {
        nodes: (layoutedGraph.children ?? []).map((elkNode) => {
            const original = nodes.find((n) => n.id === elkNode.id)!;

            // Map ELK port y-positions back to handle data
            const portMap = new Map<string, number>();
            (elkNode.ports ?? []).forEach((p: { id: string; x?: number; y?: number }) => {
                portMap.set(p.id, p.y ?? 0);
            });

            const updatedTargetHandles = ((original.data?.targetHandles as HandleItem[] | undefined) ?? []).map((h) => ({
                ...h,
                y: portMap.get(h.id) ?? h.y,
            }));
            const updatedSourceHandles = ((original.data?.sourceHandles as HandleItem[] | undefined) ?? []).map((h) => ({
                ...h,
                y: portMap.get(h.id) ?? h.y,
            }));

            return {
                ...original,
                position: { x: elkNode.x ?? 0, y: elkNode.y ?? 0 },
                data: {
                    ...original.data,
                    targetHandles: updatedTargetHandles,
                    sourceHandles: updatedSourceHandles,
                },
            };
        }),
        edges,
    };
}

// ── Section block definitions ───────────────────────────────

export interface SectionBlockDef {
    key: string;
    label: string;
    icon: React.FC<{ className?: string }>;
    color: { bg: string; text: string };
    /** Whether data exists on the current ResumeData schema. */
    hasData: boolean;
}

export const SECTION_BLOCKS: SectionBlockDef[] = [
    { key: 'person', label: 'Person', icon: User, color: { bg: 'bg-blue-100 dark:bg-blue-900/40', text: 'text-blue-600 dark:text-blue-300' }, hasData: true },
    { key: 'contact', label: 'Contact', icon: Mail, color: { bg: 'bg-emerald-100 dark:bg-emerald-900/40', text: 'text-emerald-600 dark:text-emerald-300' }, hasData: false },
    { key: 'socialProfiles', label: 'Social Profiles', icon: Share2, color: { bg: 'bg-cyan-100 dark:bg-cyan-900/40', text: 'text-cyan-600 dark:text-cyan-300' }, hasData: false },
    { key: 'workExperience', label: 'Work Experience', icon: Briefcase, color: { bg: 'bg-amber-100 dark:bg-amber-900/40', text: 'text-amber-600 dark:text-amber-300' }, hasData: true },
    { key: 'education', label: 'Education', icon: GraduationCap, color: { bg: 'bg-violet-100 dark:bg-violet-900/40', text: 'text-violet-600 dark:text-violet-300' }, hasData: true },
    { key: 'skills', label: 'Skills', icon: Wrench, color: { bg: 'bg-orange-100 dark:bg-orange-900/40', text: 'text-orange-600 dark:text-orange-300' }, hasData: true },
    { key: 'certifications', label: 'Certifications', icon: Award, color: { bg: 'bg-rose-100 dark:bg-rose-900/40', text: 'text-rose-600 dark:text-rose-300' }, hasData: true },
    { key: 'projects', label: 'Projects', icon: Zap, color: { bg: 'bg-yellow-100 dark:bg-yellow-900/40', text: 'text-yellow-600 dark:text-yellow-300' }, hasData: false },
    { key: 'awards', label: 'Awards', icon: Award, color: { bg: 'bg-pink-100 dark:bg-pink-900/40', text: 'text-pink-600 dark:text-pink-300' }, hasData: false },
    { key: 'languages', label: 'Languages', icon: Languages, color: { bg: 'bg-teal-100 dark:bg-teal-900/40', text: 'text-teal-600 dark:text-teal-300' }, hasData: false },
    { key: 'publications', label: 'Publications', icon: BookOpen, color: { bg: 'bg-indigo-100 dark:bg-indigo-900/40', text: 'text-indigo-600 dark:text-indigo-300' }, hasData: false },
    { key: 'volunteering', label: 'Volunteering', icon: Heart, color: { bg: 'bg-red-100 dark:bg-red-900/40', text: 'text-red-600 dark:text-red-300' }, hasData: false },
];

// ── Helpers to extract children from ResumeData ─────────────

interface ResumeChildItem {
    id: string;
    sectionKey: string;
    label: string;
    /** Expandable sub-items (e.g. responsibilities for a job). */
    subItems: string[];
    /** Structured fields from the source data (section-specific). */
    fields: Record<string, string | null | undefined>;
}

/**
 * Extracts displayable child items from a ResumeNode's structured data,
 * grouped by section type. Each child may have expandable sub-items
 * (e.g. responsibilities for work experience, coursework for education).
 */
function extractChildren(node: ResumeNodeType): ResumeChildItem[] {
    const items: ResumeChildItem[] = [];
    const d = node.data;

    // Person (single item, no sub-items)
    if (d.person?.name) {
        items.push({
            id: `${node.id}-person-0`,
            sectionKey: 'person',
            label: d.person.name + (d.person.summary ? ` — ${d.person.summary.slice(0, 60)}…` : ''),
            subItems: [],
            fields: {
                name: d.person.name,
                email: d.person.email,
                phone: d.person.telephone,
                url: d.person.url,
                summary: d.person.summary,
            },
        });
    }

    // Work Experience — responsibilities are the expandable sub-items
    d.workExperience?.forEach((w, i) => {
        const org = w.worksFor?.name ?? '';
        items.push({
            id: `${node.id}-workExperience-${i}`,
            sectionKey: 'workExperience',
            label: `${w.roleName}${org ? ` @ ${org}` : ''}`,
            subItems: w.responsibilities ?? [],
            fields: {
                roleName: w.roleName,
                organization: w.worksFor?.name,
                startDate: w.startDate,
                endDate: w.endDate,
                employmentType: w.employmentType,
                workLocationType: w.workLocationType,
            },
        });
    });

    // Education
    d.education?.forEach((e, i) => {
        const parts = [e.degree, e.field, e.institution].filter(Boolean);
        items.push({
            id: `${node.id}-education-${i}`,
            sectionKey: 'education',
            label: parts.join(', ') || 'Education entry',
            subItems: [],
            fields: {
                institution: e.institution,
                degree: e.degree,
                field: e.field,
                graduationDate: e.graduationDate,
            },
        });
    });

    // Skills (leaf strings, no sub-items)
    d.skills?.forEach((s, i) => {
        items.push({
            id: `${node.id}-skills-${i}`,
            sectionKey: 'skills',
            label: s,
            subItems: [],
            fields: {},
        });
    });

    // Certifications (leaf strings, no sub-items)
    d.certifications?.forEach((c, i) => {
        items.push({
            id: `${node.id}-certifications-${i}`,
            sectionKey: 'certifications',
            label: c,
            subItems: [],
            fields: {},
        });
    });

    return items;
}

/**
 * Scans all loaded resume nodes and returns the set of section block keys
 * that have at least one data item across any resume.
 *
 * Used by FlowPage to auto-show only the section blocks that are relevant
 * to the resumes currently in the flow.
 */
export function getAvailableSections(nodes: ResumeNodeType[]): Set<string> {
    const available = new Set<string>();
    for (const node of nodes) {
        const children = extractChildren(node);
        for (const child of children) {
            available.add(child.sectionKey);
        }
    }
    return available;
}

// ── Helpers to extract children from StructuredJobPostingResponse ───

/**
 * Child item extracted from a structured job posting.
 * Uses the same section keys as resume children so section groups
 * can serve as the bridge between both sides of the graph.
 */
interface JobPostingChildItem {
    /** Unique ID for this item. */
    id: string;
    /** Section key matching SECTION_BLOCKS (e.g. 'skills', 'workExperience'). */
    sectionKey: string;
    /** Display label for the item. */
    label: string;
    /** Whether the requirement is 'required' or 'preferred'. */
    requirementLevel?: 'required' | 'preferred';
}

/**
 * Extracts displayable child items from a StructuredJobPostingResponse,
 * grouped by the same section keys used in resume children.
 *
 * This is the mirror of `extractChildren` for resumes — it produces
 * items that can connect to the same section group nodes in the center.
 */
function extractJobPostingChildren(
    structured: StructuredJobPostingResponse,
): JobPostingChildItem[] {
    const children: JobPostingChildItem[] = [];

    // Work Experience requirements
    structured.workExperience?.forEach((exp, i) => {
        children.push({
            id: `jp-exp-${i}`,
            sectionKey: 'workExperience',
            label: exp.roleName || exp.sourceText?.slice(0, 60) || `Experience ${i + 1}`,
            requirementLevel: exp.requirementLevel,
        });
    });

    // Skills
    structured.skills?.forEach((skill, i) => {
        children.push({
            id: `jp-skill-${i}`,
            sectionKey: 'skills',
            label: skill.name,
            requirementLevel: skill.requirementLevel,
        });
    });

    // Education
    structured.education?.forEach((edu, i) => {
        children.push({
            id: `jp-edu-${i}`,
            sectionKey: 'education',
            label: edu.name
                ? `${edu.credentialCategory} in ${edu.name}`
                : edu.credentialCategory || edu.sourceText?.slice(0, 60) || `Education ${i + 1}`,
            requirementLevel: edu.requirementLevel,
        });
    });

    // Certifications
    structured.certifications?.forEach((cert, i) => {
        children.push({
            id: `jp-cert-${i}`,
            sectionKey: 'certifications',
            label: cert.name,
            requirementLevel: cert.requirementLevel,
        });
    });

    // Projects
    structured.projects?.forEach((proj, i) => {
        children.push({
            id: `jp-proj-${i}`,
            sectionKey: 'projects',
            label: proj.name,
            requirementLevel: proj.requirementLevel,
        });
    });

    // Languages
    structured.languages?.forEach((lang, i) => {
        children.push({
            id: `jp-lang-${i}`,
            sectionKey: 'languages',
            label: lang.proficiency
                ? `${lang.language} (${lang.proficiency})`
                : lang.language,
            requirementLevel: lang.requirementLevel,
        });
    });

    return children;
}

/**
 * Returns the set of section keys that have data in the structured
 * job posting response. Used alongside `getAvailableSections` to
 * ensure section groups are created for job-posting-only sections too.
 */
export function getJobPostingSections(
    structured: StructuredJobPostingResponse | null | undefined,
): Set<string> {
    if (!structured) return new Set();
    const children = extractJobPostingChildren(structured);
    const keys = new Set<string>();
    children.forEach(c => keys.add(c.sectionKey));
    return keys;
}

// ── Handle item type for dynamic port-based handles ─────────

/**
 * Describes a single React Flow handle that maps to an ELK port.
 * `id` must be unique graph-wide and match the `sourceHandle` or
 * `targetHandle` on the corresponding edge.
 * After ELK layout, `y` is populated with the optimal vertical
 * offset (in px, relative to the node) for edge-crossing minimisation.
 */
interface HandleItem {
    id: string;
    y?: number;
}

// ── Custom node data interfaces ─────────────────────────────

interface FlowNodeData extends Record<string, unknown> {
    title: string;
    resumeCount: number;
    sourceHandles: HandleItem[];
    targetHandles: HandleItem[];
}

interface ResumeNodeData extends Record<string, unknown> {
    resume: ResumeIndexEntry;
    uid: string;
    expanded: boolean;
    childCount: number;
    resumeId: string;
    sourceHandles: HandleItem[];
    targetHandles: HandleItem[];
}

interface ResumeChildData extends Record<string, unknown> {
    label: string;
    sectionKey: string;
    childId: string;
    subItemCount: number;
    expanded: boolean;
    sourceHandles: HandleItem[];
    targetHandles: HandleItem[];
}

interface ResumeGrandchildData extends Record<string, unknown> {
    label: string;
    sectionKey: string;
    sourceHandles: HandleItem[];
    targetHandles: HandleItem[];
}

interface SectionGroupData extends Record<string, unknown> {
    label: string;
    iconKey: string;
    colorBg: string;
    colorText: string;
    /** Pre-aggregated items from ALL resumes for this section. */
    aggregatedItems: { label: string; resumeId: string }[];
    sourceHandles: HandleItem[];
    targetHandles: HandleItem[];
}

/** Data carried by a category group node (grouped resume items). */
interface CategoryGroupItem {
    /** Unique id for this item within the category. */
    id: string;
    /** Display label for the item row. */
    label: string;
    /** Expandable sub-items (e.g. responsibilities, keywords). */
    subItems: string[];
    /** Structured fields from the source data (section-specific). */
    fields: Record<string, string | null | undefined>;
}

interface CategoryGroupNodeData extends Record<string, unknown> {
    /** Resume section key (e.g. 'workExperience'). */
    sectionKey: string;
    /** Human-readable section label (e.g. 'Work Experience'). */
    label: string;
    /** CSS classes for the header background. */
    colorBg: string;
    /** CSS classes for the icon/text color. */
    colorText: string;
    /** Items in this category. */
    items: CategoryGroupItem[];
    /** ID of the parent resume (for edit/delete callbacks). */
    resumeId: string;
    /** Item IDs whose sub-items are currently expanded. */
    expandedSubItems: Set<string>;
    /** Callback to toggle sub-item expansion for a given item ID. */
    onToggleSubItem: (itemId: string) => void;
    sourceHandles: HandleItem[];
    targetHandles: HandleItem[];
}

interface SectionPlaceholderData extends Record<string, unknown> {
    label: string;
    sourceHandles: HandleItem[];
    targetHandles: HandleItem[];
}

interface StructuredResumeData extends Record<string, unknown> {
    sectionCount: number;
    activeFilters: string[];
    sourceHandles: HandleItem[];
    targetHandles: HandleItem[];
}

/** Data carried by the job posting terminal card node. */
interface JobPostingCardData extends Record<string, unknown> {
    /** Job title from the parsed posting. */
    jobTitle: string;
    /** Company name from the parsed posting. */
    company: string;
    /** Location string if available. */
    location?: string;
    /** Number of section categories connected. */
    sectionCount: number;
    sourceHandles: HandleItem[];
    targetHandles: HandleItem[];
}

/** Data for individual rows in a job category group node. */
interface JobCategoryGroupItem {
    /** Unique item ID. */
    id: string;
    /** Display label. */
    label: string;
    /** Whether this is 'required' or 'preferred'. */
    requirementLevel?: 'required' | 'preferred';
}

/** Data carried by a job posting category group node. */
interface JobCategoryGroupNodeData extends Record<string, unknown> {
    /** Section key (e.g. 'skills', 'workExperience'). */
    sectionKey: string;
    /** Section display label. */
    label: string;
    /** Color classes for background. */
    colorBg: string;
    /** Color classes for text. */
    colorText: string;
    /** Items in this category. */
    items: JobCategoryGroupItem[];
    sourceHandles: HandleItem[];
    targetHandles: HandleItem[];
}

/** Current processing status of the optimizer node. */
type OptimizerStatus = 'idle' | 'generating' | 'done' | 'error';

/** Data carried by the optimizer CTA node. */
interface OptimizerNodeData extends Record<string, unknown> {
    /** Current status of the optimizer. */
    status: OptimizerStatus;
    /** Error message if status is 'error'. */
    errorMessage?: string;
    /** Callback to trigger the optimization. */
    onGenerate: () => void;
    /** ID of the generated resume (set when status is 'done'). */
    generatedResumeId?: string;
    sourceHandles: HandleItem[];
    targetHandles: HandleItem[];
}

/** Data carried by the generated resume result node. */
interface GeneratedResumeNodeData extends Record<string, unknown> {
    /** Title of the generated resume. */
    resumeTitle: string;
    /** Number of sections in the generated resume. */
    sectionCount: number;
    /** Resume ID to link to. */
    resumeId: string;
    sourceHandles: HandleItem[];
    targetHandles: HandleItem[];
}

// ── FlowRootNode ────────────────────────────────────────────

const FlowRootNode: React.FC<NodeProps<Node<FlowNodeData>>> = ({ data }) => (
    <div
        className="flex flex-col items-center gap-2 rounded-2xl border-2 border-indigo-200 dark:border-indigo-700 bg-indigo-50/90 dark:bg-indigo-950/60 shadow-lg px-6 py-5 backdrop-blur-sm"
        style={{ width: FLOW_NODE_W }}
    >
        <div className="flex h-14 w-14 items-center justify-center rounded-xl bg-indigo-100 dark:bg-indigo-800/60 text-indigo-600 dark:text-indigo-300">
            <GitMerge className="h-7 w-7" />
        </div>
        <p className="text-sm font-semibold text-gray-900 dark:text-white text-center truncate w-full">
            {data.title || 'Untitled Flow'}
        </p>
        <p className="text-xs text-indigo-600 dark:text-indigo-400 font-medium">
            {data.resumeCount} resume{data.resumeCount !== 1 ? 's' : ''}
        </p>
        {(data.sourceHandles ?? []).map((h) => (
            <Handle
                key={h.id}
                id={h.id}
                type="source"
                position={Position.Right}
                className="!w-3 !h-3 !bg-indigo-500 !border-2 !border-indigo-300 dark:!border-indigo-600"
                style={h.y != null ? { top: h.y } : undefined}
            />
        ))}
    </div>
);

// ── ResumeCardNode (expandable) ─────────────────────────────

const ResumeCardNode: React.FC<NodeProps<Node<ResumeNodeData>>> = ({ data }) => (
    <div style={{ width: RESUME_NODE_W }} className="relative">
        {(data.targetHandles ?? []).map((h) => (
            <Handle
                key={h.id}
                id={h.id}
                type="target"
                position={Position.Left}
                className="!w-3 !h-3 !bg-gray-400 !border-2 !border-gray-300 dark:!border-gray-600"
                style={h.y != null ? { top: h.y } : undefined}
            />
        ))}
        <ResumeCard resume={data.resume} uid={data.uid} />
        {/* Right-side expand/collapse handle-button */}
        {data.childCount > 0 ? (
            <div className="absolute right-0 top-1/2 -translate-y-1/2 translate-x-1/2 z-10">
                <button
                    className="flex items-center gap-1 pl-2 pr-2.5 py-1 rounded-full bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 shadow-md text-xs font-medium text-gray-600 dark:text-gray-300 hover:bg-gray-50 dark:hover:bg-gray-700 transition-colors cursor-pointer whitespace-nowrap"
                >
                    {data.expanded ? (
                        <ChevronDown className="h-3 w-3" />
                    ) : (
                        <ChevronRight className="h-3 w-3" />
                    )}
                    <span>{data.childCount}</span>
                </button>
                {(data.sourceHandles ?? []).map((h) => (
                    <Handle
                        key={h.id}
                        id={h.id}
                        type="source"
                        position={Position.Right}
                        className="!w-3 !h-3 !bg-transparent !border-0"
                        style={{ top: '50%', right: 0 }}
                    />
                ))}
            </div>
        ) : (
            (data.sourceHandles ?? []).map((h) => (
                <Handle
                    key={h.id}
                    id={h.id}
                    type="source"
                    position={Position.Right}
                    className="!w-3 !h-3 !bg-gray-400 !border-2 !border-gray-300 dark:!border-gray-600"
                    style={h.y != null ? { top: h.y } : undefined}
                />
            ))
        )}
    </div>
);

// ── ResumeChildNode (level 1 — expandable if has sub-items) ─

const SECTION_COLOR: Record<string, string> = {};
SECTION_BLOCKS.forEach(b => {
    SECTION_COLOR[b.key] = b.color.text;
});

const ICON_MAP: Record<string, React.FC<{ className?: string }>> = {};
SECTION_BLOCKS.forEach(b => { ICON_MAP[b.key] = b.icon; });

// ── Sub-item row height for expanded items ──
/** Estimated height per wrapped responsibility line (multi-line). */
const SUB_ITEM_ROW_H = 52;
/** Height for the structured header section of an expanded mini-card. */
const EXPANDED_CARD_HEADER_H = 56;

// ── CategoryGroupNode (grouped resume items per section) ────

/**
 * Custom node type that groups all resume items for a single section
 * (e.g. all Work Experience entries) into one card. Each item is rendered
 * as a row with inline edit and delete actions. Items with sub-items
 * (e.g. responsibilities) can be expanded to show the actual line items.
 */
const CategoryGroupNode: React.FC<NodeProps<Node<CategoryGroupNodeData>>> = ({ data }) => {
    const Icon = ICON_MAP[data.sectionKey] ?? FileText;

    return (
        <div
            className="rounded-xl border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-800 shadow-md overflow-hidden"
            style={{ width: CATEGORY_GROUP_W }}
        >
            {/* ── Header ── */}
            <div className={`flex items-center gap-2 px-3 py-2.5 ${data.colorBg}`}>
                {(data.targetHandles ?? []).map((h) => (
                    <Handle
                        key={h.id}
                        id={h.id}
                        type="target"
                        position={Position.Left}
                        className="!w-2.5 !h-2.5 !bg-gray-300 dark:!bg-gray-600 !border-2 !border-gray-200 dark:!border-gray-700"
                        style={h.y != null ? { top: h.y } : undefined}
                    />
                ))}
                <Icon className={`h-4 w-4 shrink-0 ${data.colorText}`} />
                <span className={`text-sm font-semibold ${data.colorText}`}>
                    {data.label}
                </span>
                <span className="ml-auto text-xs text-gray-400 dark:text-gray-500 font-medium">
                    {data.items.length} item{data.items.length !== 1 ? 's' : ''}
                </span>
                {(data.sourceHandles ?? []).map((h) => (
                    <Handle
                        key={h.id}
                        id={h.id}
                        type="source"
                        position={Position.Right}
                        className="!w-2.5 !h-2.5 !bg-gray-300 dark:!bg-gray-600 !border-2 !border-gray-200 dark:!border-gray-700"
                        style={h.y != null ? { top: h.y } : undefined}
                    />
                ))}
            </div>

            {/* ── Item rows ── */}
            <div className="divide-y divide-gray-100 dark:divide-gray-700/50">
                {data.items.map((item, idx) => {
                    const isItemExpanded = data.expandedSubItems.has(item.id);
                    const isExpandable = item.subItems.length > 0 || Object.values(item.fields).some(Boolean);
                    return (
                        <div key={item.id}>
                            {/* Main item row */}
                            <div
                                className={`group flex items-center gap-2 px-3 transition-colors ${isExpandable ? 'cursor-pointer hover:bg-gray-50 dark:hover:bg-gray-700/40' : 'hover:bg-gray-50 dark:hover:bg-gray-700/40'}`}
                                style={{ height: CATEGORY_ITEM_ROW_H }}
                                onClick={isExpandable ? () => data.onToggleSubItem(item.id) : undefined}
                            >
                                {/* Expand chevron or item index */}
                                {isExpandable ? (
                                    <span className="w-4 shrink-0 flex items-center justify-center">
                                        {isItemExpanded
                                            ? <ChevronDown className="h-3 w-3 text-gray-400 dark:text-gray-500" />
                                            : <ChevronRight className="h-3 w-3 text-gray-400 dark:text-gray-500" />}
                                    </span>
                                ) : (
                                    <span className="text-xs text-gray-400 dark:text-gray-500 w-4 text-right shrink-0 font-mono">
                                        {idx + 1}
                                    </span>
                                )}
                                <span className="text-xs text-gray-700 dark:text-gray-300 truncate flex-1">
                                    {item.label}
                                </span>
                                {item.subItems.length > 0 && (
                                    <span className="text-[10px] text-gray-400 dark:text-gray-500 shrink-0 tabular-nums">
                                        {item.subItems.length}
                                    </span>
                                )}
                                {/* Edit/Delete actions — visible on hover */}
                                <div className="flex items-center gap-0.5 opacity-0 group-hover:opacity-100 transition-opacity shrink-0">
                                    <button
                                        className="p-1 rounded hover:bg-gray-200 dark:hover:bg-gray-600 text-gray-400 hover:text-blue-500 transition-colors"
                                        onClick={(e) => {
                                            e.stopPropagation();
                                            console.log('[CategoryGroup] Edit:', data.resumeId, data.sectionKey, idx);
                                        }}
                                        title="Edit item"
                                    >
                                        <Pencil className="h-3 w-3" />
                                    </button>
                                    <button
                                        className="p-1 rounded hover:bg-gray-200 dark:hover:bg-gray-600 text-gray-400 hover:text-red-500 transition-colors"
                                        onClick={(e) => {
                                            e.stopPropagation();
                                            console.log('[CategoryGroup] Delete:', data.resumeId, data.sectionKey, idx);
                                        }}
                                        title="Delete item"
                                    >
                                        <Trash2 className="h-3 w-3" />
                                    </button>
                                </div>
                            </div>

                            {/* Expanded structured mini-card */}
                            {isItemExpanded && (
                                <div className="mx-2 mb-2 mt-1 rounded-lg border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-800/90 overflow-hidden shadow-sm"
                                    style={{ borderLeftWidth: 3, borderLeftColor: 'currentColor' }}
                                >
                                    {/* ── Section-aware card header ── */}
                                    {data.sectionKey === 'workExperience' && (
                                        <div className="px-3 py-2 bg-gray-50/80 dark:bg-gray-700/30 border-b border-gray-100 dark:border-gray-700/50">
                                            <div className="text-xs font-semibold text-gray-800 dark:text-gray-200">
                                                {item.fields.roleName ?? item.label}
                                            </div>
                                            <div className="flex items-center gap-1.5 mt-0.5 flex-wrap">
                                                {item.fields.organization && (
                                                    <span className="text-[11px] text-gray-500 dark:text-gray-400">
                                                        {item.fields.organization}
                                                    </span>
                                                )}
                                                {(item.fields.startDate || item.fields.endDate) && (
                                                    <>
                                                        <span className="text-[10px] text-gray-300 dark:text-gray-600">·</span>
                                                        <span className="text-[10px] text-gray-400 dark:text-gray-500 tabular-nums">
                                                            {item.fields.startDate ?? '?'} – {item.fields.endDate ?? 'Present'}
                                                        </span>
                                                    </>
                                                )}
                                                {item.fields.employmentType && (
                                                    <>
                                                        <span className="text-[10px] text-gray-300 dark:text-gray-600">·</span>
                                                        <span className="text-[10px] text-gray-400 dark:text-gray-500">
                                                            {item.fields.employmentType}
                                                        </span>
                                                    </>
                                                )}
                                            </div>
                                        </div>
                                    )}
                                    {data.sectionKey === 'education' && (
                                        <div className="px-3 py-2 bg-gray-50/80 dark:bg-gray-700/30 border-b border-gray-100 dark:border-gray-700/50">
                                            <div className="text-xs font-semibold text-gray-800 dark:text-gray-200">
                                                {[item.fields.degree, item.fields.field].filter(Boolean).join(', ') || 'Degree'}
                                            </div>
                                            <div className="flex items-center gap-1.5 mt-0.5">
                                                {item.fields.institution && (
                                                    <span className="text-[11px] text-gray-500 dark:text-gray-400">
                                                        {item.fields.institution}
                                                    </span>
                                                )}
                                                {item.fields.graduationDate && (
                                                    <>
                                                        <span className="text-[10px] text-gray-300 dark:text-gray-600">·</span>
                                                        <span className="text-[10px] text-gray-400 dark:text-gray-500 tabular-nums">
                                                            {item.fields.graduationDate}
                                                        </span>
                                                    </>
                                                )}
                                            </div>
                                        </div>
                                    )}
                                    {data.sectionKey === 'person' && (
                                        <div className="px-3 py-2 bg-gray-50/80 dark:bg-gray-700/30 border-b border-gray-100 dark:border-gray-700/50">
                                            <div className="text-xs font-semibold text-gray-800 dark:text-gray-200">
                                                {item.fields.name ?? item.label}
                                            </div>
                                            <div className="flex items-center gap-1.5 mt-0.5 flex-wrap">
                                                {item.fields.email && (
                                                    <span className="text-[10px] text-gray-400 dark:text-gray-500">{item.fields.email}</span>
                                                )}
                                                {item.fields.phone && (
                                                    <>
                                                        <span className="text-[10px] text-gray-300 dark:text-gray-600">·</span>
                                                        <span className="text-[10px] text-gray-400 dark:text-gray-500">{item.fields.phone}</span>
                                                    </>
                                                )}
                                            </div>
                                        </div>
                                    )}

                                    {/* ── Sub-item bullets (responsibilities, etc.) ── */}
                                    {item.subItems.length > 0 && (
                                        <div className="divide-y divide-gray-50 dark:divide-gray-700/30">
                                            {item.subItems.map((sub, si) => (
                                                <div
                                                    key={`${item.id}-sub-${si}`}
                                                    className="group/sub flex gap-2 px-3 py-1.5 hover:bg-gray-50/80 dark:hover:bg-gray-700/20 transition-colors"
                                                >
                                                    <span className="text-[10px] text-gray-300 dark:text-gray-600 w-3 text-right shrink-0 font-mono pt-0.5">
                                                        {si + 1}
                                                    </span>
                                                    <span className="text-[11px] text-gray-600 dark:text-gray-400 flex-1 leading-relaxed whitespace-normal">
                                                        {sub}
                                                    </span>
                                                    {/* Sub-item edit/delete */}
                                                    <div className="flex items-start gap-0.5 opacity-0 group-hover/sub:opacity-100 transition-opacity shrink-0 pt-0.5">
                                                        <button
                                                            className="p-0.5 rounded hover:bg-gray-200 dark:hover:bg-gray-600 text-gray-300 hover:text-blue-500 transition-colors"
                                                            onClick={(e) => {
                                                                e.stopPropagation();
                                                                console.log('[CategoryGroup] Edit sub:', data.resumeId, data.sectionKey, idx, si);
                                                            }}
                                                            title="Edit sub-item"
                                                        >
                                                            <Pencil className="h-2.5 w-2.5" />
                                                        </button>
                                                        <button
                                                            className="p-0.5 rounded hover:bg-gray-200 dark:hover:bg-gray-600 text-gray-300 hover:text-red-500 transition-colors"
                                                            onClick={(e) => {
                                                                e.stopPropagation();
                                                                console.log('[CategoryGroup] Delete sub:', data.resumeId, data.sectionKey, idx, si);
                                                            }}
                                                            title="Delete sub-item"
                                                        >
                                                            <Trash2 className="h-2.5 w-2.5" />
                                                        </button>
                                                    </div>
                                                </div>
                                            ))}
                                        </div>
                                    )}
                                </div>
                            )}
                        </div>
                    );
                })}
            </div>
        </div>
    );
};

/**
 * Level-1 child node representing a grouped resume data item
 * (e.g. one work experience entry). Has a source handle on the right
 * and can be expanded to reveal sub-items (responsibilities, etc.).
 */
const ResumeChildNode: React.FC<NodeProps<Node<ResumeChildData>>> = ({ data }) => {
    const Icon = ICON_MAP[data.sectionKey] ?? FileText;
    const colorCls = SECTION_COLOR[data.sectionKey] ?? 'text-gray-400';
    return (
        <div className="flex items-center gap-2 rounded-lg border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-800 px-3 py-1.5 shadow-sm cursor-pointer"
            style={{ width: CHILD_NODE_W, maxWidth: CHILD_NODE_W }}
        >
            {(data.targetHandles ?? []).map((h) => (
                <Handle
                    key={h.id}
                    id={h.id}
                    type="target"
                    position={Position.Left}
                    className="!w-2.5 !h-2.5 !bg-gray-300 dark:!bg-gray-600 !border-2 !border-gray-200 dark:!border-gray-700"
                    style={h.y != null ? { top: h.y } : undefined}
                />
            ))}
            <Icon className={`h-3.5 w-3.5 shrink-0 ${colorCls}`} />
            <span className="text-xs text-gray-700 dark:text-gray-300 truncate flex-1">
                {data.label}
            </span>
            {/* Expand indicator — only shown if sub-items exist */}
            {data.subItemCount > 0 && (
                <span className="flex items-center gap-0.5 text-[10px] text-gray-400 dark:text-gray-500 shrink-0">
                    {data.expanded ? <ChevronDown className="h-2.5 w-2.5" /> : <ChevronRight className="h-2.5 w-2.5" />}
                    {data.subItemCount}
                </span>
            )}
            {(data.sourceHandles ?? []).map((h) => (
                <Handle
                    key={h.id}
                    id={h.id}
                    type="source"
                    position={Position.Right}
                    className="!w-2.5 !h-2.5 !bg-gray-300 dark:!bg-gray-600 !border-2 !border-gray-200 dark:!border-gray-700"
                    style={h.y != null ? { top: h.y } : undefined}
                />
            ))}
        </div>
    );
};

// ── ResumeGrandchildNode (level 2 — leaf bullet items) ──────

/**
 * Level-2 grandchild node representing a single sub-item
 * (e.g. one responsibility bullet). Leaf node with a source handle.
 */
const ResumeGrandchildNode: React.FC<NodeProps<Node<ResumeGrandchildData>>> = ({ data }) => {
    const colorCls = SECTION_COLOR[data.sectionKey] ?? 'text-gray-400';
    return (
        <div className="flex items-center gap-2 rounded-md border border-gray-100 dark:border-gray-700/60 bg-gray-50 dark:bg-gray-800/80 px-2.5 py-1 shadow-xs"
            style={{ width: GRANDCHILD_NODE_W, maxWidth: GRANDCHILD_NODE_W }}
        >
            {(data.targetHandles ?? []).map((h) => (
                <Handle
                    key={h.id}
                    id={h.id}
                    type="target"
                    position={Position.Left}
                    className="!w-2 !h-2 !bg-gray-200 dark:!bg-gray-700 !border-2 !border-gray-100 dark:!border-gray-700"
                    style={h.y != null ? { top: h.y } : undefined}
                />
            ))}
            <span className={`text-[10px] shrink-0 ${colorCls}`}>•</span>
            <span className="text-[11px] text-gray-600 dark:text-gray-400 truncate flex-1">
                {data.label}
            </span>
            {(data.sourceHandles ?? []).map((h) => (
                <Handle
                    key={h.id}
                    id={h.id}
                    type="source"
                    position={Position.Right}
                    className="!w-2 !h-2 !bg-gray-200 dark:!bg-gray-700 !border-2 !border-gray-100 dark:!border-gray-700"
                    style={h.y != null ? { top: h.y } : undefined}
                />
            ))}
        </div>
    );
};

// ── SectionGroupNode (subflow parent) ───────────────────────

/**
 * Section group node that computes its display from incoming connections.
 *
 * Uses `useNodeConnections` to discover which nodes are wired into this
 * group's target handle, then `useNodesData` to read each source node's
 * label. The list of labels is rendered inside the group box so users
 * can see exactly which resume items feed into this section.
 */
const SectionGroupNode: React.FC<NodeProps<Node<SectionGroupData>>> = ({ data }) => {
    const Icon = ICON_MAP[data.iconKey] ?? FileText;
    const items = data.aggregatedItems;

    return (
        <div
            className="rounded-xl border-2 border-dashed border-gray-300 dark:border-gray-600 bg-white/60 dark:bg-gray-800/40 backdrop-blur-sm relative"
            style={{ width: SECTION_GROUP_W, minHeight: SECTION_GROUP_HEADER_H + 8 }}
        >
            {(data.targetHandles ?? []).map((h) => (
                <Handle
                    key={h.id}
                    id={h.id}
                    type="target"
                    position={Position.Left}
                    className="!w-2.5 !h-2.5 !bg-gray-300 dark:!bg-gray-600 !border-2 !border-gray-200 dark:!border-gray-700"
                    style={h.y != null ? { top: h.y } : undefined}
                />
            ))}
            <div className="absolute -top-3 left-3 flex items-center gap-1.5 px-2 py-0.5 rounded-md bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700">
                <div className={`flex h-4 w-4 items-center justify-center rounded ${data.colorBg}`}>
                    <Icon className={`h-2.5 w-2.5 ${data.colorText}`} />
                </div>
                <span className="text-[10px] font-semibold text-gray-600 dark:text-gray-300 uppercase tracking-wider">
                    {data.label}
                </span>
                {items.length > 0 && (
                    <span className="text-[9px] font-medium text-gray-400 dark:text-gray-500 ml-1">
                        ({items.length})
                    </span>
                )}
            </div>
            {items.length > 0 && (
                <div className="pt-5 px-3 pb-2 flex flex-col gap-0.5">
                    {items.map((item, i) => (
                        <div
                            key={`${item.resumeId}-${i}`}
                            className="text-[10px] text-gray-500 dark:text-gray-400 truncate flex items-center gap-1.5"
                            style={{ height: SECTION_GROUP_ITEM_H }}
                        >
                            <span className={`inline-block w-1.5 h-1.5 rounded-full shrink-0 ${data.colorBg}`} />
                            <span className="truncate">{item.label}</span>
                        </div>
                    ))}
                </div>
            )}
            {(data.sourceHandles ?? []).map((h) => (
                <Handle
                    key={h.id}
                    id={h.id}
                    type="source"
                    position={Position.Right}
                    className="!w-2.5 !h-2.5 !bg-gray-300 dark:!bg-gray-600 !border-2 !border-gray-200 dark:!border-gray-700"
                    style={h.y != null ? { top: h.y } : undefined}
                />
            ))}
        </div>
    );
};

// ── SectionPlaceholderNode (subflow child) ──────────────────

const SectionPlaceholderNode: React.FC<NodeProps<Node<SectionPlaceholderData>>> = ({ data }) => (
    <div className="flex items-center gap-2 rounded-lg border border-gray-200 dark:border-gray-700 bg-gray-50 dark:bg-gray-800 px-3 py-2 shadow-sm"
        style={{ width: SECTION_GROUP_W - SECTION_CHILD_PAD * 2 }}
    >
        {(data.targetHandles ?? []).map((h) => (
            <Handle
                key={h.id}
                id={h.id}
                type="target"
                position={Position.Left}
                className="!w-2.5 !h-2.5 !bg-gray-300 dark:!bg-gray-600 !border-2 !border-gray-200 dark:!border-gray-700"
                style={h.y != null ? { top: h.y } : undefined}
            />
        ))}
        <Globe className="h-3.5 w-3.5 text-gray-400 shrink-0" />
        <span className="text-xs text-gray-400 dark:text-gray-500 italic truncate">
            {data.label}
        </span>
        {(data.sourceHandles ?? []).map((h) => (
            <Handle
                key={h.id}
                id={h.id}
                type="source"
                position={Position.Right}
                className="!w-2.5 !h-2.5 !bg-gray-300 dark:!bg-gray-600 !border-2 !border-gray-200 dark:!border-gray-700"
                style={h.y != null ? { top: h.y } : undefined}
            />
        ))}
    </div>
);

// ── StructuredResumeNode ────────────────────────────────────

const StructuredResumeNode: React.FC<NodeProps<Node<StructuredResumeData>>> = ({ data }) => {
    return (
        <div className="flex flex-col items-center gap-3 rounded-2xl border-2 border-emerald-200 dark:border-emerald-700 bg-emerald-50/90 dark:bg-emerald-950/60 shadow-lg px-6 py-6 backdrop-blur-sm"
            style={{ width: 280 }}
        >
            {(data.targetHandles ?? []).map((h) => (
                <Handle
                    key={h.id}
                    id={h.id}
                    type="target"
                    position={Position.Left}
                    className="!w-2.5 !h-2.5 !bg-emerald-400 !border-2 !border-emerald-300 dark:!border-emerald-600"
                    style={h.y != null ? { top: h.y } : undefined}
                />
            ))}
            <div className="flex h-14 w-14 items-center justify-center rounded-xl bg-emerald-100 dark:bg-emerald-800/60 text-emerald-600 dark:text-emerald-300">
                <FileText className="h-7 w-7" />
            </div>
            <p className="text-sm font-semibold text-gray-900 dark:text-white text-center">
                Structured Resume
            </p>
            <p className="text-xs text-emerald-600 dark:text-emerald-400 font-medium">
                {data.sectionCount} section{data.sectionCount !== 1 ? 's' : ''}
            </p>
            {(data.sourceHandles ?? []).map((h) => (
                <Handle
                    key={h.id}
                    id={h.id}
                    type="source"
                    position={Position.Right}
                    className="!w-2.5 !h-2.5 !bg-emerald-400 !border-2 !border-emerald-300 dark:!border-emerald-600"
                    style={h.y != null ? { top: h.y } : undefined}
                />
            ))}
        </div>
    );
};

// ── JobPostingCardNode (right terminal) ─────────────────────

/**
 * Right-side terminal node representing the parsed job posting.
 * Mirrors StructuredResumeNode on the left but uses violet/purple theming
 * and displays the job title and company name.
 */
const JobPostingCardNode: React.FC<NodeProps<Node<JobPostingCardData>>> = ({ data }) => {
    return (
        <div className="flex flex-col items-center gap-3 rounded-2xl border-2 border-violet-200 dark:border-violet-700 bg-violet-50/90 dark:bg-violet-950/60 shadow-lg px-6 py-6 backdrop-blur-sm"
            style={{ width: JOB_CARD_W }}
        >
            {(data.targetHandles ?? []).map((h) => (
                <Handle
                    key={h.id}
                    id={h.id}
                    type="target"
                    position={Position.Left}
                    className="!w-2.5 !h-2.5 !bg-violet-400 !border-2 !border-violet-300 dark:!border-violet-600"
                    style={h.y != null ? { top: h.y } : undefined}
                />
            ))}
            <div className="flex h-14 w-14 items-center justify-center rounded-xl bg-violet-100 dark:bg-violet-800/60 text-violet-600 dark:text-violet-300">
                <Building2 className="h-7 w-7" />
            </div>
            <p className="text-sm font-semibold text-gray-900 dark:text-white text-center leading-tight max-w-[280px]">
                {data.jobTitle}
            </p>
            <p className="text-xs text-violet-600 dark:text-violet-400 font-medium">
                {data.company}
            </p>
            {data.location && (
                <p className="text-[10px] text-gray-500 dark:text-gray-400">
                    {data.location}
                </p>
            )}
            <p className="text-[10px] text-violet-500 dark:text-violet-500 font-medium mt-1">
                {data.sectionCount} requirement categor{data.sectionCount !== 1 ? 'ies' : 'y'}
            </p>
            {(data.sourceHandles ?? []).map((h) => (
                <Handle
                    key={h.id}
                    id={h.id}
                    type="source"
                    position={Position.Right}
                    className="!w-2.5 !h-2.5 !bg-violet-400 !border-2 !border-violet-300 dark:!border-violet-600"
                    style={h.y != null ? { top: h.y } : undefined}
                />
            ))}
        </div>
    );
};

// ── JobCategoryGroupNode ────────────────────────────────────

/**
 * Groups job posting requirement items by section (e.g. all required skills).
 * Mirrors CategoryGroupNode on the resume side but uses violet/purple theming
 * and shows required/preferred badges on each item.
 */
const JobCategoryGroupNode: React.FC<NodeProps<Node<JobCategoryGroupNodeData>>> = ({ data }) => {
    const Icon = ICON_MAP[data.sectionKey] ?? FileText;

    return (
        <div
            className="rounded-xl border-2 border-violet-200/80 dark:border-violet-700/60 bg-white/80 dark:bg-gray-800/60 backdrop-blur-sm shadow-md"
            style={{ width: JOB_CAT_GROUP_W }}
        >
            {(data.targetHandles ?? []).map((h) => (
                <Handle
                    key={h.id}
                    id={h.id}
                    type="target"
                    position={Position.Left}
                    className="!w-2.5 !h-2.5 !bg-violet-300 dark:!bg-violet-600 !border-2 !border-violet-200 dark:!border-violet-700"
                    style={h.y != null ? { top: h.y } : undefined}
                />
            ))}
            {/* Header */}
            <div className="flex items-center gap-2 px-3 py-2 border-b border-violet-100 dark:border-violet-800/40">
                <div className={`flex h-5 w-5 items-center justify-center rounded ${data.colorBg}`}>
                    <Icon className={`h-3 w-3 ${data.colorText}`} />
                </div>
                <span className="text-xs font-semibold text-gray-700 dark:text-gray-200 truncate">
                    {data.label}
                </span>
                <span className="text-[9px] font-medium text-violet-500 dark:text-violet-400 ml-auto shrink-0">
                    {data.items.length} item{data.items.length !== 1 ? 's' : ''}
                </span>
            </div>
            {/* Items */}
            <div className="px-3 py-1.5 flex flex-col gap-0.5">
                {data.items.map((item) => (
                    <div
                        key={item.id}
                        className="flex items-center gap-2 text-[11px] text-gray-600 dark:text-gray-300"
                        style={{ height: JOB_CAT_ITEM_ROW_H }}
                    >
                        <span className={`inline-block w-1.5 h-1.5 rounded-full shrink-0 ${item.requirementLevel === 'required'
                            ? 'bg-rose-400 dark:bg-rose-500'
                            : 'bg-amber-400 dark:bg-amber-500'
                            }`} />
                        <span className="truncate flex-1">{item.label}</span>
                        <span className={`text-[8px] font-semibold uppercase tracking-wider shrink-0 px-1.5 py-0.5 rounded ${item.requirementLevel === 'required'
                            ? 'text-rose-600 dark:text-rose-400 bg-rose-50 dark:bg-rose-900/30'
                            : 'text-amber-600 dark:text-amber-400 bg-amber-50 dark:bg-amber-900/30'
                            }`}>
                            {item.requirementLevel ?? 'req'}
                        </span>
                    </div>
                ))}
            </div>
            {(data.sourceHandles ?? []).map((h) => (
                <Handle
                    key={h.id}
                    id={h.id}
                    type="source"
                    position={Position.Right}
                    className="!w-2.5 !h-2.5 !bg-violet-300 dark:!bg-violet-600 !border-2 !border-violet-200 dark:!border-violet-700"
                    style={h.y != null ? { top: h.y } : undefined}
                />
            ))}
        </div>
    );
};

// ── OptimizerNode (CTA node for triggering resume optimization) ─

/**
 * Call-to-action node that triggers AI resume optimization.
 * Connects to both the structured resume and job posting card,
 * displaying a "Generate" button and progress/result state.
 */
const OptimizerNode: React.FC<NodeProps<Node<OptimizerNodeData>>> = ({ data }) => {
    const statusConfig = {
        idle: {
            label: 'Generate Optimized Resume',
            sublabel: 'Combine your experience with job requirements',
            canClick: true,
        },
        generating: {
            label: 'Optimizing...',
            sublabel: 'Analyzing requirements and matching skills',
            canClick: false,
        },
        done: {
            label: 'Resume Generated!',
            sublabel: 'Your optimized resume is ready',
            canClick: false,
        },
        error: {
            label: 'Generation Failed',
            sublabel: data.errorMessage ?? 'Something went wrong',
            canClick: true,
        },
    };
    const cfg = statusConfig[data.status];

    return (
        <div
            className={`flex flex-col items-center gap-3 rounded-2xl border-2 shadow-lg px-6 py-6 backdrop-blur-sm transition-all duration-300 ${data.status === 'done'
                ? 'border-green-300 dark:border-green-700 bg-green-50/90 dark:bg-green-950/60'
                : data.status === 'error'
                    ? 'border-red-300 dark:border-red-700 bg-red-50/90 dark:bg-red-950/60'
                    : 'border-purple-300 dark:border-purple-700 bg-gradient-to-br from-purple-50/90 to-violet-50/90 dark:from-purple-950/60 dark:to-violet-950/60'
                }`}
            style={{ width: OPTIMIZER_NODE_W }}
        >
            {(data.targetHandles ?? []).map((h) => (
                <Handle
                    key={h.id}
                    id={h.id}
                    type="target"
                    position={Position.Left}
                    className="!w-2.5 !h-2.5 !bg-purple-400 !border-2 !border-purple-300 dark:!border-purple-600"
                    style={h.y != null ? { top: h.y } : undefined}
                />
            ))}

            {/* Icon */}
            <div className={`flex h-14 w-14 items-center justify-center rounded-xl transition-colors ${data.status === 'done'
                ? 'bg-green-100 dark:bg-green-800/60 text-green-600 dark:text-green-300'
                : data.status === 'error'
                    ? 'bg-red-100 dark:bg-red-800/60 text-red-600 dark:text-red-300'
                    : 'bg-purple-100 dark:bg-purple-800/60 text-purple-600 dark:text-purple-300'
                }`}>
                {data.status === 'generating'
                    ? <Loader2 className="h-7 w-7 animate-spin" />
                    : <Sparkles className="h-7 w-7" />}
            </div>

            {/* Label */}
            <p className="text-sm font-semibold text-gray-900 dark:text-white text-center">
                {cfg.label}
            </p>
            <p className={`text-xs font-medium text-center ${data.status === 'done'
                ? 'text-green-600 dark:text-green-400'
                : data.status === 'error'
                    ? 'text-red-600 dark:text-red-400'
                    : 'text-purple-600 dark:text-purple-400'
                }`}>
                {cfg.sublabel}
            </p>

            {/* CTA Button */}
            {cfg.canClick && (
                <button
                    onClick={data.onGenerate}
                    className={`mt-1 px-4 py-2 rounded-lg text-xs font-semibold transition-all cursor-pointer ${data.status === 'error'
                        ? 'bg-red-600 hover:bg-red-700 text-white'
                        : 'bg-purple-600 hover:bg-purple-700 text-white shadow-md hover:shadow-lg'
                        }`}
                >
                    {data.status === 'error' ? '↻ Retry' : '✨ Generate'}
                </button>
            )}

            {(data.sourceHandles ?? []).map((h) => (
                <Handle
                    key={h.id}
                    id={h.id}
                    type="source"
                    position={Position.Right}
                    className="!w-2.5 !h-2.5 !bg-purple-400 !border-2 !border-purple-300 dark:!border-purple-600"
                    style={h.y != null ? { top: h.y } : undefined}
                />
            ))}
        </div>
    );
};

// ── GeneratedResumeNode (animated result node) ──────────────

/**
 * Result node that appears after the optimizer completes successfully.
 * Animates in with a fade + scale effect and links to the generated resume.
 */
const GeneratedResumeNode: React.FC<NodeProps<Node<GeneratedResumeNodeData>>> = ({ data }) => {
    return (
        <div
            className="flex flex-col items-center gap-3 rounded-2xl border-2 border-green-200 dark:border-green-700 bg-green-50/90 dark:bg-green-950/60 shadow-lg px-6 py-5 backdrop-blur-sm animate-in fade-in zoom-in-95 duration-500"
            style={{ width: GENERATED_RESUME_W }}
        >
            {(data.targetHandles ?? []).map((h) => (
                <Handle
                    key={h.id}
                    id={h.id}
                    type="target"
                    position={Position.Left}
                    className="!w-2.5 !h-2.5 !bg-green-400 !border-2 !border-green-300 dark:!border-green-600"
                    style={h.y != null ? { top: h.y } : undefined}
                />
            ))}
            <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-green-100 dark:bg-green-800/60 text-green-600 dark:text-green-300">
                <FileText className="h-6 w-6" />
            </div>
            <p className="text-sm font-semibold text-gray-900 dark:text-white text-center leading-tight max-w-[260px]">
                {data.resumeTitle}
            </p>
            <p className="text-[10px] text-green-600 dark:text-green-400 font-medium">
                {data.sectionCount} section{data.sectionCount !== 1 ? 's' : ''} • Optimized
            </p>
            <a
                href={`/resumes/${data.resumeId}`}
                className="inline-flex items-center gap-1 text-xs text-green-700 dark:text-green-300 hover:underline font-medium"
            >
                <ExternalLink className="h-3 w-3" />
                View Resume
            </a>
        </div>
    );
};

// ── Node type registry ──────────────────────────────────────
const nodeTypes = {
    flowRoot: FlowRootNode,
    resumeCard: ResumeCardNode,
    resumeChild: ResumeChildNode,
    resumeGrandchild: ResumeGrandchildNode,
    categoryGroup: CategoryGroupNode,
    sectionGroup: SectionGroupNode,
    sectionPlaceholder: SectionPlaceholderNode,
    structuredResume: StructuredResumeNode,
    jobPostingCard: JobPostingCardNode,
    jobCategoryGroup: JobCategoryGroupNode,
    optimizerNode: OptimizerNode,
    generatedResume: GeneratedResumeNode,
};

// ── DeletableEdge (custom bezier edge with delete button) ───

/**
 * Custom bezier edge that renders a small delete button (×) at the edge
 * midpoint. The button appears on hover/selection and removes the edge
 * when clicked. Also supports deletion via the Delete/Backspace key
 * when the edge is selected.
 */
const DeletableEdge = memo(function DeletableEdge(props: EdgeProps) {
    const {
        id,
        sourceX,
        sourceY,
        targetX,
        targetY,
        sourcePosition,
        targetPosition,
        style,
        selected,
    } = props;

    const { setEdges } = useReactFlow();

    const [edgePath, labelX, labelY] = getBezierPath({
        sourceX,
        sourceY,
        targetX,
        targetY,
        sourcePosition,
        targetPosition,
    });

    const handleDelete = useCallback(
        (event: React.MouseEvent) => {
            event.stopPropagation();
            setEdges((eds) => eds.filter((e) => e.id !== id));
        },
        [id, setEdges],
    );

    return (
        <>
            <BaseEdge id={id} path={edgePath} style={style} />
            <EdgeToolbar
                edgeId={id}
                x={labelX}
                y={labelY}
                isVisible={selected ?? false}
            >
                <button
                    onClick={handleDelete}
                    className="flex items-center justify-center w-5 h-5 rounded-full bg-red-500 hover:bg-red-600 text-white shadow-md transition-colors cursor-pointer"
                    title="Delete edge"
                >
                    <X className="w-3 h-3" />
                </button>
            </EdgeToolbar>
        </>
    );
});

const edgeTypes = {
    deletable: DeletableEdge,
};

// ── Props ───────────────────────────────────────────────────

export interface FlowCanvasProps {
    /** The flow document. */
    flow: FlowDoc;
    /** Lightweight resume index entries (for card display). */
    resumes: ResumeIndexEntry[];
    /** Full ResumeNode data (for expansion children). */
    fullNodes: ResumeNodeType[];
    /** Firebase user ID. */
    uid: string;
    /** Currently active section type filter keys. */
    activeFilters: Set<string>;
    /** Parsed structured job posting data (from AI pipeline). */
    jobPostingStructured?: StructuredJobPostingResponse | null;
    /** Persisted graph UI state to hydrate on mount. */
    initialGraphState?: FlowGraphState;
    /** Called whenever the graph UI state changes so it can be saved. */
    onGraphStateChange?: (state: FlowGraphState) => void;
    /** Ref that will be populated with a reset-layout callback the parent can invoke. */
    onResetLayoutRef?: React.MutableRefObject<(() => void) | null>;
    /** Callback to trigger AI resume optimization. Returns the generated resume ID on success. */
    onOptimize?: () => Promise<{ resumeId: string; resumeTitle: string; sectionCount: number } | null>;
}

/**
 * 5-column infinite canvas with expandable resume nodes, laid out by ELK.js.
 *
 * Flow → Resume Cards → Children → Section Blocks → Structured Resume
 *
 * Two-level expansion:
 * - Level 0: Resume card → click to expand level-1 children (e.g. jobs, skills)
 * - Level 1: Child node → click to expand level-2 grandchildren (e.g. responsibilities)
 *   Only children with sub-items show the expand chevron.
 *
 * ELK's layered algorithm (direction: RIGHT) automatically computes optimal
 * positions for all nodes based on the edge graph.
 */
const FlowCanvas: React.FC<FlowCanvasProps> = ({ flow, resumes, fullNodes, uid, activeFilters, jobPostingStructured, initialGraphState, onGraphStateChange, onResetLayoutRef, onOptimize }) => {
    const [resetKey, setResetKey] = useState(0);
    /** Set of expanded resume card IDs (level 0 → level 1). */
    const [expandedResumes, setExpandedResumes] = useState<Set<string>>(
        () => new Set(initialGraphState?.expandedResumes ?? []),
    );
    /** Set of expanded child node IDs (level 1 → level 2). */
    const [expandedChildren, setExpandedChildren] = useState<Set<string>>(
        () => new Set(initialGraphState?.expandedChildren ?? []),
    );
    /** Set of expanded sub-item IDs within category group nodes. */
    const [expandedSubItems, setExpandedSubItems] = useState<Set<string>>(
        () => new Set(initialGraphState?.expandedSubItems ?? []),
    );

    /** Ref to the saved viewport so LayoutFlow can restore instead of fitView. */
    const savedViewportRef = useRef(initialGraphState?.viewport);

    /**
     * Persisted list of optimizer-generated resumes.
     * Initialized from graphState so results survive page navigation.
     */
    const [generatedResumes, setGeneratedResumes] = useState<
        Array<{ resumeId: string; resumeTitle: string; sectionCount: number }>
    >(() => initialGraphState?.generatedResumes ?? []);

    /** Tracks only the current generation attempt (idle/generating/error). */
    const [optimizerStatus, setOptimizerStatus] = useState<{
        status: OptimizerStatus;
        errorMessage?: string;
    }>({ status: 'idle' });

    /** Trigger the optimization callback, append result to the persisted list. */
    const handleOptimize = useCallback(async () => {
        if (!onOptimize) return;
        setOptimizerStatus({ status: 'generating' });
        try {
            const result = await onOptimize();
            if (result) {
                setGeneratedResumes(prev => [
                    ...prev,
                    {
                        resumeId: result.resumeId,
                        resumeTitle: result.resumeTitle,
                        sectionCount: result.sectionCount,
                    },
                ]);
                setOptimizerStatus({ status: 'idle' });
            } else {
                setOptimizerStatus({ status: 'error', errorMessage: 'Optimization returned no result' });
            }
        } catch (e) {
            setOptimizerStatus({
                status: 'error',
                errorMessage: e instanceof Error ? e.message : 'Unknown error',
            });
        }
    }, [onOptimize]);

    const toggleResumeExpand = useCallback((resumeId: string) => {
        setExpandedResumes(prev => {
            const next = new Set(prev);
            if (next.has(resumeId)) next.delete(resumeId);
            else next.add(resumeId);
            return next;
        });
    }, []);

    const toggleChildExpand = useCallback((childId: string) => {
        setExpandedChildren(prev => {
            const next = new Set(prev);
            if (next.has(childId)) next.delete(childId);
            else next.add(childId);
            return next;
        });
    }, []);

    const toggleSubItemExpand = useCallback((itemId: string) => {
        setExpandedSubItems(prev => {
            const next = new Set(prev);
            if (next.has(itemId)) next.delete(itemId);
            else next.add(itemId);
            return next;
        });
    }, []);

    // Pre-compute children for each resume
    const childrenByResume = useMemo(() => {
        const map = new Map<string, ResumeChildItem[]>();
        fullNodes.forEach(node => {
            map.set(node.id, extractChildren(node));
        });
        return map;
    }, [fullNodes]);

    /**
     * Build the unpositioned graph (nodes + edges) from the current state.
     * Positions are placeholder {0,0} — ELK will compute the real ones.
     * Each node carries `width` and `height` for ELK to use.
     */
    const { initialNodes, initialEdges } = useMemo(() => {
        const allNodes: Node[] = [];
        const allEdges: Edge[] = [];

        const activeFilterArr = Array.from(activeFilters);
        const filteredBlocks = SECTION_BLOCKS.filter(b => activeFilters.has(b.key));

        // ── Layer 0: Flow root ──────────────────────────────
        // Semantic handles: one shared source handle for all outgoing resume edges.
        allNodes.push({
            id: 'flow-root',
            type: 'flowRoot',
            position: { x: 0, y: 0 },
            data: {
                title: flow.title,
                resumeCount: resumes.length,
                sourceHandles: [{ id: 'flow-root-out' }],
                targetHandles: [],
            },
            draggable: true,
            selectable: true,
            width: FLOW_NODE_W,
            height: FLOW_NODE_H,
        });

        // ── Layer 3: Section block groups (singleton per key) ──
        // Created before resume iteration so edges can reference them.
        // Pre-compute aggregated items per section key
        // from ALL resumes (not just expanded) for section group display.
        const sectionItems = new Map<string, { label: string; resumeId: string }[]>();
        resumes.forEach((r) => {
            const children = childrenByResume.get(r.id) ?? [];
            children.filter(c => activeFilters.has(c.sectionKey)).forEach(c => {
                const list = sectionItems.get(c.sectionKey) ?? [];
                list.push({ label: c.label, resumeId: r.id });
                sectionItems.set(c.sectionKey, list);
            });
        });

        filteredBlocks.forEach((block) => {
            const groupId = `section-group-${block.key}`;
            const items = sectionItems.get(block.key) ?? [];
            const sectionH = Math.max(
                SECTION_GROUP_HEADER_H + 8,
                SECTION_GROUP_HEADER_H + items.length * SECTION_GROUP_ITEM_H + 12,
            );

            // Semantic handles: one shared target for all incoming edges,
            // one shared source for the outgoing edge to structured-resume.
            allNodes.push({
                id: groupId,
                type: 'sectionGroup',
                position: { x: 0, y: 0 },
                data: {
                    label: block.label,
                    iconKey: block.key,
                    colorBg: block.color.bg,
                    colorText: block.color.text,
                    aggregatedItems: items,
                    sourceHandles: [{ id: `${groupId}-out` }],
                    targetHandles: [{ id: `${groupId}-in` }],
                },
                draggable: true,
                selectable: true,
                width: SECTION_GROUP_W,
                height: sectionH,
                style: { width: SECTION_GROUP_W, height: sectionH },
            });

            // Section group → structured resume edge
            allEdges.push({
                id: `edge-sec-${block.key}`,
                source: groupId,
                sourceHandle: `${groupId}-out`,
                target: 'structured-resume',
                targetHandle: `in-${block.key}`,
                type: 'deletable',

                style: { stroke: '#6ee7b7', strokeWidth: 1.5 },
            });
        });

        // ── Layer 1–2: Resume cards + conditional children ──
        resumes.forEach((r) => {
            const isExpanded = expandedResumes.has(r.id);
            const children = childrenByResume.get(r.id) ?? [];
            const filteredChildren = children.filter(c => activeFilters.has(c.sectionKey));
            const resumeNodeId = `resume-${r.id}`;

            // Layer 1: Resume card
            // Semantic handles: one target (from flow root), one source (to children/sections)
            allNodes.push({
                id: resumeNodeId,
                type: 'resumeCard',
                position: { x: 0, y: 0 },
                data: {
                    resume: r,
                    uid,
                    expanded: isExpanded,
                    childCount: filteredChildren.length,
                    resumeId: r.id,
                    sourceHandles: [{ id: `${resumeNodeId}-out` }],
                    targetHandles: [{ id: `${resumeNodeId}-in` }],
                },
                draggable: true,
                selectable: true,
                width: RESUME_NODE_W,
                height: RESUME_NODE_H,
            });

            // Flow root → resume card edge (shared source handle on flow root)
            allEdges.push({
                id: `edge-flow-${r.id}`,
                source: 'flow-root',
                sourceHandle: 'flow-root-out',
                target: resumeNodeId,
                targetHandle: `${resumeNodeId}-in`,
                type: 'default',

                style: { stroke: '#818cf8', strokeWidth: 2 },
            });

            if (!isExpanded) {
                // ── SCENARIO 1: Collapsed — resume → section groups ──
                // Direct edges from the resume card to each matching section group.
                const sectionKeysInResume = new Set(filteredChildren.map(c => c.sectionKey));
                sectionKeysInResume.forEach((sectionKey) => {
                    allEdges.push({
                        id: `edge-resume-sec-${r.id}-${sectionKey}`,
                        source: resumeNodeId,
                        sourceHandle: `${resumeNodeId}-out`,
                        target: `section-group-${sectionKey}`,
                        targetHandle: `section-group-${sectionKey}-in`,
                        type: 'deletable',

                        style: { stroke: '#a78bfa', strokeWidth: 1.5 },
                    });
                });
            } else {
                // ── SCENARIO 2: Expanded — resume → category groups → section groups ──
                // Group children by section key
                const grouped = new Map<string, ResumeChildItem[]>();
                filteredChildren.forEach((c) => {
                    const list = grouped.get(c.sectionKey) ?? [];
                    list.push(c);
                    grouped.set(c.sectionKey, list);
                });

                grouped.forEach((items, sectionKey) => {
                    const block = SECTION_BLOCKS.find((b) => b.key === sectionKey);
                    if (!block) return;

                    const catNodeId = `cat-${r.id}-${sectionKey}`;
                    const catItems: CategoryGroupItem[] = items.map((item) => ({
                        id: item.id,
                        label: item.label,
                        subItems: item.subItems,
                        fields: item.fields,
                    }));
                    // Dynamic height: header + rows + expanded card (header + multi-line subs)
                    const nodeHeight = CATEGORY_HEADER_H + catItems.reduce((h, ci) => {
                        h += CATEGORY_ITEM_ROW_H;
                        if (expandedSubItems.has(ci.id)) {
                            h += EXPANDED_CARD_HEADER_H;
                            h += ci.subItems.length * SUB_ITEM_ROW_H;
                            h += 12; // bottom padding
                        }
                        return h;
                    }, 0);

                    // Category group node
                    allNodes.push({
                        id: catNodeId,
                        type: 'categoryGroup',
                        position: { x: 0, y: 0 },
                        data: {
                            sectionKey,
                            label: block.label,
                            colorBg: block.color.bg,
                            colorText: block.color.text,
                            items: catItems,
                            resumeId: r.id,
                            expandedSubItems,
                            onToggleSubItem: toggleSubItemExpand,
                            sourceHandles: [{ id: `${catNodeId}-out` }],
                            targetHandles: [{ id: `${catNodeId}-in` }],
                        } satisfies CategoryGroupNodeData,
                        draggable: true,
                        selectable: true,
                        width: CATEGORY_GROUP_W,
                        height: nodeHeight,
                    });

                    // Resume card → category group edge
                    allEdges.push({
                        id: `edge-rc-cat-${r.id}-${sectionKey}`,
                        source: resumeNodeId,
                        sourceHandle: `${resumeNodeId}-out`,
                        target: catNodeId,
                        targetHandle: `${catNodeId}-in`,
                        type: 'default',
                        style: { stroke: '#a78bfa', strokeWidth: 1.5 },
                    });

                    // Category group → section group edge
                    allEdges.push({
                        id: `edge-cat-sec-${r.id}-${sectionKey}`,
                        source: catNodeId,
                        sourceHandle: `${catNodeId}-out`,
                        target: `section-group-${sectionKey}`,
                        targetHandle: `section-group-${sectionKey}-in`,
                        type: 'deletable',
                        style: { stroke: '#c4b5fd', strokeWidth: 1.5 },
                    });
                });
            }
        });

        // ── Layer 4: Structured Resume output node ──────────
        // Semantic handles: one target per active section filter.
        const structuredTargetHandles: HandleItem[] = filteredBlocks.map((b) => ({
            id: `in-${b.key}`,
        }));
        allNodes.push({
            id: 'structured-resume',
            type: 'structuredResume',
            position: { x: 0, y: 0 },
            data: {
                sectionCount: filteredBlocks.length,
                activeFilters: activeFilterArr,
                sourceHandles: (jobPostingStructured && onOptimize)
                    ? [{ id: 'structured-resume-out' }]
                    : [],
                targetHandles: structuredTargetHandles,
            },
            draggable: true,
            selectable: true,
            width: STRUCTURED_RESUME_W,
            height: STRUCTURED_RESUME_H,
        });

        // ── Layer 5–6: Job posting nodes (right side of section blocks) ──
        if (jobPostingStructured) {
            const jpChildren = extractJobPostingChildren(jobPostingStructured);
            // Group children by sectionKey
            const jpBySectionKey = new Map<string, JobPostingChildItem[]>();
            jpChildren.forEach(c => {
                if (!activeFilters.has(c.sectionKey)) return;
                const arr = jpBySectionKey.get(c.sectionKey) ?? [];
                arr.push(c);
                jpBySectionKey.set(c.sectionKey, arr);
            });

            const jpSectionKeys = Array.from(jpBySectionKey.keys());

            // Layer 5: Job category group nodes (one per section that has data)
            jpSectionKeys.forEach(sectionKey => {
                const block = SECTION_BLOCKS.find(b => b.key === sectionKey);
                if (!block) return;

                const items = jpBySectionKey.get(sectionKey) ?? [];
                const catNodeId = `jp-cat-${sectionKey}`;
                const nodeHeight = JOB_CAT_HEADER_H + items.length * JOB_CAT_ITEM_ROW_H + 12;

                allNodes.push({
                    id: catNodeId,
                    type: 'jobCategoryGroup',
                    position: { x: 0, y: 0 },
                    data: {
                        sectionKey,
                        label: block.label,
                        colorBg: block.color.bg,
                        colorText: block.color.text,
                        items: items.map(c => ({
                            id: c.id,
                            label: c.label,
                            requirementLevel: c.requirementLevel,
                        })),
                        sourceHandles: [{ id: `${catNodeId}-out` }],
                        targetHandles: [{ id: `${catNodeId}-in` }],
                    } satisfies JobCategoryGroupNodeData,
                    draggable: true,
                    selectable: true,
                    width: JOB_CAT_GROUP_W,
                    height: nodeHeight,
                });

                // Section group → job category group edge
                const sectionGroupId = `section-group-${sectionKey}`;
                allEdges.push({
                    id: `edge-sec-jp-${sectionKey}`,
                    source: sectionGroupId,
                    sourceHandle: `${sectionGroupId}-out`,
                    target: catNodeId,
                    targetHandle: `${catNodeId}-in`,
                    type: 'default',
                    style: { stroke: '#c4b5fd', strokeWidth: 1.5 },
                });

                // Job category group → job posting card edge
                allEdges.push({
                    id: `edge-jpcat-jpcard-${sectionKey}`,
                    source: catNodeId,
                    sourceHandle: `${catNodeId}-out`,
                    target: 'job-posting-card',
                    targetHandle: `jp-in-${sectionKey}`,
                    type: 'default',
                    style: { stroke: '#a78bfa', strokeWidth: 1.5 },
                });
            });

            // Layer 6: Job posting card (right terminal)
            const jpTargetHandles: HandleItem[] = jpSectionKeys.map(key => ({
                id: `jp-in-${key}`,
            }));

            // Build location string from the structured about block
            const loc = jobPostingStructured.about?.location;
            const locationStr = loc
                ? [loc.addressLocality, loc.addressRegion, loc.addressCountry].filter(Boolean).join(', ')
                : undefined;

            allNodes.push({
                id: 'job-posting-card',
                type: 'jobPostingCard',
                position: { x: 0, y: 0 },
                data: {
                    jobTitle: jobPostingStructured.jobMeta?.jobTitle ?? 'Job Posting',
                    company: jobPostingStructured.about?.name ?? 'Unknown Company',
                    location: locationStr,
                    sectionCount: jpSectionKeys.length,
                    sourceHandles: (onOptimize) ? [{ id: 'jp-out' }] : [],
                    targetHandles: jpTargetHandles,
                } satisfies JobPostingCardData,
                draggable: true,
                selectable: true,
                width: JOB_CARD_W,
                height: JOB_CARD_H,
            });
        }

        // ── Layer 7: Optimizer node (appears when both structured resume and job posting exist) ──
        if (jobPostingStructured && onOptimize) {
            const hasResults = generatedResumes.length > 0;
            allNodes.push({
                id: 'optimizer-node',
                type: 'optimizerNode',
                position: { x: 0, y: 0 },
                data: {
                    status: optimizerStatus.status,
                    errorMessage: optimizerStatus.errorMessage,
                    onGenerate: handleOptimize,
                    generatedResumeId: generatedResumes[generatedResumes.length - 1]?.resumeId,
                    sourceHandles: hasResults ? [{ id: 'optimizer-out' }] : [],
                    targetHandles: [
                        { id: 'optimizer-in-resume' },
                        { id: 'optimizer-in-job' },
                    ],
                } satisfies OptimizerNodeData,
                draggable: true,
                selectable: true,
                width: OPTIMIZER_NODE_W,
                height: OPTIMIZER_NODE_H,
            });

            // Structured resume → optimizer edge
            allEdges.push({
                id: 'edge-resume-optimizer',
                source: 'structured-resume',
                sourceHandle: 'structured-resume-out',
                target: 'optimizer-node',
                targetHandle: 'optimizer-in-resume',
                type: 'default',
                style: { stroke: '#a78bfa', strokeWidth: 2, strokeDasharray: '6 3' },
            });

            // Job posting card → optimizer edge
            allEdges.push({
                id: 'edge-job-optimizer',
                source: 'job-posting-card',
                sourceHandle: 'jp-out',
                target: 'optimizer-node',
                targetHandle: 'optimizer-in-job',
                type: 'default',
                style: { stroke: '#a78bfa', strokeWidth: 2, strokeDasharray: '6 3' },
            });

            // Generated resume nodes — one per optimizer result, persisted
            for (const gen of generatedResumes) {
                const genNodeId = `generated-resume-${gen.resumeId}`;
                allNodes.push({
                    id: genNodeId,
                    type: 'generatedResume',
                    position: { x: 0, y: 0 },
                    data: {
                        resumeTitle: gen.resumeTitle,
                        sectionCount: gen.sectionCount,
                        resumeId: gen.resumeId,
                        sourceHandles: [],
                        targetHandles: [{ id: `${genNodeId}-in` }],
                    } satisfies GeneratedResumeNodeData,
                    draggable: true,
                    selectable: true,
                    width: GENERATED_RESUME_W,
                    height: GENERATED_RESUME_H,
                });

                // Optimizer → generated resume edge
                allEdges.push({
                    id: `edge-optimizer-${gen.resumeId}`,
                    source: 'optimizer-node',
                    sourceHandle: 'optimizer-out',
                    target: genNodeId,
                    targetHandle: `${genNodeId}-in`,
                    type: 'default',
                    style: { stroke: '#4ade80', strokeWidth: 2 },
                });
            }
        }

        // Handle arrays are now defined inline on each node above.
        // No post-processing needed — edges reference the semantic handle IDs directly.

        console.log('[FlowCanvas] Graph built:', {
            nodes: allNodes.length,
            edges: allEdges.length,
            expandedResumes: Array.from(expandedResumes),
            resumeToSectionEdges: allEdges.filter(e => e.id.startsWith('edge-resume-sec-')).length,
            childToSectionEdges: allEdges.filter(e => e.id.startsWith('edge-child-sec-')).length,
            resumeChildEdges: allEdges.filter(e => e.id.startsWith('edge-rc-')).length,
            jpCategoryGroups: allEdges.filter(e => e.id.startsWith('edge-sec-jp-')).length,
        });

        return { initialNodes: allNodes, initialEdges: allEdges };
    }, [flow, resumes, uid, expandedResumes, expandedChildren, expandedSubItems, childrenByResume, activeFilters, jobPostingStructured, toggleSubItemExpand, onOptimize, optimizerStatus, generatedResumes, handleOptimize]);

    /** Handle clicks on both resume cards (level 0) and child nodes (level 1). */
    const handleNodeClick = useCallback((_event: React.MouseEvent, node: Node) => {
        if (node.type === 'resumeCard' && node.data?.resumeId) {
            toggleResumeExpand(node.data.resumeId as string);
        } else if (node.type === 'resumeChild' && node.data?.childId && (node.data?.subItemCount as number) > 0) {
            toggleChildExpand(node.data.childId as string);
        }
    }, [toggleResumeExpand, toggleChildExpand]);

    // ── Emit graph state changes ────────────────────────────────
    const viewportRef = useRef(initialGraphState?.viewport);
    /** Tracks user-dragged node positions (node ID → {x, y}). */
    const nodePositionsRef = useRef<Record<string, { x: number; y: number }>>(
        initialGraphState?.nodePositions ?? {},
    );

    const emitGraphState = useCallback(() => {
        onGraphStateChange?.({
            expandedResumes: Array.from(expandedResumes),
            expandedChildren: Array.from(expandedChildren),
            expandedSubItems: Array.from(expandedSubItems),
            activeFilters: Array.from(activeFilters),
            viewport: viewportRef.current,
            nodePositions: nodePositionsRef.current,
            generatedResumes,
        });
    }, [expandedResumes, expandedChildren, expandedSubItems, activeFilters, generatedResumes, onGraphStateChange]);

    // Fire whenever any expansion or filter state changes
    const isFirstRender = useRef(true);
    useEffect(() => {
        if (isFirstRender.current) { isFirstRender.current = false; return; }
        emitGraphState();
    }, [emitGraphState]);

    /** Called by LayoutFlow when the user pans/zooms. */
    const handleViewportChange = useCallback((vp: { x: number; y: number; zoom: number }) => {
        viewportRef.current = vp;
        emitGraphState();
    }, [emitGraphState]);

    /** Called by LayoutFlow when the user drags a node. */
    const handleNodeDragStop = useCallback((_event: React.MouseEvent, node: Node) => {
        nodePositionsRef.current = {
            ...nodePositionsRef.current,
            [node.id]: { x: node.position.x, y: node.position.y },
        };
        emitGraphState();
    }, [emitGraphState]);

    // Expose reset-layout callback to the parent
    useEffect(() => {
        if (onResetLayoutRef) {
            onResetLayoutRef.current = () => {
                nodePositionsRef.current = {};
                viewportRef.current = undefined;
                setResetKey(k => k + 1);
            };
        }
        return () => {
            if (onResetLayoutRef) onResetLayoutRef.current = null;
        };
    }, [onResetLayoutRef]);

    return (
        <ReactFlowProvider>
            <LayoutFlow
                initialNodes={initialNodes}
                initialEdges={initialEdges}
                nodeTypes={nodeTypes}
                handleNodeClick={handleNodeClick}
                savedViewport={resetKey > 0 ? undefined : savedViewportRef.current}
                savedNodePositions={resetKey > 0 ? undefined : initialGraphState?.nodePositions}
                onViewportChange={handleViewportChange}
                onNodeDragStop={handleNodeDragStop}
                resetKey={resetKey}
            />
        </ReactFlowProvider>
    );
};

/**
 * Inner component that runs ELK layout and renders the React Flow canvas.
 * Uses `useReactFlow()` inside the provider and manages positioned state.
 */
const LayoutFlow: React.FC<{
    initialNodes: Node[];
    initialEdges: Edge[];
    nodeTypes: Record<string, React.ComponentType<NodeProps<Node>>>;
    handleNodeClick: (_event: React.MouseEvent, node: Node) => void;
    savedViewport?: { x: number; y: number; zoom: number };
    savedNodePositions?: Record<string, { x: number; y: number }>;
    onViewportChange?: (vp: { x: number; y: number; zoom: number }) => void;
    onNodeDragStop?: (_event: React.MouseEvent, node: Node) => void;
    resetKey?: number;
}> = ({ initialNodes, initialEdges, nodeTypes, handleNodeClick, savedViewport, savedNodePositions, onViewportChange, onNodeDragStop, resetKey }) => {
    const [nodes, setNodes, onNodesChange] = useNodesState<Node>([]);
    const [edges, setEdges, onEdgesChange] = useEdgesState<Edge>([]);
    const { fitView, setViewport } = useReactFlow();
    /** Track whether initial viewport has been restored to avoid overriding with fitView. */
    const viewportRestoredRef = useRef(false);

    /** Handle new connections drawn by the user. */
    const onConnect = useCallback(
        (connection: Connection) => {
            setEdges((eds) => addEdge(
                { ...connection, type: 'deletable' },
                eds,
            ));
        },
        [setEdges],
    );

    /** Forward viewport changes to parent (stored in ref, no Firestore write). */
    const handleMoveEnd = useCallback((_event: unknown, vp: { x: number; y: number; zoom: number }) => {
        onViewportChange?.(vp);
    }, [onViewportChange]);

    /** Run ELK layout, then overlay any user-saved positions. */
    useLayoutEffect(() => {
        getLayoutedElements(initialNodes, initialEdges).then(
            ({ nodes: layoutedNodes, edges: layoutedEdges }) => {
                // Apply saved node positions on top of ELK layout
                const positioned = savedNodePositions
                    ? layoutedNodes.map(n =>
                        savedNodePositions[n.id]
                            ? { ...n, position: savedNodePositions[n.id] }
                            : n,
                    )
                    : layoutedNodes;

                setNodes(positioned);
                setEdges(layoutedEdges);

                // Restore saved viewport on first load, otherwise fitView
                window.requestAnimationFrame(() => {
                    setTimeout(() => {
                        if (savedViewport && !viewportRestoredRef.current) {
                            setViewport(savedViewport, { duration: 300 });
                            viewportRestoredRef.current = true;
                        } else {
                            fitView({ padding: 0.15, duration: 300 });
                        }
                    }, 50);
                });
            },
        );
    }, [initialNodes, initialEdges, setNodes, setEdges, fitView, setViewport, savedViewport, savedNodePositions, resetKey]);

    return (
        <div className="w-full h-full">
            <ReactFlow
                nodes={nodes}
                edges={edges}
                nodeTypes={nodeTypes}
                edgeTypes={edgeTypes}
                onNodesChange={onNodesChange}
                onEdgesChange={onEdgesChange}
                onConnect={onConnect}
                onNodeClick={handleNodeClick}
                onMoveEnd={handleMoveEnd}
                onNodeDragStop={onNodeDragStop}
                nodesDraggable
                nodesConnectable
                elementsSelectable
                deleteKeyCode={['Backspace', 'Delete']}
                panOnScroll
                fitView={!savedViewport}
                fitViewOptions={{ padding: 0.15 }}
                minZoom={0.05}
                proOptions={{ hideAttribution: true }}
            >
                <Background
                    variant={BackgroundVariant.Dots}
                    gap={20}
                    size={1}
                    className="!bg-gray-50 dark:!bg-gray-900"
                />
                <Controls
                    showInteractive={false}
                    className="!bg-white dark:!bg-gray-800 !border-gray-200 dark:!border-gray-700 !shadow-lg !rounded-xl"
                    fitViewOptions={{ padding: 0.15 }}
                />
            </ReactFlow>
        </div>
    );
};

export default FlowCanvas;


