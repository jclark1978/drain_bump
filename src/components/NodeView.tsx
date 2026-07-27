import { useRef, useState } from "react";
import type { PointerEvent as ReactPointerEvent } from "react";
import { useBrainStore } from "../store/useBrainStore";
import type { BrainNode } from "../types";
import { useCanvasScale } from "./TransformContext";
import { arrangeAroundFocus } from "../utils/layout";

interface Props {
  node: BrainNode;
}

const COLORS = ["#38bdf8", "#f472b6", "#34d399", "#fbbf24", "#a78bfa", "#f87171"];

export function NodeView({ node }: Props) {
  const selectedNodeId = useBrainStore((s) => s.selectedNodeId);
  const focusedNodeId = useBrainStore((s) => s.focusedNodeId);
  const linkMode = useBrainStore((s) => s.linkMode);
  const setSelectedNode = useBrainStore((s) => s.setSelectedNode);
  const setFocusedNode = useBrainStore((s) => s.setFocusedNode);
  const updateNode = useBrainStore((s) => s.updateNode);
  const moveNode = useBrainStore((s) => s.moveNode);
  const deleteNode = useBrainStore((s) => s.deleteNode);
  const addNode = useBrainStore((s) => s.addNode);
  const startLinking = useBrainStore((s) => s.startLinking);
  const completeLinking = useBrainStore((s) => s.completeLinking);

  const [editing, setEditing] = useState(false);
  const [draft, setDraft] = useState(node.label);
  const [showColors, setShowColors] = useState(false);
  const scale = useCanvasScale();
  const dragRef = useRef<{ startX: number; startY: number; ox: number; oy: number; moved: boolean } | null>(
    null,
  );

  const isSelected = selectedNodeId === node.id;
  const isFocused = focusedNodeId === node.id;
  const isLinkSource = linkMode?.sourceId === node.id;

  const onPointerDown = (e: ReactPointerEvent<HTMLDivElement>) => {
    e.stopPropagation();
    if (editing) return;
    if (linkMode) return;
    dragRef.current = { startX: e.clientX, startY: e.clientY, ox: node.x, oy: node.y, moved: false };
    (e.target as HTMLElement).setPointerCapture(e.pointerId);
  };

  const onPointerMove = (e: ReactPointerEvent<HTMLDivElement>) => {
    const drag = dragRef.current;
    if (!drag) return;
    const dx = (e.clientX - drag.startX) / scale;
    const dy = (e.clientY - drag.startY) / scale;
    if (Math.abs(dx) > 2 || Math.abs(dy) > 2) drag.moved = true;
    moveNode(node.id, drag.ox + dx, drag.oy + dy);
  };

  const onPointerUp = (e: ReactPointerEvent<HTMLDivElement>) => {
    const drag = dragRef.current;
    dragRef.current = null;
    if (linkMode) {
      completeLinking(node.id);
      return;
    }
    if (!drag?.moved) {
      setSelectedNode(node.id);
    }
    e.stopPropagation();
  };

  const onDoubleClick = (e: React.MouseEvent) => {
    e.stopPropagation();
    setFocusedNode(node.id);
  };

  const commitEdit = () => {
    setEditing(false);
    const trimmed = draft.trim();
    updateNode(node.id, { label: trimmed.length > 0 ? trimmed : node.label });
  };

  // Re-spread a node's direct family so a freshly added sibling doesn't land
  // on top of an existing one.
  const respaceAround = (id: string) => {
    const store = useBrainStore.getState();
    const brain = store.activeBrain();
    if (!brain) return;
    const patch = arrangeAroundFocus(brain.nodes, brain.links, id);
    if (Object.keys(patch).length > 0) store.moveNodes(patch);
  };

  return (
    <div
      data-node
      className={`node ${isSelected ? "node-selected" : ""} ${isFocused ? "node-focused" : ""} ${
        isLinkSource ? "node-link-source" : ""
      } ${linkMode && !isLinkSource ? "node-link-target" : ""}`}
      style={{ left: node.x, top: node.y, borderColor: node.color }}
      onPointerDown={onPointerDown}
      onPointerMove={onPointerMove}
      onPointerUp={onPointerUp}
      onDoubleClick={onDoubleClick}
    >
      <span className="node-dot" style={{ background: node.color }} onClick={(e) => {
        e.stopPropagation();
        setShowColors((v) => !v);
      }} />
      {editing ? (
        <input
          autoFocus
          className="node-input"
          value={draft}
          onChange={(e) => setDraft(e.target.value)}
          onBlur={commitEdit}
          onKeyDown={(e) => {
            if (e.key === "Enter") commitEdit();
            if (e.key === "Escape") {
              setDraft(node.label);
              setEditing(false);
            }
          }}
          onPointerDown={(e) => e.stopPropagation()}
        />
      ) : (
        <span className="node-label">{node.label}</span>
      )}

      {showColors && (
        <div className="color-picker" onPointerDown={(e) => e.stopPropagation()}>
          {COLORS.map((c) => (
            <button
              key={c}
              style={{ background: c }}
              onClick={(e) => {
                e.stopPropagation();
                updateNode(node.id, { color: c });
                setShowColors(false);
              }}
            />
          ))}
        </div>
      )}

      {isSelected && !linkMode && (
        <div className="node-actions" onPointerDown={(e) => e.stopPropagation()}>
          <button
            title="Rename"
            onClick={(e) => {
              e.stopPropagation();
              setDraft(node.label);
              setEditing(true);
            }}
          >
            ✎
          </button>
          <button
            title="Add child"
            onClick={(e) => {
              e.stopPropagation();
              const id = addNode("New idea", {
                x: node.x,
                y: node.y + 190,
                parentId: node.id,
              });
              respaceAround(node.id);
              setSelectedNode(id);
            }}
          >
            + Child
          </button>
          <button
            title="Add parent"
            onClick={(e) => {
              e.stopPropagation();
              const id = addNode("New idea", { x: node.x, y: node.y - 190 });
              useBrainStore.getState().addLink(id, node.id, "parent-child");
              respaceAround(node.id);
              setSelectedNode(id);
            }}
          >
            + Parent
          </button>
          <button
            title="Link an existing node as a jump"
            onClick={(e) => {
              e.stopPropagation();
              startLinking(node.id, "jump");
            }}
          >
            ↔ Jump
          </button>
          <button
            title="Link an existing node as a child"
            onClick={(e) => {
              e.stopPropagation();
              startLinking(node.id, "parent-child");
            }}
          >
            ↳ Link
          </button>
          <button
            title="Delete node"
            className="danger"
            onClick={(e) => {
              e.stopPropagation();
              if (confirm(`Delete "${node.label}"?`)) deleteNode(node.id);
            }}
          >
            ✕
          </button>
        </div>
      )}
    </div>
  );
}
