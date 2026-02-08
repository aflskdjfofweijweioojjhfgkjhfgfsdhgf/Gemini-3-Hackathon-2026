/**
 * React Flow DevTools components for debugging node state, viewport position,
 * and change events. Based on the official React Flow devtools guide:
 * https://reactflow.dev/learn/advanced-use/devtools-and-debugging
 *
 * Drop `<DevTools />` inside a `<ReactFlow>` component to enable all three
 * panels. Each sub-component works independently and can be toggled via props.
 *
 * @example
 * ```tsx
 * <ReactFlow nodes={nodes} edges={edges}>
 *   <DevTools />
 * </ReactFlow>
 * ```
 */
import {
    type Node,
    type NodeChange,
    Panel,
    useNodes,
    useStore,
    useStoreApi,
    ViewportPortal
} from '@xyflow/react';
import React, { type HTMLAttributes, useEffect, useRef } from 'react';

// ── NodeInfo (renders per-node overlay in the viewport) ──────

interface NodeInfoProps {
    /** The React Flow node to display info for. */
    node: Node;
}

/**
 * Renders a small translucent overlay anchored to a node's position
 * showing its id, type, and measured dimensions.
 */
const NodeInfo: React.FC<NodeInfoProps> = ({ node }) => {
    if (!node.measured?.width || !node.measured?.height) return null;

    return (
        <div
            style={{
                position: 'absolute',
                transform: `translate(${node.position.x}px, ${node.position.y + (node.measured.height ?? 0)}px)`,
                width: node.measured.width,
            }}
            className="text-[10px] leading-tight font-mono bg-amber-100/90 dark:bg-amber-900/80 text-amber-900 dark:text-amber-100 border border-amber-300 dark:border-amber-700 rounded px-1.5 py-1 pointer-events-none shadow-sm"
        >
            <div className="font-semibold truncate">id: {node.id}</div>
            <div>type: {node.type}</div>
            <div>
                {Math.round(node.measured.width)} × {Math.round(node.measured.height)}
            </div>
        </div>
    );
};

// ── NodeInspector ────────────────────────────────────────────

/**
 * Overlays debug info on every node in the flow using `useNodes()`
 * and `<ViewportPortal />`. Re-renders whenever any node changes,
 * making it ideal for debugging position and dimension issues.
 */
const NodeInspector: React.FC = () => {
    const nodes = useNodes();

    return (
        <ViewportPortal>
            {nodes.map((node) => (
                <NodeInfo key={node.id} node={node} />
            ))}
        </ViewportPortal>
    );
};

// ── ChangeLogger ────────────────────────────────────────────

/**
 * Intercepts the internal `onNodesChange` handler to log every
 * `NodeChange` event dispatched by React Flow. Uses `useStore` and
 * `useStoreApi` to wrap the handler without affecting the existing
 * change pipeline.
 *
 * Logged changes include position updates, dimension measurements,
 * selections, additions, and removals.
 */
const ChangeLogger: React.FC = () => {
    const storeApi = useStoreApi();
    const onNodesChangeIntercepted = useRef(false);

    useEffect(() => {
        if (onNodesChangeIntercepted.current) return;
        onNodesChangeIntercepted.current = true;

        const originalOnNodesChange = storeApi.getState().onNodesChange;

        storeApi.setState({
            onNodesChange: (changes: NodeChange[]) => {
                // Filter out high-frequency dimension changes for cleaner logs
                const meaningful = changes.filter((c) => c.type !== 'dimensions');
                if (meaningful.length > 0) {
                    console.log('[ChangeLogger] Node changes:', meaningful);
                }

                // Forward to the original handler so the flow still works
                originalOnNodesChange?.(changes);
            },
        });

        return () => {
            // Restore the original handler on unmount
            storeApi.setState({ onNodesChange: originalOnNodesChange });
            onNodesChangeIntercepted.current = false;
        };
    }, [storeApi]);

    return null;
};

// ── ViewportLogger ──────────────────────────────────────────

/**
 * Displays the current viewport position (`x`, `y`) and `zoom` level
 * in a fixed panel at the bottom-left of the flow canvas.
 *
 * Reads the internal `transform` state via `useStore` which holds
 * the d3-zoom transform as a `[x, y, zoom]` tuple.
 */
const ViewportLogger: React.FC = () => {
    const transform = useStore(
        (state) => `x: ${state.transform[0].toFixed(1)}, y: ${state.transform[1].toFixed(1)}, zoom: ${state.transform[2].toFixed(2)}`,
    );

    return (
        <Panel position="bottom-left">
            <div className="text-[11px] font-mono bg-gray-900/80 text-emerald-300 px-3 py-1.5 rounded-lg shadow-lg backdrop-blur-sm border border-gray-700/50">
                {transform}
            </div>
        </Panel>
    );
};

// ── DevTools (combined wrapper) ─────────────────────────────

export interface DevToolsProps extends HTMLAttributes<HTMLDivElement> {
    /** Show per-node id/type/dimension overlays. Defaults to true. */
    nodeInspector?: boolean;
    /** Log node change events to the browser console. Defaults to true. */
    changeLogger?: boolean;
    /** Show viewport x/y/zoom in a bottom-left panel. Defaults to true. */
    viewportLogger?: boolean;
}

/**
 * Combined React Flow DevTools component. Place inside a `<ReactFlow>`
 * element to enable debugging overlays and console logging.
 *
 * All three sub-tools are enabled by default and can be individually
 * toggled via boolean props.
 *
 * @example
 * ```tsx
 * <ReactFlow nodes={nodes} edges={edges}>
 *   <Background />
 *   <Controls />
 *   <DevTools changeLogger={false} />
 * </ReactFlow>
 * ```
 */
const DevTools: React.FC<DevToolsProps> = ({
    nodeInspector = true,
    changeLogger = true,
    viewportLogger = true,
}) => {
    return (
        <>
            {nodeInspector && <NodeInspector />}
            {changeLogger && <ChangeLogger />}
            {viewportLogger && <ViewportLogger />}
        </>
    );
};

export default DevTools;
