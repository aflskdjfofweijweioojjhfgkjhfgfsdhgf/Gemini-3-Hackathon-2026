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
} from '@xyflow/react';
import '@xyflow/react/dist/style.css';
import {
    Award,
    BookOpen,
    Briefcase,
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
import React, { useMemo } from 'react';
import { FlowDoc, ResumeIndexEntry } from '../types';
import ResumeCard from './ResumeCard';

// ── Layout constants ────────────────────────────────────────

/** X positions for each column. */
const COL_X = {
    flow: 0,
    resumes: 480,
    sections: 980,
    output: 1550,
};

/** Vertical spacing between stacked resume cards. */
const RESUME_ROW_GAP = 300;
/** Vertical spacing between section block groups. */
const SECTION_ROW_GAP = 100;
/** Width of the flow root node. */
const FLOW_NODE_W = 260;
/** Width of a resume card node. */
const RESUME_NODE_W = 380;
/** Width/height of a section group. */
const SECTION_GROUP_W = 280;
const SECTION_GROUP_H = 70;
/** Padding inside the group for the child node. */
const SECTION_CHILD_PAD = 10;

// ── Section block definitions ───────────────────────────────

/** Section block type configuration. */
interface SectionBlockDef {
    /** Unique key matching the structured_resume.json field. */
    key: string;
    /** Display label. */
    label: string;
    /** Lucide icon component. */
    icon: React.FC<{ className?: string }>;
    /** Tailwind colour classes for the icon badge. */
    color: { bg: string; text: string };
}

const SECTION_BLOCKS: SectionBlockDef[] = [
    { key: 'person', label: 'Person', icon: User, color: { bg: 'bg-blue-100 dark:bg-blue-900/40', text: 'text-blue-600 dark:text-blue-300' } },
    { key: 'contact', label: 'Contact', icon: Mail, color: { bg: 'bg-emerald-100 dark:bg-emerald-900/40', text: 'text-emerald-600 dark:text-emerald-300' } },
    { key: 'socialProfiles', label: 'Social Profiles', icon: Share2, color: { bg: 'bg-cyan-100 dark:bg-cyan-900/40', text: 'text-cyan-600 dark:text-cyan-300' } },
    { key: 'workExperience', label: 'Work Experience', icon: Briefcase, color: { bg: 'bg-amber-100 dark:bg-amber-900/40', text: 'text-amber-600 dark:text-amber-300' } },
    { key: 'education', label: 'Education', icon: GraduationCap, color: { bg: 'bg-violet-100 dark:bg-violet-900/40', text: 'text-violet-600 dark:text-violet-300' } },
    { key: 'skills', label: 'Skills', icon: Wrench, color: { bg: 'bg-orange-100 dark:bg-orange-900/40', text: 'text-orange-600 dark:text-orange-300' } },
    { key: 'certifications', label: 'Certifications', icon: Award, color: { bg: 'bg-rose-100 dark:bg-rose-900/40', text: 'text-rose-600 dark:text-rose-300' } },
    { key: 'projects', label: 'Projects', icon: Zap, color: { bg: 'bg-yellow-100 dark:bg-yellow-900/40', text: 'text-yellow-600 dark:text-yellow-300' } },
    { key: 'awards', label: 'Awards', icon: Award, color: { bg: 'bg-pink-100 dark:bg-pink-900/40', text: 'text-pink-600 dark:text-pink-300' } },
    { key: 'languages', label: 'Languages', icon: Languages, color: { bg: 'bg-teal-100 dark:bg-teal-900/40', text: 'text-teal-600 dark:text-teal-300' } },
    { key: 'publications', label: 'Publications', icon: BookOpen, color: { bg: 'bg-indigo-100 dark:bg-indigo-900/40', text: 'text-indigo-600 dark:text-indigo-300' } },
    { key: 'volunteering', label: 'Volunteering', icon: Heart, color: { bg: 'bg-red-100 dark:bg-red-900/40', text: 'text-red-600 dark:text-red-300' } },
];

// ── Custom node data interfaces ─────────────────────────────

interface FlowNodeData extends Record<string, unknown> {
    title: string;
    resumeCount: number;
}

interface ResumeNodeData extends Record<string, unknown> {
    resume: ResumeIndexEntry;
    uid: string;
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
}

// ── FlowRootNode ────────────────────────────────────────────

/**
 * Root node representing the flow itself. Single source handle on the right.
 */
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

// ── ResumeCardNode ──────────────────────────────────────────

/**
 * Wraps the standalone ResumeCard with a target handle on the left.
 */
const ResumeCardNode: React.FC<NodeProps<Node<ResumeNodeData>>> = ({ data }) => (
    <div style={{ width: RESUME_NODE_W }} className="relative">
        <Handle
            type="target"
            position={Position.Left}
            className="!w-3 !h-3 !bg-gray-400 !border-2 !border-gray-300 dark:!border-gray-600"
        />
        <ResumeCard resume={data.resume} uid={data.uid} />
    </div>
);

// ── SectionGroupNode (subflow parent) ───────────────────────

/** Icon lookup by key. */
const ICON_MAP: Record<string, React.FC<{ className?: string }>> = {};
SECTION_BLOCKS.forEach(b => { ICON_MAP[b.key] = b.icon; });

/**
 * Subflow group node representing a resume section category.
 *
 * Acts as a visual container — child placeholder nodes are positioned
 * inside using the `parentId` subflow pattern.
 */
const SectionGroupNode: React.FC<NodeProps<Node<SectionGroupData>>> = ({ data }) => {
    const Icon = ICON_MAP[data.iconKey] ?? FileText;
    return (
        <div
            className="rounded-xl border-2 border-dashed border-gray-300 dark:border-gray-600 bg-white/60 dark:bg-gray-800/40 backdrop-blur-sm"
            style={{ width: SECTION_GROUP_W, height: SECTION_GROUP_H }}
        >
            {/* Group label */}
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

/**
 * Empty placeholder node inside a section group.
 *
 * Has a target handle on the left (for future connection from a resume card)
 * and a source handle on the right (for connection to the Structured Resume).
 */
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

// ── StructuredResumeNode (output) ───────────────────────────

/**
 * Output node representing the composed structured resume.
 *
 * Has N target handles on the left (one per connected section block).
 * For now all 12 potential handles are rendered.
 */
const StructuredResumeNode: React.FC<NodeProps<Node<StructuredResumeData>>> = ({ data }) => (
    <div className="flex flex-col items-center gap-3 rounded-2xl border-2 border-emerald-200 dark:border-emerald-700 bg-emerald-50/90 dark:bg-emerald-950/60 shadow-lg px-6 py-6 backdrop-blur-sm"
        style={{ width: 280 }}
    >
        {/* N target handles distributed vertically on the left */}
        {SECTION_BLOCKS.map((block, i) => (
            <Handle
                key={block.key}
                id={`in-${block.key}`}
                type="target"
                position={Position.Left}
                className="!w-2.5 !h-2.5 !bg-emerald-400 !border-2 !border-emerald-300 dark:!border-emerald-600"
                style={{ top: `${((i + 1) / (SECTION_BLOCKS.length + 1)) * 100}%` }}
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

// ── Node type registry ──────────────────────────────────────
const nodeTypes = {
    flowRoot: FlowRootNode,
    resumeCard: ResumeCardNode,
    sectionGroup: SectionGroupNode,
    sectionPlaceholder: SectionPlaceholderNode,
    structuredResume: StructuredResumeNode,
};

// ── Props ───────────────────────────────────────────────────

export interface FlowCanvasProps {
    /** The flow document (provides title + metadata). */
    flow: FlowDoc;
    /** Hydrated resume index entries for each source resume in the flow. */
    resumes: ResumeIndexEntry[];
    /** Firebase user ID of the owner. */
    uid: string;
}

/**
 * Infinite-canvas React Flow visualisation of the full resume pipeline.
 *
 * 4-column layout:
 * 1. Flow root node (left)
 * 2. Resume cards (stacked vertically)
 * 3. Section block subflow groups (12 groups, each with 1 placeholder child)
 * 4. Structured Resume output node (right)
 *
 * Edges currently only connect flow → resumes. Section blocks and the
 * Structured Resume are placeholders for future drag-and-drop wiring.
 */
const FlowCanvas: React.FC<FlowCanvasProps> = ({ flow, resumes, uid }) => {
    const { nodes, edges } = useMemo(() => {
        const allNodes: Node[] = [];
        const allEdges: Edge[] = [];

        // ── Column 0: Flow root ─────────────────────────────
        const resumeTotalH = resumes.length * RESUME_ROW_GAP;
        const sectionTotalH = SECTION_BLOCKS.length * SECTION_ROW_GAP;
        const maxColumnH = Math.max(resumeTotalH, sectionTotalH);
        const flowY = Math.max(0, (maxColumnH - SECTION_ROW_GAP) / 2);

        allNodes.push({
            id: 'flow-root',
            type: 'flowRoot',
            position: { x: COL_X.flow, y: flowY },
            data: { title: flow.title, resumeCount: resumes.length },
            draggable: false,
            selectable: false,
        });

        // ── Column 1: Resume cards ──────────────────────────
        const resumeStartY = Math.max(0, (maxColumnH - resumeTotalH + RESUME_ROW_GAP) / 2);
        resumes.forEach((r, i) => {
            allNodes.push({
                id: `resume-${r.id}`,
                type: 'resumeCard',
                position: { x: COL_X.resumes, y: resumeStartY + i * RESUME_ROW_GAP },
                data: { resume: r, uid },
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
        });

        // ── Column 2: Section block groups ──────────────────
        const sectionStartY = Math.max(0, (maxColumnH - sectionTotalH + SECTION_ROW_GAP) / 2);
        SECTION_BLOCKS.forEach((block, i) => {
            const groupId = `section-group-${block.key}`;
            const childId = `section-child-${block.key}`;
            const groupY = sectionStartY + i * SECTION_ROW_GAP;

            // Parent group node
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

            // Child placeholder node (subflow pattern)
            allNodes.push({
                id: childId,
                type: 'sectionPlaceholder',
                position: { x: SECTION_CHILD_PAD, y: SECTION_CHILD_PAD + 12 },
                data: { label: `Empty ${block.label}` },
                parentId: groupId,
                extent: 'parent' as const,
                draggable: false,
                selectable: false,
            });
        });

        // ── Column 3: Structured Resume output node ─────────
        const outputY = Math.max(0, (maxColumnH - 160) / 2);
        allNodes.push({
            id: 'structured-resume',
            type: 'structuredResume',
            position: { x: COL_X.output, y: outputY },
            data: { sectionCount: SECTION_BLOCKS.length },
            draggable: false,
            selectable: false,
        });

        return { nodes: allNodes, edges: allEdges };
    }, [flow, resumes, uid]);

    return (
        <ReactFlowProvider>
            <div className="w-full h-full" style={{ minHeight: '600px' }}>
                <ReactFlow
                    nodes={nodes}
                    edges={edges}
                    nodeTypes={nodeTypes}
                    nodesDraggable={false}
                    nodesConnectable={false}
                    elementsSelectable={false}
                    panOnScroll
                    fitView
                    fitViewOptions={{ padding: 0.2 }}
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
                    />
                </ReactFlow>
            </div>
        </ReactFlowProvider>
    );
};

export default FlowCanvas;
