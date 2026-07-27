import { useMemo, useState } from "react";
import { useBrainStore } from "../store/useBrainStore";

export function Toolbar({ onToggleSidebar }: { onToggleSidebar: () => void }) {
  const brain = useBrainStore((s) => (s.activeBrainId ? s.brains[s.activeBrainId] : null));
  const autoArrange = useBrainStore((s) => s.autoArrange);
  const setAutoArrange = useBrainStore((s) => s.setAutoArrange);
  const setFocusedNode = useBrainStore((s) => s.setFocusedNode);
  const setSelectedNode = useBrainStore((s) => s.setSelectedNode);
  const addNode = useBrainStore((s) => s.addNode);
  const undo = useBrainStore((s) => s.undo);
  const redo = useBrainStore((s) => s.redo);
  const canUndo = useBrainStore((s) => s.past.length > 0);
  const canRedo = useBrainStore((s) => s.future.length > 0);

  const [query, setQuery] = useState("");
  const [showResults, setShowResults] = useState(false);

  const results = useMemo(() => {
    if (!brain || query.trim().length === 0) return [];
    const q = query.trim().toLowerCase();
    return brain.nodes.filter((n) => n.label.toLowerCase().includes(q)).slice(0, 8);
  }, [brain, query]);

  const goTo = (id: string) => {
    setFocusedNode(id);
    setSelectedNode(id);
    setQuery("");
    setShowResults(false);
  };

  return (
    <div className="toolbar">
      <button className="icon-btn" onClick={onToggleSidebar} title="My Brains" aria-label="Toggle sidebar">
        ☰
      </button>
      <strong className="brain-title">{brain?.name ?? "MindBrain"}</strong>

      <div className="search">
        <input
          value={query}
          placeholder="Search ideas…"
          onChange={(e) => {
            setQuery(e.target.value);
            setShowResults(true);
          }}
          onFocus={() => setShowResults(true)}
          onKeyDown={(e) => {
            if (e.key === "Enter" && results[0]) goTo(results[0].id);
            if (e.key === "Escape") setShowResults(false);
          }}
        />
        {showResults && results.length > 0 && (
          <ul className="search-results">
            {results.map((n) => (
              <li key={n.id}>
                <button onClick={() => goTo(n.id)}>{n.label}</button>
              </li>
            ))}
          </ul>
        )}
      </div>

      <button
        onClick={() => {
          const id = addNode("New idea", { x: 0, y: 0 });
          goTo(id);
        }}
        title="Add a free-floating idea"
      >
        + Idea
      </button>

      <button onClick={undo} disabled={!canUndo} title="Undo">
        ↶
      </button>
      <button onClick={redo} disabled={!canRedo} title="Redo">
        ↷
      </button>

      <label className="auto-arrange-toggle" title="Automatically arrange parents/children/jumps around the focused idea">
        <input type="checkbox" checked={autoArrange} onChange={(e) => setAutoArrange(e.target.checked)} />
        Auto-arrange
      </label>
    </div>
  );
}
