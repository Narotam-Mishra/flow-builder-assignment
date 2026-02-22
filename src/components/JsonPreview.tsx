import { useState } from 'react';
import type { FlowSchema } from '../types';
import type { ValidationError } from '../types';

interface JsonPreviewProps {
  schema: FlowSchema;
  errors: ValidationError[];
  onImport: (json: string) => void;
}

function syntaxHighlight(json: string): string {
  return json
    .replace(/("(\\u[a-zA-Z0-9]{4}|\\[^u]|[^\\"])*"(\s*:)?|\b(true|false|null)\b|-?\d+(?:\.\d*)?(?:[eE][+\-]?\d+)?)/g, (match) => {
      let cls = 'text-slate-700';
      if (/^"/.test(match)) {
        if (/:$/.test(match)) cls = 'text-emerald-700 font-medium';
        else cls = 'text-amber-700';
      } else if (/true|false/.test(match)) cls = 'text-blue-600';
      else if (/null/.test(match)) cls = 'text-slate-400';
      else if (/^-?\d/.test(match)) cls = 'text-teal-600';
      return `<span class="${cls}">${match.replace(/</g, '&lt;')}</span>`;
    });
}

export function JsonPreview({ schema, errors, onImport }: JsonPreviewProps) {
  const [raw, setRaw] = useState('');
  const [importError, setImportError] = useState('');
  const jsonString = JSON.stringify(schema, null, 2);

  const handleCopy = async () => {
    await navigator.clipboard.writeText(jsonString);
  };

  const handleDownload = () => {
    const blob = new Blob([jsonString], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'flow.json';
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleImport = () => {
    setImportError('');
    try {
      const parsed = JSON.parse(raw) as FlowSchema;
      if (!parsed.nodes || !Array.isArray(parsed.nodes)) {
        setImportError('Invalid schema: "nodes" must be an array.');
        return;
      }
      onImport(raw);
      setRaw('');
    } catch (e) {
      setImportError(e instanceof Error ? e.message : 'Invalid JSON');
    }
  };

  return (
    <div className="flex h-full flex-col border-t border-slate-200 bg-white">
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-200 bg-slate-50 px-4 py-2">
        <span className="text-sm font-medium text-slate-700">JSON Preview</span>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={handleCopy}
            className="rounded bg-slate-200 px-2 py-1 text-xs font-medium text-slate-700 hover:bg-slate-300"
          >
            Copy
          </button>
          <button
            type="button"
            onClick={handleDownload}
            className="rounded bg-slate-200 px-2 py-1 text-xs font-medium text-slate-700 hover:bg-slate-300"
          >
            Download
          </button>
        </div>
      </div>

      {errors.length > 0 && (
        <div className="border-b border-amber-200 bg-amber-50 px-4 py-2">
          <p className="text-xs font-medium text-amber-800">Validation</p>
          <ul className="mt-1 list-inside list-disc text-xs text-amber-700">
            {errors.map((e, i) => (
              <li key={i}>{e.message}</li>
            ))}
          </ul>
        </div>
      )}

      <div className="flex-1 overflow-auto p-4">
        <pre className="font-mono text-xs leading-relaxed" dangerouslySetInnerHTML={{ __html: syntaxHighlight(jsonString) }} />
      </div>

      <div className="border-t border-slate-200 bg-slate-50 p-4">
        <p className="mb-2 text-xs font-medium text-slate-600">Import JSON</p>
        <textarea
          value={raw}
          onChange={(e) => setRaw(e.target.value)}
          placeholder='Paste flow JSON here...'
          rows={4}
          className="w-full rounded border border-slate-200 bg-white px-3 py-2 font-mono text-xs focus:border-emerald-500 focus:outline-none"
        />
        {importError && <p className="mt-1 text-xs text-red-600">{importError}</p>}
        <button
          type="button"
          onClick={handleImport}
          className="mt-2 rounded bg-emerald-600 px-3 py-1.5 text-xs font-medium text-white hover:bg-emerald-700"
        >
          Import and load flow
        </button>
      </div>
    </div>
  );
}
