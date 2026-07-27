export type LinkType = "parent-child" | "jump";

export interface BrainNode {
  id: string;
  label: string;
  notes: string;
  color: string;
  x: number;
  y: number;
  createdAt: number;
}

/**
 * Directed edge. For "parent-child", fromId is the parent and toId is the
 * child (a node may have several parents — the graph is a DAG, not a strict
 * tree, matching TheBrain's model). For "jump" the direction is cosmetic;
 * jumps are rendered and treated as symmetric, non-hierarchical relations.
 */
export interface BrainLink {
  id: string;
  fromId: string;
  toId: string;
  type: LinkType;
}

export interface Brain {
  id: string;
  name: string;
  nodes: BrainNode[];
  links: BrainLink[];
  createdAt: number;
  updatedAt: number;
}

export interface BrainExport {
  version: 1;
  brain: Brain;
}
