import { useRef, useState } from "react";
import { useBrainStore } from "../store/useBrainStore";

export function Sidebar({ open, onClose }: { open: boolean; onClose: () => void }) {
  const brainOrder = useBrainStore((s) => s.brainOrder);
  const brains = useBrainStore((s) => s.brains);
  const activeBrainId = useBrainStore((s) => s.activeBrainId);
  const setActiveBrain = useBrainStore((s) => s.setActiveBrain);
  const createBrain = useBrainStore((s) => s.createBrain);
  const renameBrain = useBrainStore((s) => s.renameBrain);
  const deleteBrain = useBrainStore((s) => s.deleteBrain);
  const exportBrain = useBrainStore((s) => s.exportBrain);
  const importBrain = useBrainStore((s) => s.importBrain);

  const [renamingId, setRenamingId] = useState<string | null>(null);
  const [draft, setDraft] = useState("");
  const fileInput = useRef<HTMLInputElement>(null);

  const handleImport = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    file.text().then((text) => {
      try {
        const data = JSON.parse(text);
        if (data?.brain?.nodes) importBrain(data);
        else alert("That file doesn't look like a MindBrain export.");
      } catch {
        alert("Couldn't parse that file as JSON.");
      }
    });
    e.target.value = "";
  };

  const download = (id: string) => {
    const data = exportBrain(id);
    const blob = new Blob([JSON.stringify(data, null, 2)], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `${data.brain.name.replace(/\s+/g, "-").toLowerCase()}.mindbrain.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <aside className={`sidebar ${open ? "sidebar-open" : ""}`}>
      <div className="sidebar-header">
        <h2>My Brains</h2>
        <button className="icon-btn" onClick={onClose} aria-label="Close sidebar">
          ✕
        </button>
      </div>
      <ul className="brain-list">
        {brainOrder.map((id) => {
          const brain = brains[id];
          if (!brain) return null;
          const isActive = id === activeBrainId;
          return (
            <li key={id} className={isActive ? "active" : ""}>
              {renamingId === id ? (
                <input
                  autoFocus
                  value={draft}
                  onChange={(e) => setDraft(e.target.value)}
                  onBlur={() => {
                    if (draft.trim()) renameBrain(id, draft.trim());
                    setRenamingId(null);
                  }}
                  onKeyDown={(e) => {
                    if (e.key === "Enter") (e.target as HTMLInputElement).blur();
                  }}
                />
              ) : (
                <button className="brain-name" onClick={() => setActiveBrain(id)}>
                  {brain.name}
                  <span className="brain-meta">{brain.nodes.length} ideas</span>
                </button>
              )}
              <div className="brain-row-actions">
                <button
                  title="Rename"
                  onClick={() => {
                    setRenamingId(id);
                    setDraft(brain.name);
                  }}
                >
                  ✎
                </button>
                <button title="Export" onClick={() => download(id)}>
                  ⇩
                </button>
                <button
                  title="Delete brain"
                  className="danger"
                  onClick={() => {
                    if (brainOrder.length <= 1) {
                      alert("You need at least one brain.");
                      return;
                    }
                    if (confirm(`Delete "${brain.name}" and everything in it?`)) deleteBrain(id);
                  }}
                >
                  ✕
                </button>
              </div>
            </li>
          );
        })}
      </ul>
      <div className="sidebar-footer">
        <button
          className="primary"
          onClick={() => {
            const name = prompt("Name your new brain:", "New Brain");
            if (name && name.trim()) createBrain(name.trim());
          }}
        >
          + New Brain
        </button>
        <button onClick={() => fileInput.current?.click()}>Import…</button>
        <input ref={fileInput} type="file" accept="application/json" hidden onChange={handleImport} />
      </div>
    </aside>
  );
}
