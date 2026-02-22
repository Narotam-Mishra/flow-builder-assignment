import type { FlowSchema, Node, Edge, ValidationError } from './types';

export function validateFlow(schema: FlowSchema): ValidationError[] {
  const errors: ValidationError[] = [];
  const nodeIds = new Set<string>();

  if (!schema.nodes?.length) {
    errors.push({ path: 'nodes', message: 'At least one node is required.' });
    return errors;
  }

  for (const node of schema.nodes) {
    if (!node.id?.trim()) {
      errors.push({ path: `node.${node.prompt || 'unknown'}`, message: 'Node ID is required.' });
    } else if (nodeIds.has(node.id)) {
      errors.push({ path: `node.${node.id}`, message: `Duplicate node ID: "${node.id}". Node IDs must be unique.` });
    } else {
      nodeIds.add(node.id);
    }

    if (node.description === undefined || node.description === null || String(node.description).trim() === '') {
      errors.push({ path: `node.${node.id}.description`, message: 'Description is required.' });
    }

    if (!node.prompt?.trim()) {
      errors.push({ path: `node.${node.id}.prompt`, message: 'Node name/prompt is required.' });
    }

    if (node.edges) {
      for (let i = 0; i < node.edges.length; i++) {
        const edge = node.edges[i];
        if (!edge.to_node_id?.trim()) {
          errors.push({ path: `node.${node.id}.edges[${i}]`, message: 'Edge target node is required.' });
        }
        if (!edge.condition?.trim()) {
          errors.push({ path: `node.${node.id}.edges[${i}].condition`, message: 'Edge condition is required.' });
        }
      }
    }
  }

  if (schema.start_node_id === undefined || schema.start_node_id === null || String(schema.start_node_id).trim() === '') {
    errors.push({ path: 'start_node_id', message: 'Starting node must be set.' });
  } else if (!nodeIds.has(schema.start_node_id)) {
    errors.push({ path: 'start_node_id', message: `Start node "${schema.start_node_id}" does not exist.` });
  }

  for (const node of schema.nodes) {
    for (let i = 0; i < (node.edges?.length ?? 0); i++) {
      const edge = node.edges![i];
      if (edge.to_node_id?.trim() && !nodeIds.has(edge.to_node_id)) {
        errors.push({ path: `node.${node.id}.edges[${i}]`, message: `Target node "${edge.to_node_id}" does not exist.` });
      }
    }
  }

  const reachable = new Set<string>();
  const stack: string[] = [schema.start_node_id].filter(Boolean);
  while (stack.length) {
    const id = stack.pop()!;
    if (reachable.has(id)) continue;
    reachable.add(id);
    const node = schema.nodes.find((n) => n.id === id);
    node?.edges?.forEach((e) => e.to_node_id && stack.push(e.to_node_id));
  }
  for (const node of schema.nodes) {
    if (!reachable.has(node.id)) {
      errors.push({ path: `node.${node.id}`, message: `Node "${node.id}" is disconnected from the start node.` });
    }
  }

  return errors;
}

export function getNodeIds(nodes: Node[]): string[] {
  return nodes.map((n) => n.id).filter(Boolean);
}
