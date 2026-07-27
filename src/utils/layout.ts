import type { BrainLink, BrainNode } from "../types";

export interface Relations {
  parentIds: string[];
  childIds: string[];
  jumpIds: string[];
}

export function getRelations(links: BrainLink[], nodeId: string): Relations {
  const parentIds: string[] = [];
  const childIds: string[] = [];
  const jumpIds: string[] = [];
  for (const link of links) {
    if (link.type === "parent-child") {
      if (link.toId === nodeId) parentIds.push(link.fromId);
      if (link.fromId === nodeId) childIds.push(link.toId);
    } else if (link.type === "jump") {
      if (link.fromId === nodeId) jumpIds.push(link.toId);
      if (link.toId === nodeId) jumpIds.push(link.fromId);
    }
  }
  return { parentIds, childIds, jumpIds };
}

/** Evenly spread `count` items horizontally around `centerX`. */
function spread(centerX: number, count: number, gap: number): number[] {
  const offset = (count - 1) / 2;
  return Array.from({ length: count }, (_, i) => centerX + (i - offset) * gap);
}

const V_GAP = 190;
const H_GAP = 210;
const JUMP_GAP = 260;

/**
 * TheBrain-style "plex" arrangement: parents float above the focused node,
 * children below, and non-hierarchical jumps sit to either side. Returns a
 * position patch for the focused node's direct family only — anything not
 * directly connected keeps its existing (or dragged) position.
 */
export function arrangeAroundFocus(
  nodes: BrainNode[],
  links: BrainLink[],
  focusId: string,
): Record<string, { x: number; y: number }> {
  const focus = nodes.find((n) => n.id === focusId);
  if (!focus) return {};
  const { parentIds, childIds, jumpIds } = getRelations(links, focusId);

  const patch: Record<string, { x: number; y: number }> = {};

  spread(focus.x, parentIds.length, H_GAP).forEach((x, i) => {
    patch[parentIds[i]] = { x, y: focus.y - V_GAP };
  });

  spread(focus.x, childIds.length, H_GAP).forEach((x, i) => {
    patch[childIds[i]] = { x, y: focus.y + V_GAP };
  });

  jumpIds.forEach((id, i) => {
    const side = i % 2 === 0 ? 1 : -1;
    const rank = Math.floor(i / 2) + 1;
    patch[id] = { x: focus.x + side * JUMP_GAP * rank, y: focus.y };
  });

  return patch;
}
