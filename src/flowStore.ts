import type { Node as RFNode, Edge as RFEdge } from '@xyflow/react';
import type { FlowSchema, Node, Edge } from './types';

const DEFAULT_POSITION = { x: 100, y: 100 };

export function schemaToReactFlow(schema: FlowSchema): { nodes: RFNode[]; edges: RFEdge[] } {
  const nodes: RFNode[] = schema.nodes.map((n, i) => ({
    id: n.id,
    type: 'flowNode',
    position: { x: 200 + i * 280, y: 100 + (i % 2) * 120 },
    data: {
      label: n.prompt || n.id,
      isStart: schema.start_node_id === n.id,
      description: n.description,
      prompt: n.prompt,
      edges: n.edges ?? [],
    },
  }));

  const edges: RFEdge[] = [];
  for (const n of schema.nodes) {
    for (const e of n.edges ?? []) {
      if (!e.to_node_id) continue;
      const edgeId = `${n.id}->${e.to_node_id}-${e.condition}`;
      edges.push({
        id: edgeId,
        source: n.id,
        target: e.to_node_id,
        label: e.condition,
        type: 'smoothstep',
        data: { condition: e.condition, parameters: e.parameters },
      });
    }
  }

  return { nodes, edges };
}

export function reactFlowToSchema(
  rfNodes: RFNode[],
  rfEdges: RFEdge[],
  startNodeId: string
): FlowSchema {
  const nodes: Node[] = rfNodes.map((rn) => {
    const data = rn.data as { prompt?: string; description?: string; edges?: Edge[] };
    const dataEdges = (data.edges ?? []) as Edge[];
    const outgoing = rfEdges.filter((e) => e.source === rn.id);
    const edges: Edge[] =
      dataEdges.length > 0
        ? dataEdges
        : outgoing.map((e) => ({
            to_node_id: e.target,
            condition: (e.label as string) || (e.data as { condition?: string })?.condition || '',
            parameters: (e.data as { parameters?: Record<string, string> })?.parameters,
          }));
    return {
      id: rn.id,
      prompt: data.prompt ?? rn.id,
      description: data.description ?? '',
      edges,
    };
  });

  return {
    start_node_id: startNodeId,
    nodes,
  };
}

export function createEmptySchema(): FlowSchema {
  return {
    start_node_id: '',
    nodes: [],
  };
}

export function createNewNode(id: string, position?: { x: number; y: number }): Node {
  return {
    id,
    prompt: id,
    description: '',
    edges: [],
  };
}

export function generateNodeId(existingIds: Set<string>): string {
  let n = 1;
  while (existingIds.has(`node_${n}`)) n++;
  return `node_${n}`;
}
