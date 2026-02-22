# Flow Builder

A single-page visual flow builder where you can create nodes, connect them with conditional edges, and export/import the flow as JSON. Built with React, TypeScript, Tailwind CSS, and [React Flow](https://reactflow.dev/) (@xyflow/react).

## How to run

```bash
npm install
npm run dev
```

Open [http://localhost:5173](http://localhost:5173). To build for production:

```bash
npm run build
npm run preview
```

## Features

- **Canvas**: Add nodes (“+ Add node”), drag them, delete (select + Delete/Backspace). Connect nodes by dragging from a node’s bottom handle to another node’s top handle. Each edge shows a **label** (transition condition). One node can be marked as the **start** node (amber “Start” badge).
- **Node sidebar**: Click a node to open the right-hand panel. Edit the node’s **name/prompt**, **description** (required), and **outgoing edges** (add/remove, choose target node, set condition text). Set the node as the start node from here. Node **ID** is read-only and unique.
- **JSON preview**: Live schema at the bottom with simple syntax highlighting. **Copy** and **Download** buttons for the current JSON. **Import**: paste JSON and click “Import and load flow” to replace the canvas.
- **Validation**: Inline errors for duplicate node IDs, missing descriptions, missing start node, invalid edge targets, and **disconnected nodes** (not reachable from the start node). Shown above the JSON preview.
- **Keyboard**: Select a node or edge and press **Delete** or **Backspace** to remove it (no effect when focus is in an input/textarea).

## Design choices

- **React Flow** for the canvas so we get drag, pan, zoom, connections, and minimap without reimplementing.
- **Schema**: `FlowSchema` has `start_node_id` and `nodes[]`. Each node has `id`, `prompt` (display name), `description`, and `edges[]` (each with `to_node_id`, `condition`, optional `parameters`). Positions are not stored in the schema; on import, nodes are laid out in a simple grid.
- **Single source of truth**: The React Flow `nodes`/`edges` state plus `startNodeId` drive the UI. The exported JSON is derived from this state. The sidebar edits write back into node `data` and the edges array so the schema stays in sync.
- **Tailwind** for layout and styling; DM Sans and JetBrains Mono for typography. Clear error messages and visual feedback (e.g. start node badge, selected state) for a clean, intuitive UI.

## Hosting

Build and deploy the `dist` folder to Vercel, Netlify, or any static host:

```bash
npm run build
# Deploy the contents of dist/
```
