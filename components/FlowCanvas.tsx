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
import { GitMerge } from 'lucide-react';
import React, { useMemo } from 'react';
import { FlowDoc, ResumeIndexEntry } from '../types';
import ResumeCard from './ResumeCard';

// ── Layout constants ────────────────────────────────────────
/** Horizontal gap between the flow node column and the resume column. */
const COL_GAP = 480;
/** Vertical spacing between stacked resume cards. */
const ROW_GAP = 300;
/** Width of the flow root node. */
const FLOW_NODE_W = 260;
/** Width of a resume card node. */
const RESUME_NODE_W = 380;

// ── Custom node type data ───────────────────────────────────

/** Data payload carried by the flow root node. */
interface FlowNodeData extends Record<string, unknown> {
    title: string;
    resumeCount: number;
}

/** Data payload carried by each resume card node. */
interface ResumeNodeData extends Record<string, unknown> {
    resume: ResumeIndexEntry;
    uid: string;
}

// ── FlowRootNode ────────────────────────────────────────────

/**
 * Custom React Flow node representing the flow root.
 *
 * Renders a compact indigo card with the flow title, resume count,
 * and a single source handle on the right edge.
 */
const FlowRootNode: React.FC<NodeProps<Node<FlowNodeData>>> = ({ data }) => (
    <div className="flex flex-col items-center gap-2 rounded-2xl border-2 border-indigo-200 dark:border-indigo-700 bg-indigo-50/90 dark:bg-indigo-950/60 shadow-lg px-6 py-5 backdrop-blur-sm"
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
        {/* Single source handle on the right */}
        <Handle
            type="source"
            position={Position.Right}
            className="!w-3 !h-3 !bg-indigo-500 !border-2 !border-indigo-300 dark:!border-indigo-600"
        />
    </div>
);

// ── ResumeCardNode ──────────────────────────────────────────

/**
 * Custom React Flow node wrapping the existing `ResumeCard` component.
 *
 * Has a single target handle on the left for the incoming edge from
 * the flow root node.
 */
const ResumeCardNode: React.FC<NodeProps<Node<ResumeNodeData>>> = ({ data }) => (
    <div style={{ width: RESUME_NODE_W }} className="relative">
        {/* Target handle on the left */}
        <Handle
            type="target"
            position={Position.Left}
            className="!w-3 !h-3 !bg-gray-400 !border-2 !border-gray-300 dark:!border-gray-600"
        />
        <ResumeCard resume={data.resume} uid={data.uid} />
    </div>
);

// ── Node type registry ──────────────────────────────────────
const nodeTypes = {
    flowRoot: FlowRootNode,
    resumeCard: ResumeCardNode,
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
 * Infinite-canvas React Flow visualisation of a flow and its child resumes.
 *
 * Layout: flow root node on the left, resume cards stacked vertically on the
 * right with edges connecting the flow node to each resume card.
 *
 * The canvas is read-only — nodes cannot be dragged or connected.
 */
const FlowCanvas: React.FC<FlowCanvasProps> = ({ flow, resumes, uid }) => {
    const { nodes, edges } = useMemo(() => {
        const totalHeight = resumes.length * ROW_GAP;
        const flowY = Math.max(0, (totalHeight - ROW_GAP) / 2);

        const flowNode: Node<FlowNodeData> = {
            id: 'flow-root',
            type: 'flowRoot',
            position: { x: 0, y: flowY },
            data: { title: flow.title, resumeCount: resumes.length },
            draggable: false,
            selectable: false,
        };

        const resumeNodes: Node<ResumeNodeData>[] = resumes.map((r, i) => ({
            id: `resume-${r.id}`,
            type: 'resumeCard',
            position: { x: COL_GAP, y: i * ROW_GAP },
            data: { resume: r, uid },
            draggable: false,
            selectable: false,
        }));

        const edgeList: Edge[] = resumes.map(r => ({
            id: `edge-${r.id}`,
            source: 'flow-root',
            target: `resume-${r.id}`,
            type: 'smoothstep',
            animated: true,
            style: { stroke: '#818cf8', strokeWidth: 2 },
        }));

        return { nodes: [flowNode, ...resumeNodes], edges: edgeList };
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
                    fitViewOptions={{ padding: 0.3 }}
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
