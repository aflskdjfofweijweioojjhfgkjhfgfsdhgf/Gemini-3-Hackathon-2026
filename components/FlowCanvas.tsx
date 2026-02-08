import {
    Background,
    BackgroundVariant,
    Controls,
    type Edge,
    Handle,
    type Node,
    type NodeProps,
    Position,
    ReactFlow,
    ReactFlowProvider,
    useReactFlow,
} from '@xyflow/react';
import '@xyflow/react/dist/style.css';
import {
    Award,
    BookOpen,
    Briefcase,
    ChevronDown,
    ChevronRight,
    FileText,
    GitMerge,
    Globe,
    GraduationCap,
    Heart,
    Languages,
    Mail,
    Share2,
    User,
    Wrench,
    Zap,
} from 'lucide-react';
import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { FlowDoc, ResumeIndexEntry, ResumeNode as ResumeNodeType } from '../types';
import ResumeCard from './ResumeCard';

// ── Layout constants ────────────────────────────────────────

const COL_X = {
    flow: 0,
    resumes: 480,
    sections: 980,
    output: 1550,
};

const RESUME_ROW_GAP = 300;
const SECTION_ROW_GAP = 100;
const FLOW_NODE_W = 260;
const RESUME_NODE_W = 380;
const SECTION_GROUP_W = 280;
const SECTION_GROUP_H = 70;
const SECTION_CHILD_PAD = 10;
/** Height of each level-1 child node row. */
const CHILD_ROW_H = 44;
/** Height of each level-2 grandchild node row. */
const GRANDCHILD_ROW_H = 34;
/** Vertical padding before first child under an expanded resume card. */
const CHILD_START_OFFSET = 40;
/** X offset for child nodes relative to the resume card. */
const CHILD_X_OFFSET = 20;
/** X offset for grandchild nodes relative to the resume card. */
const GRANDCHILD_X_OFFSET = 40;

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
        });
    });

    // Education — relevantCoursework and activities as sub-items
    d.education?.forEach((e, i) => {
        const parts = [e.degree, e.field, e.institution].filter(Boolean);
        items.push({
            id: `${node.id}-education-${i}`,
            sectionKey: 'education',
            label: parts.join(', ') || 'Education entry',
            subItems: [], // EducationSchema doesn't have sub-arrays in the Zod schema
        });
    });

    // Skills (leaf strings, no sub-items)
    d.skills?.forEach((s, i) => {
        items.push({
            id: `${node.id}-skills-${i}`,
            sectionKey: 'skills',
            label: s,
            subItems: [],
        });
    });

    // Certifications (leaf strings, no sub-items)
    d.certifications?.forEach((c, i) => {
        items.push({
            id: `${node.id}-certifications-${i}`,
            sectionKey: 'certifications',
            label: c,
            subItems: [],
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

// ── Custom node data interfaces ─────────────────────────────

interface FlowNodeData extends Record<string, unknown> {
    title: string;
    resumeCount: number;
}

interface ResumeNodeData extends Record<string, unknown> {
    resume: ResumeIndexEntry;
    uid: string;
    expanded: boolean;
    childCount: number;
    resumeId: string;
}

interface ResumeChildData extends Record<string, unknown> {
    label: string;
    sectionKey: string;
    childId: string;
    subItemCount: number;
    expanded: boolean;
}

interface ResumeGrandchildData extends Record<string, unknown> {
    label: string;
    sectionKey: string;
}

interface SectionGroupData extends Record<string, unknown> {
    label: string;
    iconKey: string;
    colorBg: string;
    colorText: string;
}

interface SectionPlaceholderData extends Record<string, unknown> {
    label: string;
}

interface StructuredResumeData extends Record<string, unknown> {
    sectionCount: number;
    activeFilters: string[];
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
        <Handle
            type="source"
            position={Position.Right}
            className="!w-3 !h-3 !bg-indigo-500 !border-2 !border-indigo-300 dark:!border-indigo-600"
        />
    </div>
);

// ── ResumeCardNode (expandable) ─────────────────────────────

const ResumeCardNode: React.FC<NodeProps<Node<ResumeNodeData>>> = ({ data }) => (
    <div style={{ width: RESUME_NODE_W }} className="relative">
        <Handle
            type="target"
            position={Position.Left}
            className="!w-3 !h-3 !bg-gray-400 !border-2 !border-gray-300 dark:!border-gray-600"
        />
        <ResumeCard resume={data.resume} uid={data.uid} />
        {/* Expand/collapse toggle — only if there are children to show */}
        {data.childCount > 0 && (
            <button
                className="absolute -bottom-3 left-1/2 -translate-x-1/2 flex items-center gap-1 px-2.5 py-1 rounded-full bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 shadow-md text-xs font-medium text-gray-600 dark:text-gray-300 hover:bg-gray-50 dark:hover:bg-gray-700 transition-colors z-10 cursor-pointer"
            >
                {data.expanded ? (
                    <><ChevronDown className="h-3 w-3" /> {data.childCount} items</>
                ) : (
                    <><ChevronRight className="h-3 w-3" /> {data.childCount} items</>
                )}
            </button>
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
            style={{ width: RESUME_NODE_W - 40, maxWidth: RESUME_NODE_W - 40 }}
        >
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
            <Handle
                type="source"
                position={Position.Right}
                className="!w-2.5 !h-2.5 !bg-gray-300 dark:!bg-gray-600 !border-2 !border-gray-200 dark:!border-gray-700"
            />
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
            style={{ width: RESUME_NODE_W - 60, maxWidth: RESUME_NODE_W - 60 }}
        >
            <span className={`text-[10px] shrink-0 ${colorCls}`}>•</span>
            <span className="text-[11px] text-gray-600 dark:text-gray-400 truncate flex-1">
                {data.label}
            </span>
            <Handle
                type="source"
                position={Position.Right}
                className="!w-2 !h-2 !bg-gray-200 dark:!bg-gray-700 !border-2 !border-gray-100 dark:!border-gray-700"
            />
        </div>
    );
};

// ── SectionGroupNode (subflow parent) ───────────────────────

const SectionGroupNode: React.FC<NodeProps<Node<SectionGroupData>>> = ({ data }) => {
    const Icon = ICON_MAP[data.iconKey] ?? FileText;
    return (
        <div
            className="rounded-xl border-2 border-dashed border-gray-300 dark:border-gray-600 bg-white/60 dark:bg-gray-800/40 backdrop-blur-sm"
            style={{ width: SECTION_GROUP_W, height: SECTION_GROUP_H }}
        >
            <div className="absolute -top-3 left-3 flex items-center gap-1.5 px-2 py-0.5 rounded-md bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700">
                <div className={`flex h-4 w-4 items-center justify-center rounded ${data.colorBg}`}>
                    <Icon className={`h-2.5 w-2.5 ${data.colorText}`} />
                </div>
                <span className="text-[10px] font-semibold text-gray-600 dark:text-gray-300 uppercase tracking-wider">
                    {data.label}
                </span>
            </div>
        </div>
    );
};

// ── SectionPlaceholderNode (subflow child) ──────────────────

const SectionPlaceholderNode: React.FC<NodeProps<Node<SectionPlaceholderData>>> = ({ data }) => (
    <div className="flex items-center gap-2 rounded-lg border border-gray-200 dark:border-gray-700 bg-gray-50 dark:bg-gray-800 px-3 py-2 shadow-sm"
        style={{ width: SECTION_GROUP_W - SECTION_CHILD_PAD * 2 }}
    >
        <Handle
            type="target"
            position={Position.Left}
            className="!w-2.5 !h-2.5 !bg-gray-300 dark:!bg-gray-600 !border-2 !border-gray-200 dark:!border-gray-700"
        />
        <Globe className="h-3.5 w-3.5 text-gray-400 shrink-0" />
        <span className="text-xs text-gray-400 dark:text-gray-500 italic truncate">
            {data.label}
        </span>
        <Handle
            type="source"
            position={Position.Right}
            className="!w-2.5 !h-2.5 !bg-gray-300 dark:!bg-gray-600 !border-2 !border-gray-200 dark:!border-gray-700"
        />
    </div>
);

// ── StructuredResumeNode ────────────────────────────────────

const StructuredResumeNode: React.FC<NodeProps<Node<StructuredResumeData>>> = ({ data }) => {
    const visibleBlocks = SECTION_BLOCKS.filter(b => data.activeFilters.includes(b.key));
    return (
        <div className="flex flex-col items-center gap-3 rounded-2xl border-2 border-emerald-200 dark:border-emerald-700 bg-emerald-50/90 dark:bg-emerald-950/60 shadow-lg px-6 py-6 backdrop-blur-sm"
            style={{ width: 280 }}
        >
            {visibleBlocks.map((block, i) => (
                <Handle
                    key={block.key}
                    id={`in-${block.key}`}
                    type="target"
                    position={Position.Left}
                    className="!w-2.5 !h-2.5 !bg-emerald-400 !border-2 !border-emerald-300 dark:!border-emerald-600"
                    style={{ top: `${((i + 1) / (visibleBlocks.length + 1)) * 100}%` }}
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
        </div>
    );
};

// ── Node type registry ──────────────────────────────────────
const nodeTypes = {
    flowRoot: FlowRootNode,
    resumeCard: ResumeCardNode,
    resumeChild: ResumeChildNode,
    resumeGrandchild: ResumeGrandchildNode,
    sectionGroup: SectionGroupNode,
    sectionPlaceholder: SectionPlaceholderNode,
    structuredResume: StructuredResumeNode,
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
}

/**
 * 4-column infinite canvas with expandable resume nodes.
 *
 * Flow → Resume Cards → Children (expandable to grandchildren) → Section Blocks → Structured Resume
 *
 * Two-level expansion:
 * - Level 0: Resume card → click to expand level-1 children (e.g. jobs, skills)
 * - Level 1: Child node → click to expand level-2 grandchildren (e.g. responsibilities)
 *   Only children with sub-items show the expand chevron.
 */
const FlowCanvas: React.FC<FlowCanvasProps> = ({ flow, resumes, fullNodes, uid, activeFilters }) => {
    /** Set of expanded resume card IDs (level 0 → level 1). */
    const [expandedResumes, setExpandedResumes] = useState<Set<string>>(new Set());
    /** Set of expanded child node IDs (level 1 → level 2). */
    const [expandedChildren, setExpandedChildren] = useState<Set<string>>(new Set());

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

    // Pre-compute children for each resume
    const childrenByResume = useMemo(() => {
        const map = new Map<string, ResumeChildItem[]>();
        fullNodes.forEach(node => {
            map.set(node.id, extractChildren(node));
        });
        return map;
    }, [fullNodes]);

    const { nodes, edges } = useMemo(() => {
        const allNodes: Node[] = [];
        const allEdges: Edge[] = [];

        const activeFilterArr = Array.from(activeFilters);
        const filteredBlocks = SECTION_BLOCKS.filter(b => activeFilters.has(b.key));

        // ── Calculate resume column total height ─────────────
        let resumeColH = 0;
        resumes.forEach((r) => {
            const expanded = expandedResumes.has(r.id);
            const children = childrenByResume.get(r.id) ?? [];
            const filteredChildren = children.filter(c => activeFilters.has(c.sectionKey));
            let expandedH = 0;
            if (expanded) {
                filteredChildren.forEach(child => {
                    expandedH += CHILD_ROW_H;
                    if (expandedChildren.has(child.id) && child.subItems.length > 0) {
                        expandedH += child.subItems.length * GRANDCHILD_ROW_H;
                    }
                });
                expandedH += CHILD_START_OFFSET;
            }
            resumeColH += RESUME_ROW_GAP + expandedH;
        });
        const sectionColH = filteredBlocks.length * SECTION_ROW_GAP;
        const maxColH = Math.max(resumeColH, sectionColH, 400);

        // ── Column 0: Flow root ─────────────────────────────
        const flowY = Math.max(0, (maxColH - 160) / 2);
        allNodes.push({
            id: 'flow-root',
            type: 'flowRoot',
            position: { x: COL_X.flow, y: flowY },
            data: { title: flow.title, resumeCount: resumes.length },
            draggable: false,
            selectable: false,
        });

        // ── Column 1: Resume cards + children + grandchildren
        let resumeY = Math.max(0, (maxColH - resumeColH) / 2);
        resumes.forEach((r) => {
            const isExpanded = expandedResumes.has(r.id);
            const children = childrenByResume.get(r.id) ?? [];
            const filteredChildren = children.filter(c => activeFilters.has(c.sectionKey));

            allNodes.push({
                id: `resume-${r.id}`,
                type: 'resumeCard',
                position: { x: COL_X.resumes, y: resumeY },
                data: {
                    resume: r,
                    uid,
                    expanded: isExpanded,
                    childCount: filteredChildren.length,
                    resumeId: r.id,
                },
                draggable: false,
                selectable: false,
            });

            allEdges.push({
                id: `edge-flow-${r.id}`,
                source: 'flow-root',
                target: `resume-${r.id}`,
                type: 'smoothstep',
                animated: true,
                style: { stroke: '#818cf8', strokeWidth: 2 },
            });

            // Expanded level-1 children
            if (isExpanded) {
                let childY = resumeY + RESUME_ROW_GAP - 60;
                filteredChildren.forEach((child) => {
                    const isChildExpanded = expandedChildren.has(child.id) && child.subItems.length > 0;

                    allNodes.push({
                        id: child.id,
                        type: 'resumeChild',
                        position: {
                            x: COL_X.resumes + CHILD_X_OFFSET,
                            y: childY,
                        },
                        data: {
                            label: child.label,
                            sectionKey: child.sectionKey,
                            childId: child.id,
                            subItemCount: child.subItems.length,
                            expanded: isChildExpanded,
                        },
                        draggable: false,
                        selectable: false,
                    });

                    childY += CHILD_ROW_H;

                    // Expanded level-2 grandchildren (sub-items)
                    if (isChildExpanded) {
                        child.subItems.forEach((sub, si) => {
                            allNodes.push({
                                id: `${child.id}-sub-${si}`,
                                type: 'resumeGrandchild',
                                position: {
                                    x: COL_X.resumes + GRANDCHILD_X_OFFSET,
                                    y: childY,
                                },
                                data: { label: sub, sectionKey: child.sectionKey },
                                draggable: false,
                                selectable: false,
                            });
                            childY += GRANDCHILD_ROW_H;
                        });
                    }
                });
            }

            // Advance Y for next resume card
            let expandedH = 0;
            if (isExpanded) {
                filteredChildren.forEach(child => {
                    expandedH += CHILD_ROW_H;
                    if (expandedChildren.has(child.id) && child.subItems.length > 0) {
                        expandedH += child.subItems.length * GRANDCHILD_ROW_H;
                    }
                });
                expandedH += CHILD_START_OFFSET;
            }
            resumeY += RESUME_ROW_GAP + expandedH;
        });

        // ── Column 2: Section block groups (filtered) ───────
        const sectionStartY = Math.max(0, (maxColH - sectionColH) / 2);
        filteredBlocks.forEach((block, i) => {
            const groupId = `section-group-${block.key}`;
            const childId = `section-child-${block.key}`;
            const groupY = sectionStartY + i * SECTION_ROW_GAP;

            allNodes.push({
                id: groupId,
                type: 'sectionGroup',
                position: { x: COL_X.sections, y: groupY },
                data: {
                    label: block.label,
                    iconKey: block.key,
                    colorBg: block.color.bg,
                    colorText: block.color.text,
                },
                draggable: false,
                selectable: false,
                style: { width: SECTION_GROUP_W, height: SECTION_GROUP_H },
            });

            allNodes.push({
                id: childId,
                type: 'sectionPlaceholder',
                position: { x: SECTION_CHILD_PAD, y: SECTION_CHILD_PAD + 12 },
                data: { label: block.hasData ? `Empty ${block.label}` : `${block.label} (coming soon)` },
                parentId: groupId,
                extent: 'parent' as const,
                draggable: false,
                selectable: false,
            });
        });

        // ── Column 3: Structured Resume output node ─────────
        const outputY = Math.max(0, (maxColH - 160) / 2);
        allNodes.push({
            id: 'structured-resume',
            type: 'structuredResume',
            position: { x: COL_X.output, y: outputY },
            data: { sectionCount: filteredBlocks.length, activeFilters: activeFilterArr },
            draggable: false,
            selectable: false,
        });

        return { nodes: allNodes, edges: allEdges };
    }, [flow, resumes, uid, expandedResumes, expandedChildren, childrenByResume, activeFilters]);

    /** Handle clicks on both resume cards (level 0) and child nodes (level 1). */
    const handleNodeClick = useCallback((_event: React.MouseEvent, node: Node) => {
        if (node.type === 'resumeCard' && node.data?.resumeId) {
            toggleResumeExpand(node.data.resumeId as string);
        } else if (node.type === 'resumeChild' && node.data?.childId && (node.data?.subItemCount as number) > 0) {
            toggleChildExpand(node.data.childId as string);
        }
    }, [toggleResumeExpand, toggleChildExpand]);

    return (
        <ReactFlowProvider>
            <FlowCanvasInner
                nodes={nodes}
                edges={edges}
                nodeTypes={nodeTypes}
                handleNodeClick={handleNodeClick}
            />
        </ReactFlowProvider>
    );
};

/** Inner component so we can use `useReactFlow()` inside the provider. */
const FlowCanvasInner: React.FC<{
    nodes: Node[];
    edges: Edge[];
    nodeTypes: Record<string, React.ComponentType<NodeProps<Node>>>;
    handleNodeClick: (_event: React.MouseEvent, node: Node) => void;
}> = ({ nodes, edges, nodeTypes, handleNodeClick }) => {
    const { fitView } = useReactFlow();

    /** Re-fit the viewport whenever the node set changes (expand / collapse). */
    useEffect(() => {
        // Small delay lets React Flow measure new nodes before fitting.
        const id = setTimeout(() => fitView({ padding: 0.15, duration: 200 }), 50);
        return () => clearTimeout(id);
    }, [nodes.length, fitView]);

    return (
        <div className="w-full h-full">
            <ReactFlow
                nodes={nodes}
                edges={edges}
                nodeTypes={nodeTypes}
                nodesDraggable={false}
                nodesConnectable={false}
                elementsSelectable={false}
                onNodeClick={handleNodeClick}
                panOnScroll
                fitView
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
