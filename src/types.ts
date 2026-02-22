export interface Edge {
  to_node_id: string;
  condition: string;
  parameters?: Record<string, string>;
}

export interface Node {
  id: string;
  description?: string;
  prompt: string;
  edges: Edge[];
}

export interface FlowSchema {
  start_node_id: string;
  nodes: Node[];
}

export interface ValidationError {
  path: string;
  message: string;
}
