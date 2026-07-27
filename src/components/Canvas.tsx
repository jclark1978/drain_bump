import { useCallback, useEffect, useRef, useState } from "react";
import type { PointerEvent as ReactPointerEvent } from "react";
import { useBrainStore } from "../store/useBrainStore";
import { NodeView } from "./NodeView";
import { LinkLayer } from "./LinkLayer";
import { arrangeAroundFocus } from "../utils/layout";
import { ScaleContext } from "./TransformContext";

export interface Transform {
  x: number;
  y: number;
  scale: number;
}

const MIN_SCALE = 0.15;
const MAX_SCALE = 2.5;

export function Canvas() {
  const brain = useBrainStore((s) => (s.activeBrainId ? s.brains[s.activeBrainId] : null));
  const focusedNodeId = useBrainStore((s) => s.focusedNodeId);
  const linkMode = useBrainStore((s) => s.linkMode);
  const autoArrange = useBrainStore((s) => s.autoArrange);
  const cancelLinking = useBrainStore((s) => s.cancelLinking);
  const setSelectedNode = useBrainStore((s) => s.setSelectedNode);
  const moveNodes = useBrainStore((s) => s.moveNodes);

  const containerRef = useRef<HTMLDivElement>(null);
  const [transform, setTransform] = useState<Transform>({ x: 0, y: 0, scale: 1 });
  const [animated, setAnimated] = useState(false);
  const panState = useRef<{ startX: number; startY: number; ox: number; oy: number } | null>(null);
  const didArrangeFor = useRef<string | null>(null);

  const centerOnNode = useCallback(
    (nodeId: string, scale: number) => {
      const el = containerRef.current;
      const node = brain?.nodes.find((n) => n.id === nodeId);
      if (!el || !node) return;
      const rect = el.getBoundingClientRect();
      setAnimated(true);
      setTransform({
        x: rect.width / 2 - node.x * scale,
        y: rect.height / 2 - node.y * scale,
        scale,
      });
      window.setTimeout(() => setAnimated(false), 260);
    },
    [brain],
  );

  // Auto-arrange the focused node's direct family into a plex layout, then
  // recenter the viewport on it.
  useEffect(() => {
    if (!brain || !focusedNodeId) return;
    const node = brain.nodes.find((n) => n.id === focusedNodeId);
    if (!node) return;
    if (autoArrange && didArrangeFor.current !== focusedNodeId) {
      didArrangeFor.current = focusedNodeId;
      const patch = arrangeAroundFocus(brain.nodes, brain.links, focusedNodeId);
      if (Object.keys(patch).length > 0) moveNodes(patch);
    }
    centerOnNode(focusedNodeId, transform.scale);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [focusedNodeId, brain?.id]);

  // React attaches wheel listeners as passive, so calling preventDefault() on
  // the synthetic event silently fails (and logs a warning). Attach a real
  // non-passive listener so we can actually stop the browser from scrolling
  // the page while the user zooms the canvas.
  useEffect(() => {
    const el = containerRef.current;
    if (!el) return;
    const handler = (e: WheelEvent) => {
      e.preventDefault();
      const rect = el.getBoundingClientRect();
      const cursorX = e.clientX - rect.left;
      const cursorY = e.clientY - rect.top;
      const factor = Math.exp(-e.deltaY * 0.0016);
      setTransform((t) => {
        const nextScale = Math.min(MAX_SCALE, Math.max(MIN_SCALE, t.scale * factor));
        const ratio = nextScale / t.scale;
        return {
          scale: nextScale,
          x: cursorX - (cursorX - t.x) * ratio,
          y: cursorY - (cursorY - t.y) * ratio,
        };
      });
    };
    el.addEventListener("wheel", handler, { passive: false });
    return () => el.removeEventListener("wheel", handler);
  }, []);

  const onPointerDown = (e: ReactPointerEvent<HTMLDivElement>) => {
    if (e.button !== 0 && e.button !== 1) return;
    if ((e.target as HTMLElement).closest("[data-node]")) return;
    if (linkMode) {
      cancelLinking();
      return;
    }
    setSelectedNode(null);
    panState.current = { startX: e.clientX, startY: e.clientY, ox: transform.x, oy: transform.y };
    (e.target as HTMLElement).setPointerCapture(e.pointerId);
  };

  const onPointerMove = (e: ReactPointerEvent<HTMLDivElement>) => {
    if (!panState.current) return;
    const { startX, startY, ox, oy } = panState.current;
    setTransform((t) => ({ ...t, x: ox + (e.clientX - startX), y: oy + (e.clientY - startY) }));
  };

  const endPan = () => {
    panState.current = null;
  };

  const onDoubleClick = (e: ReactPointerEvent<HTMLDivElement>) => {
    if ((e.target as HTMLElement).closest("[data-node]")) return;
    const el = containerRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    const worldX = (e.clientX - rect.left - transform.x) / transform.scale;
    const worldY = (e.clientY - rect.top - transform.y) / transform.scale;
    const addNode = useBrainStore.getState().addNode;
    const id = addNode("New idea", { x: worldX, y: worldY });
    useBrainStore.getState().setSelectedNode(id);
    useBrainStore.getState().setFocusedNode(id);
  };

  const zoomBy = (factor: number) => {
    const el = containerRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    setTransform((t) => {
      const nextScale = Math.min(MAX_SCALE, Math.max(MIN_SCALE, t.scale * factor));
      const ratio = nextScale / t.scale;
      const cx = rect.width / 2;
      const cy = rect.height / 2;
      return { scale: nextScale, x: cx - (cx - t.x) * ratio, y: cy - (cy - t.y) * ratio };
    });
  };

  if (!brain) return null;

  return (
    <div
      ref={containerRef}
      className="canvas"
      onPointerDown={onPointerDown}
      onPointerMove={onPointerMove}
      onPointerUp={endPan}
      onPointerLeave={endPan}
      onDoubleClick={onDoubleClick}
      data-linking={linkMode ? "true" : "false"}
    >
      <div
        className="canvas-world"
        style={{
          transform: `translate(${transform.x}px, ${transform.y}px) scale(${transform.scale})`,
          transition: animated ? "transform 0.25s ease-out" : "none",
        }}
      >
        <ScaleContext.Provider value={transform.scale}>
          <LinkLayer nodes={brain.nodes} links={brain.links} />
          {brain.nodes.map((node) => (
            <NodeView key={node.id} node={node} />
          ))}
        </ScaleContext.Provider>
      </div>
      <div className="zoom-controls">
        <button onClick={() => zoomBy(1.2)} aria-label="Zoom in" title="Zoom in">
          +
        </button>
        <button onClick={() => zoomBy(1 / 1.2)} aria-label="Zoom out" title="Zoom out">
          −
        </button>
        <button
          onClick={() => setTransform({ x: 0, y: 0, scale: 1 })}
          aria-label="Reset zoom"
          title="Reset view"
        >
          ⤾
        </button>
      </div>
      {linkMode && (
        <div className="link-hint">
          Click a node to link as <strong>{linkMode.type === "jump" ? "jump" : "child"}</strong> · Esc to
          cancel
        </div>
      )}
    </div>
  );
}
