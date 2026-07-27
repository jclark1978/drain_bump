import { create } from "zustand";
import { persist } from "zustand/middleware";
import type { Brain, BrainExport, BrainLink, BrainNode, LinkType } from "../types";
import { makeId } from "../utils/id";

const HISTORY_LIMIT = 50;

function now() {
  return Date.now();
}

function makeBrain(name: string): Brain {
  const t = now();
  const rootId = makeId();
  return {
    id: makeId(),
    name,
    createdAt: t,
    updatedAt: t,
    nodes: [
      {
        id: rootId,
        label: name,
        notes: "",
        color: "#f472b6",
        x: 0,
        y: 0,
        createdAt: t,
      },
    ],
    links: [],
  };
}

interface BrainState {
  brains: Record<string, Brain>;
  brainOrder: string[];
  activeBrainId: string | null;
  focusedNodeId: string | null;
  selectedNodeId: string | null;
  linkMode: { sourceId: string; type: LinkType } | null;
  autoArrange: boolean;

  past: Record<string, Brain>[];
  future: Record<string, Brain>[];

  activeBrain: () => Brain | null;

  createBrain: (name: string) => string;
  renameBrain: (id: string, name: string) => void;
  deleteBrain: (id: string) => void;
  setActiveBrain: (id: string) => void;

  addNode: (
    label: string,
    opts?: { x?: number; y?: number; parentId?: string; color?: string },
  ) => string;
  updateNode: (id: string, patch: Partial<Pick<BrainNode, "label" | "notes" | "color">>) => void;
  moveNode: (id: string, x: number, y: number) => void;
  moveNodes: (patch: Record<string, { x: number; y: number }>) => void;
  deleteNode: (id: string) => void;

  addLink: (fromId: string, toId: string, type: LinkType) => void;
  deleteLink: (id: string) => void;

  setFocusedNode: (id: string | null) => void;
  setSelectedNode: (id: string | null) => void;
  startLinking: (sourceId: string, type: LinkType) => void;
  completeLinking: (targetId: string) => void;
  cancelLinking: () => void;
  setAutoArrange: (v: boolean) => void;

  undo: () => void;
  redo: () => void;

  exportBrain: (id: string) => BrainExport;
  importBrain: (data: BrainExport) => string;
}

function snapshot(get: () => BrainState) {
  return structuredClone(get().brains);
}

function pushHistory(set: (fn: (s: BrainState) => Partial<BrainState>) => void, get: () => BrainState) {
  const snap = snapshot(get);
  set((s) => ({
    past: [...s.past.slice(-HISTORY_LIMIT + 1), snap],
    future: [],
  }));
}

function touch(brain: Brain): Brain {
  return { ...brain, updatedAt: now() };
}

export const useBrainStore = create<BrainState>()(
  persist(
    (set, get) => ({
      brains: {},
      brainOrder: [],
      activeBrainId: null,
      focusedNodeId: null,
      selectedNodeId: null,
      linkMode: null,
      autoArrange: true,
      past: [],
      future: [],

      activeBrain: () => {
        const { activeBrainId, brains } = get();
        return activeBrainId ? brains[activeBrainId] ?? null : null;
      },

      createBrain: (name) => {
        const brain = makeBrain(name);
        set((s) => ({
          brains: { ...s.brains, [brain.id]: brain },
          brainOrder: [...s.brainOrder, brain.id],
          activeBrainId: brain.id,
          focusedNodeId: brain.nodes[0].id,
          selectedNodeId: brain.nodes[0].id,
        }));
        return brain.id;
      },

      renameBrain: (id, name) => {
        set((s) => {
          const brain = s.brains[id];
          if (!brain) return s;
          return { brains: { ...s.brains, [id]: touch({ ...brain, name }) } };
        });
      },

      deleteBrain: (id) => {
        set((s) => {
          const { [id]: _removed, ...rest } = s.brains;
          const order = s.brainOrder.filter((b) => b !== id);
          const activeBrainId = s.activeBrainId === id ? order[0] ?? null : s.activeBrainId;
          const firstNode = activeBrainId ? rest[activeBrainId]?.nodes[0]?.id ?? null : null;
          return {
            brains: rest,
            brainOrder: order,
            activeBrainId,
            focusedNodeId: activeBrainId === s.activeBrainId ? s.focusedNodeId : firstNode,
            selectedNodeId: activeBrainId === s.activeBrainId ? s.selectedNodeId : firstNode,
          };
        });
      },

      setActiveBrain: (id) => {
        const brain = get().brains[id];
        if (!brain) return;
        set({
          activeBrainId: id,
          focusedNodeId: brain.nodes[0]?.id ?? null,
          selectedNodeId: brain.nodes[0]?.id ?? null,
        });
      },

      addNode: (label, opts = {}) => {
        const brainId = get().activeBrainId;
        if (!brainId) return "";
        pushHistory(set, get);
        const id = makeId();
        set((s) => {
          const brain = s.brains[brainId];
          const node: BrainNode = {
            id,
            label,
            notes: "",
            color: opts.color ?? "#38bdf8",
            x: opts.x ?? 0,
            y: opts.y ?? 0,
            createdAt: now(),
          };
          const links = [...brain.links];
          if (opts.parentId) {
            links.push({ id: makeId(), fromId: opts.parentId, toId: id, type: "parent-child" });
          }
          return {
            brains: {
              ...s.brains,
              [brainId]: touch({ ...brain, nodes: [...brain.nodes, node], links }),
            },
          };
        });
        return id;
      },

      updateNode: (id, patch) => {
        const brainId = get().activeBrainId;
        if (!brainId) return;
        set((s) => {
          const brain = s.brains[brainId];
          const nodes = brain.nodes.map((n) => (n.id === id ? { ...n, ...patch } : n));
          return { brains: { ...s.brains, [brainId]: touch({ ...brain, nodes }) } };
        });
      },

      moveNode: (id, x, y) => {
        const brainId = get().activeBrainId;
        if (!brainId) return;
        set((s) => {
          const brain = s.brains[brainId];
          const nodes = brain.nodes.map((n) => (n.id === id ? { ...n, x, y } : n));
          return { brains: { ...s.brains, [brainId]: { ...brain, nodes } } };
        });
      },

      moveNodes: (patch) => {
        const brainId = get().activeBrainId;
        if (!brainId) return;
        set((s) => {
          const brain = s.brains[brainId];
          const nodes = brain.nodes.map((n) => (patch[n.id] ? { ...n, ...patch[n.id] } : n));
          return { brains: { ...s.brains, [brainId]: touch({ ...brain, nodes }) } };
        });
      },

      deleteNode: (id) => {
        const brainId = get().activeBrainId;
        if (!brainId) return;
        pushHistory(set, get);
        set((s) => {
          const brain = s.brains[brainId];
          if (brain.nodes.length <= 1) return s;
          const nodes = brain.nodes.filter((n) => n.id !== id);
          const links = brain.links.filter((l) => l.fromId !== id && l.toId !== id);
          const stillExists = (nid: string | null) => !!nid && nodes.some((n) => n.id === nid);
          return {
            brains: { ...s.brains, [brainId]: touch({ ...brain, nodes, links }) },
            focusedNodeId: stillExists(s.focusedNodeId) ? s.focusedNodeId : nodes[0]?.id ?? null,
            selectedNodeId: stillExists(s.selectedNodeId) ? s.selectedNodeId : nodes[0]?.id ?? null,
          };
        });
      },

      addLink: (fromId, toId, type) => {
        const brainId = get().activeBrainId;
        if (!brainId || fromId === toId) return;
        pushHistory(set, get);
        set((s) => {
          const brain = s.brains[brainId];
          const exists = brain.links.some(
            (l) =>
              l.type === type &&
              ((l.fromId === fromId && l.toId === toId) ||
                (type === "jump" && l.fromId === toId && l.toId === fromId)),
          );
          if (exists) return s;
          const link: BrainLink = { id: makeId(), fromId, toId, type };
          return { brains: { ...s.brains, [brainId]: touch({ ...brain, links: [...brain.links, link] }) } };
        });
      },

      deleteLink: (id) => {
        const brainId = get().activeBrainId;
        if (!brainId) return;
        pushHistory(set, get);
        set((s) => {
          const brain = s.brains[brainId];
          const links = brain.links.filter((l) => l.id !== id);
          return { brains: { ...s.brains, [brainId]: touch({ ...brain, links }) } };
        });
      },

      setFocusedNode: (id) => set({ focusedNodeId: id }),
      setSelectedNode: (id) => set({ selectedNodeId: id }),

      startLinking: (sourceId, type) => set({ linkMode: { sourceId, type } }),
      completeLinking: (targetId) => {
        const mode = get().linkMode;
        if (!mode) return;
        if (mode.sourceId !== targetId) {
          get().addLink(mode.sourceId, targetId, mode.type);
        }
        set({ linkMode: null });
      },
      cancelLinking: () => set({ linkMode: null }),
      setAutoArrange: (v) => set({ autoArrange: v }),

      undo: () => {
        set((s) => {
          if (s.past.length === 0) return s;
          const previous = s.past[s.past.length - 1];
          return {
            brains: previous,
            past: s.past.slice(0, -1),
            future: [...s.future, structuredClone(s.brains)],
          };
        });
      },

      redo: () => {
        set((s) => {
          if (s.future.length === 0) return s;
          const next = s.future[s.future.length - 1];
          return {
            brains: next,
            future: s.future.slice(0, -1),
            past: [...s.past, structuredClone(s.brains)],
          };
        });
      },

      exportBrain: (id) => ({ version: 1, brain: structuredClone(get().brains[id]) }),

      importBrain: (data) => {
        const brain = { ...data.brain, id: makeId() };
        set((s) => ({
          brains: { ...s.brains, [brain.id]: brain },
          brainOrder: [...s.brainOrder, brain.id],
          activeBrainId: brain.id,
          focusedNodeId: brain.nodes[0]?.id ?? null,
          selectedNodeId: brain.nodes[0]?.id ?? null,
        }));
        return brain.id;
      },
    }),
    {
      name: "mindbrain-storage",
      version: 1,
      partialize: (s) => ({
        brains: s.brains,
        brainOrder: s.brainOrder,
        activeBrainId: s.activeBrainId,
        focusedNodeId: s.focusedNodeId,
        selectedNodeId: s.selectedNodeId,
        autoArrange: s.autoArrange,
      }),
    },
  ),
);

export function ensureInitialBrain() {
  const s = useBrainStore.getState();
  if (s.brainOrder.length === 0) {
    s.createBrain("My First Brain");
  }
}
