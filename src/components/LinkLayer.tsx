import { useBrainStore } from "../store/useBrainStore";
import type { BrainLink, BrainNode } from "../types";

interface Props {
  nodes: BrainNode[];
  links: BrainLink[];
}

/** Curved control point for a jump link, bowed perpendicular to the
 * straight line between the two nodes so it stays visible even when the
 * nodes sit directly beside each other (their pill shapes would otherwise
 * cover a plain straight line end-to-end). */
function jumpControlPoint(from: BrainNode, to: BrainNode) {
  const dx = to.x - from.x;
  const dy = to.y - from.y;
  const len = Math.hypot(dx, dy) || 1;
  const bow = Math.min(70, Math.max(30, len * 0.3));
  const nx = -dy / len;
  const ny = dx / len;
  return { x: (from.x + to.x) / 2 + nx * bow, y: (from.y + to.y) / 2 + ny * bow };
}

export function LinkLayer({ nodes, links }: Props) {
  const byId = new Map(nodes.map((n) => [n.id, n]));
  const focusedNodeId = useBrainStore((s) => s.focusedNodeId);
  const deleteLink = useBrainStore((s) => s.deleteLink);

  return (
    <svg className="link-layer" width={1} height={1} style={{ overflow: "visible" }}>
      <defs>
        <marker id="arrow-parent" markerWidth="10" markerHeight="10" refX="8" refY="3" orient="auto">
          <path d="M0,0 L8,3 L0,6 Z" fill="var(--link-parent)" />
        </marker>
      </defs>
      {links.map((link) => {
        const from = byId.get(link.fromId);
        const to = byId.get(link.toId);
        if (!from || !to) return null;
        const touchesFocus = focusedNodeId === link.fromId || focusedNodeId === link.toId;
        const isJump = link.type === "jump";
        const onRemove = (e: React.MouseEvent) => {
          e.stopPropagation();
          if (confirm(isJump ? "Remove this jump link?" : "Remove this parent/child link?")) {
            deleteLink(link.id);
          }
        };
        return (
          <g key={link.id} className={`link ${isJump ? "link-jump" : "link-parent"} ${touchesFocus ? "link-active" : ""}`}>
            {isJump ? (
              (() => {
                const c = jumpControlPoint(from, to);
                return (
                  <path
                    d={`M ${from.x},${from.y} Q ${c.x},${c.y} ${to.x},${to.y}`}
                    fill="none"
                    onDoubleClick={onRemove}
                  />
                );
              })()
            ) : (
              <line
                x1={from.x}
                y1={from.y}
                x2={to.x}
                y2={to.y}
                markerEnd="url(#arrow-parent)"
                onDoubleClick={onRemove}
              />
            )}
          </g>
        );
      })}
    </svg>
  );
}
