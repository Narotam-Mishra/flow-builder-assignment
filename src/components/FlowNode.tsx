import { memo } from 'react';
import { Handle, Position, type NodeProps } from '@xyflow/react';

function FlowNodeComponent({ data, selected }: NodeProps) {
  const isStart = data.isStart as boolean;
  const label = (data.label as string) || 'Node';

  return (
    <div
      className={`
        relative min-w-[140px] rounded-xl border-2 bg-white px-4 py-3 shadow-md
        transition-all duration-150
        ${selected ? 'border-emerald-500 ring-2 ring-emerald-200' : 'border-slate-200 hover:border-slate-300'}
        ${isStart ? 'ring-2 ring-amber-200 border-amber-400' : ''}
      `}
    >
      {isStart && (
        <div className="absolute -top-2 left-1/2 -translate-x-1/2 rounded-full bg-amber-400 px-2 py-0.5 text-xs font-semibold text-amber-900 shadow">
          Start
        </div>
      )}
      <Handle type="target" position={Position.Top} className="!h-2 !w-2 !border-2 !border-slate-400 !bg-white" />
      <div className="py-0.5 font-medium text-slate-800">{label}</div>
      <Handle type="source" position={Position.Bottom} className="!h-2 !w-2 !border-2 !border-slate-400 !bg-white" />
    </div>
  );
}

export const FlowNode = memo(FlowNodeComponent);
