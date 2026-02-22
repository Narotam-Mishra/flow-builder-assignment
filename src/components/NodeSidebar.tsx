import { useState, useEffect } from 'react';
import type { Node as RFNode } from '@xyflow/react';
import type { Edge as FlowEdge } from '../types';

interface NodeSidebarProps {
  node: RFNode | null;
  allNodeIds: string[];
  startNodeId: string;
  onUpdateNode: (nodeId: string, data: { prompt: string; description: string; edges: FlowEdge[] }) => void;
  onSetStartNode: (nodeId: string) => void;
  onClose: () => void;
  validationErrors: { path: string; message: string }[];
}

export function NodeSidebar({
  node,
  allNodeIds,
  startNodeId,
  onUpdateNode,
  onSetStartNode,
  onClose,
  validationErrors,
}: NodeSidebarProps) {
  const data = node?.data as { prompt?: string; description?: string; edges?: FlowEdge[] } | undefined;
  const [prompt, setPrompt] = useState(data?.prompt ?? '');
  const [description, setDescription] = useState(data?.description ?? '');
  const [edges, setEdges] = useState<FlowEdge[]>(data?.edges ?? []);

  useEffect(() => {
    if (!node) return;
    const d = node.data as { prompt?: string; description?: string; edges?: FlowEdge[] };
    setPrompt(d.prompt ?? '');
    setDescription(d.description ?? '');
    setEdges(d.edges ?? []);
  }, [node?.id, node?.data]);

  if (!node) return null;

  const nodeErrors = validationErrors.filter((e) => e.path.includes(node.id));
  const nodeId = node.id;

  const handleSave = () => {
    onUpdateNode(nodeId, { prompt, description, edges });
  };

  const addEdge = () => {
    const targetId = allNodeIds.filter((id) => id !== nodeId)[0] ?? '';
    setEdges((prev) => [...prev, { to_node_id: targetId, condition: '' }]);
  };

  const removeEdge = (index: number) => {
    setEdges((prev) => prev.filter((_, i) => i !== index));
  };

  const updateEdge = (index: number, field: 'to_node_id' | 'condition', value: string) => {
    setEdges((prev) =>
      prev.map((e, i) => (i === index ? { ...e, [field]: value } : e))
    );
  };

  return (
    <div className="flex h-full w-[320px] flex-col border-l border-slate-200 bg-slate-50/80 shadow-lg">
      <div className="flex items-center justify-between border-b border-slate-200 bg-white px-4 py-3">
        <h2 className="font-semibold text-slate-800">Edit Node</h2>
        <button
          type="button"
          onClick={onClose}
          className="rounded p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-600"
          aria-label="Close"
        >
          <svg className="h-5 w-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
          </svg>
        </button>
      </div>

      <div className="flex-1 overflow-y-auto p-4 space-y-4">
        <div>
          <label className="mb-1 block text-sm font-medium text-slate-700">Node ID (unique)</label>
          <input
            type="text"
            value={nodeId}
            readOnly
            className="w-full rounded-lg border border-slate-200 bg-slate-100 px-3 py-2 text-sm text-slate-600"
          />
          <p className="mt-1 text-xs text-slate-500">ID cannot be changed. Use name for display.</p>
        </div>

        <div>
          <label className="mb-1 block text-sm font-medium text-slate-700">Name / Prompt</label>
          <input
            type="text"
            value={prompt}
            onChange={(e) => setPrompt(e.target.value)}
            onBlur={handleSave}
            placeholder="e.g. Check inventory"
            className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm focus:border-emerald-500 focus:outline-none focus:ring-1 focus:ring-emerald-500"
          />
        </div>

        <div>
          <label className="mb-1 block text-sm font-medium text-slate-700">Description <span className="text-red-500">*</span></label>
          <textarea
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            onBlur={handleSave}
            placeholder="Describe this step..."
            rows={3}
            className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm focus:border-emerald-500 focus:outline-none focus:ring-1 focus:ring-emerald-500"
          />
          {nodeErrors.some((e) => e.path.includes('description')) && (
            <p className="mt-1 text-xs text-red-600">Description is required.</p>
          )}
        </div>

        <div>
          <div className="mb-2 flex items-center justify-between">
            <label className="text-sm font-medium text-slate-700">Outgoing edges</label>
            <button
              type="button"
              onClick={addEdge}
              className="rounded bg-emerald-600 px-2 py-1 text-xs font-medium text-white hover:bg-emerald-700"
            >
              + Add edge
            </button>
          </div>
          <div className="space-y-3">
            {edges.map((edge, index) => (
              <div key={index} className="rounded-lg border border-slate-200 bg-white p-3">
                <div className="mb-2 flex items-center justify-between">
                  <span className="text-xs font-medium text-slate-500">Edge {index + 1}</span>
                  <button
                    type="button"
                    onClick={() => removeEdge(index)}
                    className="text-red-500 hover:text-red-700"
                    aria-label="Remove edge"
                  >
                    <svg className="h-4 w-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
                    </svg>
                  </button>
                </div>
                <div className="space-y-2">
                  <div>
                    <label className="block text-xs text-slate-500">Target node</label>
                    <select
                      value={edge.to_node_id}
                      onChange={(e) => updateEdge(index, 'to_node_id', e.target.value)}
                      onBlur={handleSave}
                      className="mt-0.5 w-full rounded border border-slate-200 px-2 py-1.5 text-sm"
                    >
                      <option value="">Select node...</option>
                      {allNodeIds.filter((id) => id !== nodeId).map((id) => (
                        <option key={id} value={id}>{id}</option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className="block text-xs text-slate-500">Condition</label>
                    <input
                      type="text"
                      value={edge.condition}
                      onChange={(e) => updateEdge(index, 'condition', e.target.value)}
                      onBlur={handleSave}
                      placeholder="e.g. success, default"
                      className="mt-0.5 w-full rounded border border-slate-200 px-2 py-1.5 text-sm"
                    />
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>

        <div>
          <label className="mb-1 block text-sm font-medium text-slate-700">Start node</label>
          <button
            type="button"
            onClick={() => onSetStartNode(nodeId)}
            className={`w-full rounded-lg border-2 py-2 text-sm font-medium transition-colors ${
              startNodeId === nodeId
                ? 'border-amber-400 bg-amber-50 text-amber-800'
                : 'border-slate-200 bg-white text-slate-600 hover:border-slate-300'
            }`}
          >
            {startNodeId === nodeId ? '✓ This is the start node' : 'Set as start node'}
          </button>
        </div>
      </div>
    </div>
  );
}
