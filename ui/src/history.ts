/**
 * History mode — the graph on the canvas as it was at a past commit.
 *
 * Pure logic, no DOM. Entering history copies the live canvas
 * ({@link copyLive}); each commit the slider lands on is two `as_of` reads
 * over the keys on that copy ({@link FRAME_NODES}, {@link FRAME_EDGES}),
 * turned into a frame by {@link frameFrom} and painted by {@link applyFrame}.
 * Leaving history puts the copy back ({@link restoreLive}).
 *
 * A frame shows only nodes the live canvas holds: history answers "how did
 * what I am looking at come to be", not "what else existed then". An edge's
 * provenance comes from the live copy (same edge, else same edge type): the
 * query result carries no rule names.
 */
import type { CommitRange, QueryResult } from "./api";
import { edgeId, type GraphEdge, type GraphNode, type GraphStore, type Selection } from "./store";

/** The live canvas's nodes that existed at the commit. */
export const FRAME_NODES = "MATCH (n) WHERE key(n) IN $keys RETURN key(n) AS key";

/** Every edge at the commit whose two ends are both on the live canvas. */
export const FRAME_EDGES =
  "MATCH (a)-[r]->(b) WHERE key(a) IN $keys AND key(b) IN $keys " +
  "RETURN key(a) AS src, type(r) AS etype, key(b) AS dst";

export type LiveCopy = {
  nodes: GraphNode[];
  edges: GraphEdge[];
  selection: Selection;
};

export type Frame = {
  nodes: GraphNode[];
  edges: GraphEdge[];
};

export function copyLive(store: GraphStore): LiveCopy {
  return {
    nodes: [...store.nodes.values()].map((n) => ({ ...n })),
    edges: [...store.edges.values()].map((e) => ({ ...e })),
    selection: store.selection,
  };
}

export function restoreLive(store: GraphStore, copy: LiveCopy): void {
  store.nodes.clear();
  for (const node of copy.nodes) {
    store.nodes.set(node.key, { ...node });
  }
  store.edges.clear();
  for (const edge of copy.edges) {
    store.edges.set(edgeId(edge.etype, edge.src, edge.dst), { ...edge });
  }
  store.selection = copy.selection;
}

/** The keys a frame asks about: every node on the live canvas. */
export function frameKeys(copy: LiveCopy): string[] {
  return copy.nodes.map((n) => n.key);
}

export function frameFrom(
  copy: LiveCopy,
  nodeRows: QueryResult,
  edgeRows: QueryResult,
): Frame {
  const existed = new Set(column(nodeRows, "key"));
  const nodes = copy.nodes.filter((n) => existed.has(n.key)).map((n) => ({ ...n }));

  const liveById = new Map(copy.edges.map((e) => [edgeId(e.etype, e.src, e.dst), e]));
  const derivedByType = new Map<string, boolean>();
  for (const e of copy.edges) {
    if (e.derived !== undefined && !derivedByType.has(e.etype)) {
      derivedByType.set(e.etype, e.derived);
    }
  }

  const src = edgeRows.columns.indexOf("src");
  const etype = edgeRows.columns.indexOf("etype");
  const dst = edgeRows.columns.indexOf("dst");
  const edges: GraphEdge[] = [];
  const seen = new Set<string>();
  for (const row of edgeRows.rows) {
    const s = row[src];
    const t = row[etype];
    const d = row[dst];
    if (typeof s !== "string" || typeof t !== "string" || typeof d !== "string") {
      continue;
    }
    if (!existed.has(s) || !existed.has(d)) {
      continue;
    }
    const id = edgeId(t, s, d);
    if (seen.has(id)) {
      continue;
    }
    seen.add(id);
    const edge: GraphEdge = { etype: t, src: s, dst: d };
    const derived = liveById.get(id)?.derived ?? derivedByType.get(t);
    if (derived !== undefined) {
      edge.derived = derived;
    }
    edges.push(edge);
  }
  return { nodes, edges };
}

/**
 * Replace the store's contents with `frame`. Returns the ids of edges the
 * frame has and the store did not, so the view can glow them.
 */
export function applyFrame(store: GraphStore, frame: Frame): string[] {
  const before = new Set(store.edges.keys());
  store.nodes.clear();
  for (const node of frame.nodes) {
    store.nodes.set(node.key, node);
  }
  store.edges.clear();
  const born: string[] = [];
  for (const edge of frame.edges) {
    const id = edgeId(edge.etype, edge.src, edge.dst);
    store.edges.set(id, edge);
    if (!before.has(id)) {
      born.push(id);
    }
  }
  const sel = store.selection;
  if (
    (sel?.kind === "node" && !store.nodes.has(sel.id)) ||
    (sel?.kind === "edge" && !store.edges.has(sel.id))
  ) {
    store.selection = null;
  }
  return born;
}

/** The newest commit, or undefined for a store with no commits to show. */
export function newestCommit(range: CommitRange): number | undefined {
  return range.total > range.floor ? range.total - 1 : undefined;
}

export function clampCommit(at: number, range: CommitRange): number {
  const newest = newestCommit(range) ?? range.floor;
  return Math.min(Math.max(Math.round(at), range.floor), newest);
}

/** How far Play moves per tick: about 120 ticks end to end, never 0. */
export function playStep(range: CommitRange): number {
  return Math.max(1, Math.ceil((range.total - range.floor) / 120));
}

/** `commit 12 of 40 · 2026-12-21 14:02:05 UTC`, the time left off when unknown. */
export function formatCommitLabel(
  at: number,
  range: CommitRange,
  timeMs: number | null | undefined,
): string {
  const base = `commit ${at + 1} of ${range.total}`;
  if (timeMs === null || timeMs === undefined) {
    return base;
  }
  const iso = new Date(timeMs).toISOString();
  return `${base} · ${iso.slice(0, 10)} ${iso.slice(11, 19)} UTC`;
}

/**
 * Drop answers that arrive after a newer request: the slider moves faster
 * than two `as_of` reads return, and only the last position may paint.
 */
export class LatestOnly {
  private seq = 0;

  begin(): number {
    this.seq += 1;
    return this.seq;
  }

  isCurrent(token: number): boolean {
    return token === this.seq;
  }
}

function column(result: QueryResult, name: string): string[] {
  const idx = result.columns.indexOf(name);
  if (idx < 0) {
    return [];
  }
  const out: string[] = [];
  for (const row of result.rows) {
    const cell = row[idx];
    if (typeof cell === "string") {
      out.push(cell);
    }
  }
  return out;
}
