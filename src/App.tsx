import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  ReactFlow,
  Background,
  Controls,
  MiniMap,
  addEdge,
  useNodesState,
  useEdgesState,
  type Connection,
  type Node,
  type OnNodesDelete,
  type OnEdgesDelete,
  Panel,
} from '@xyflow/react';
import '@xyflow/react/dist/style.css';

import { FlowNode } from './components/FlowNode';
import { NodeSidebar } from './components/NodeSidebar';
import { JsonPreview } from './components/JsonPreview';
import type { FlowSchema, Edge as FlowEdge } from './types';
import { validateFlow } from './validation';
import {
  schemaToReactFlow,
  reactFlowToSchema,
  createEmptySchema,
  createNewNode,
  generateNodeId,
} from './flowStore';

const nodeTypes = { flowNode: FlowNode };

const emptySchema = createEmptySchema();

export default function App() {
  const [startNodeId, setStartNodeId] = useState('node_1');
  const [selectedNodeId, setSelectedNodeId] = useState<string | null>(null);
  const [initialSchema] = useState<FlowSchema>(() => ({
    ...emptySchema,
    nodes: [{ ...createNewNode('node_1'), description: 'First step' }],
    start_node_id: 'node_1',
  }));

  const { nodes: initialNodes, edges: initialEdges } = useMemo(
    () => schemaToReactFlow(initialSchema),
    []
  );

  const [nodes, setNodes, onNodesChange] = useNodesState(initialNodes);
  const [edges, setEdges, onEdgesChange] = useEdgesState(initialEdges);

  const selectedNode = useMemo(() => nodes.find((n) => n.id === selectedNodeId) ?? null, [nodes, selectedNodeId]);
  const allNodeIds = useMemo(() => nodes.map((n) => n.id), [nodes]);

  const schema = useMemo(
    () => reactFlowToSchema(nodes, edges, startNodeId),
    [nodes, edges, startNodeId]
  );

  const validationErrors = useMemo(() => validateFlow(schema), [schema]);

  useEffect(() => {
    if (!startNodeId && nodes.length > 0) setStartNodeId(nodes[0].id);
  }, [nodes, startNodeId]);

  const updateNodeData = useCallback(
    (nodeId: string, data: { prompt: string; description: string; edges: FlowEdge[] }) => {
      setNodes((nds) =>
        nds.map((n) => {
          if (n.id !== nodeId) return n;
          return {
            ...n,
            data: {
              ...n.data,
              label: data.prompt,
              prompt: data.prompt,
              description: data.description,
              edges: data.edges,
            },
          };
        })
      );
      setEdges((eds) => {
        const without = eds.filter((e) => e.source !== nodeId);
        const newEdges = data.edges
          .filter((e) => e.to_node_id)
          .map((e, i) => ({
            id: `${nodeId}->${e.to_node_id}-${e.condition}-${i}`,
            source: nodeId,
            target: e.to_node_id,
            label: e.condition,
            type: 'smoothstep',
            data: { condition: e.condition, parameters: e.parameters },
          }));
        return [...without, ...newEdges];
      });
    },
    [setNodes, setEdges]
  );

  const onConnect = useCallback(
    (connection: Connection) => {
      if (!connection.source || !connection.target) return;
      setEdges((eds) =>
        addEdge(
          {
            ...connection,
            label: 'condition',
            type: 'smoothstep',
          },
          eds
        )
      );
      const sourceNode = nodes.find((n) => n.id === connection.source);
      if (sourceNode) {
        const data = sourceNode.data as { prompt?: string; description?: string; edges?: FlowEdge[] };
        const existing = data.edges ?? [];
        const newEdge: FlowEdge = {
          to_node_id: connection.target,
          condition: 'condition',
        };
        updateNodeData(connection.source!, {
          prompt: (data.prompt as string) ?? sourceNode.id,
          description: (data.description as string) ?? '',
          edges: [...existing, newEdge],
        });
      }
    },
    [nodes, setEdges, updateNodeData]
  );

  const onNodeClick = useCallback((_: React.MouseEvent, node: Node) => {
    setSelectedNodeId(node.id);
  }, []);

  const onPaneClick = useCallback(() => {
    setSelectedNodeId(null);
  }, []);

  const onSetStartNode = useCallback((nodeId: string) => {
    setStartNodeId(nodeId);
    setNodes((nds) =>
      nds.map((n) => ({
        ...n,
        data: { ...n.data, isStart: n.id === nodeId },
      }))
    );
  }, [setNodes]);

  const addNewNode = useCallback(() => {
    const existingIds = new Set(nodes.map((n) => n.id));
    const id = generateNodeId(existingIds);
    const newNode: Node = {
      id,
      type: 'flowNode',
      position: { x: 250 + nodes.length * 50, y: 150 + (nodes.length % 3) * 80 },
      data: {
        label: id,
        isStart: nodes.length === 0,
        prompt: id,
        description: '',
        edges: [],
      },
    };
    setNodes((nds) => [...nds, newNode]);
    if (nodes.length === 0) setStartNodeId(id);
  }, [nodes, setNodes]);

  const onNodesDelete: OnNodesDelete = useCallback(
    (deleted) => {
      const ids = new Set(deleted.map((n) => n.id));
      if (ids.has(startNodeId)) {
        const next = nodes.find((n) => !ids.has(n.id));
        setStartNodeId(next?.id ?? '');
      }
      if (selectedNodeId && ids.has(selectedNodeId)) setSelectedNodeId(null);
    },
    [nodes, startNodeId, selectedNodeId]
  );

  const onEdgesDelete: OnEdgesDelete = useCallback((deleted) => {
    deleted.forEach((edge) => {
      const source = nodes.find((n) => n.id === edge.source);
      if (!source) return;
      const data = source.data as { prompt?: string; description?: string; edges?: FlowEdge[] };
      const edgesList = (data.edges ?? []).filter(
        (e) => !(e.to_node_id === edge.target && e.condition === (edge.label as string))
      );
      updateNodeData(edge.source, {
        prompt: (data.prompt as string) ?? source.id,
        description: (data.description as string) ?? '',
        edges: edgesList,
      });
    });
  }, [nodes, updateNodeData]);

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key !== 'Delete' && e.key !== 'Backspace') return;
      const target = e.target as HTMLElement;
      if (target.closest('input, textarea, select')) return;
      e.preventDefault();
      const selectedNodes = nodes.filter((n) => n.selected);
      const selectedEdges = edges.filter((e) => e.selected);
      if (selectedNodes.length) {
        setNodes((nds) => nds.filter((n) => !n.selected));
        setEdges((eds) => eds.filter((e) => !selectedNodes.some((n) => n.id === e.source || n.id === e.target)));
        if (selectedNodes.some((n) => n.id === startNodeId)) {
          const next = nodes.find((n) => !n.selected);
          setStartNodeId(next?.id ?? '');
        }
        if (selectedNodeId && selectedNodes.some((n) => n.id === selectedNodeId)) setSelectedNodeId(null);
      } else if (selectedEdges.length) {
        setEdges((eds) => eds.filter((e) => !e.selected));
        selectedEdges.forEach((edge) => {
          const source = nodes.find((n) => n.id === edge.source);
          if (!source) return;
          const data = source.data as { prompt?: string; description?: string; edges?: FlowEdge[] };
          const edgesList = (data.edges ?? []).filter(
            (e) => !(e.to_node_id === edge.target && (e.condition === (edge.label as string) || !edge.label))
          );
          updateNodeData(edge.source, {
            prompt: (data.prompt as string) ?? source.id,
            description: (data.description as string) ?? '',
            edges: edgesList,
          });
        });
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [nodes, edges, selectedNodeId, startNodeId, setNodes, setEdges, updateNodeData]);

  const handleImport = useCallback((jsonString: string) => {
    try {
      const parsed = JSON.parse(jsonString) as FlowSchema;
      const { nodes: newNodes, edges: newEdges } = schemaToReactFlow(parsed);
      setNodes(newNodes);
      setEdges(newEdges);
      setStartNodeId(parsed.start_node_id ?? '');
      setSelectedNodeId(null);
    } catch {
      // JsonPreview shows error
    }
  }, [setNodes, setEdges]);

  return (
    <div className="flex h-screen flex-col bg-slate-100">
      <header className="flex shrink-0 items-center justify-between border-b border-slate-200 bg-white px-6 py-3 shadow-sm">
        <h1 className="text-xl font-bold text-slate-800">Flow Builder</h1>
        <button
          type="button"
          onClick={addNewNode}
          className="rounded-lg bg-emerald-600 px-4 py-2 text-sm font-medium text-white shadow hover:bg-emerald-700"
        >
          + Add node
        </button>
      </header>

      <div className="flex flex-1 min-h-0">
        <main className="flex-1 flex flex-col min-w-0">
          <div className="relative flex-1 min-h-0">
            <ReactFlow
              nodes={nodes}
              edges={edges}
              onNodesChange={onNodesChange}
              onEdgesChange={onEdgesChange}
              onConnect={onConnect}
              onNodeClick={onNodeClick}
              onPaneClick={onPaneClick}
              onNodesDelete={onNodesDelete}
              onEdgesDelete={onEdgesDelete}
              nodeTypes={nodeTypes}
              fitView
              fitViewOptions={{ padding: 0.2 }}
              defaultEdgeOptions={{ type: 'smoothstep', labelBgStyle: { fill: '#f8fafc' }, labelBgPadding: [8, 4], labelBgBorderRadius: 4 }}
            >
              <Background gap={16} size={1} color="#cbd5e1" />
              <Controls className="!border-slate-200 !shadow" />
              <MiniMap className="!bg-slate-100" nodeColor="#10b981" />
              <Panel position="top-left" className="rounded bg-white/90 px-3 py-2 text-xs text-slate-600 shadow">
                Drag nodes • Connect from handles • Delete: select then press Delete
              </Panel>
            </ReactFlow>
          </div>
          <div className="h-[240px] shrink-0 overflow-hidden">
            <JsonPreview schema={schema} errors={validationErrors} onImport={handleImport} />
          </div>
        </main>

        {selectedNode && (
          <aside className="shrink-0">
            <NodeSidebar
              node={selectedNode}
              allNodeIds={allNodeIds}
              startNodeId={startNodeId}
              onUpdateNode={updateNodeData}
              onSetStartNode={onSetStartNode}
              onClose={() => setSelectedNodeId(null)}
              validationErrors={validationErrors}
            />
          </aside>
        )}
      </div>
    </div>
  );
}
