import { describe, expect, it } from "vitest";
import {
  FRAME_EDGES,
  FRAME_NODES,
  LatestOnly,
  applyFrame,
  clampCommit,
  copyLive,
  formatCommitLabel,
  frameFrom,
  frameKeys,
  newestCommit,
  playStep,
  restoreLive,
} from "./history";
import { GraphStore, edgeId } from "./store";

function liveStore(): GraphStore {
  const store = new GraphStore();
  store.nodes.set("ada", { key: "ada", label: "Person" });
  store.nodes.set("bob", { key: "bob", label: "Person" });
  store.nodes.set("proj", { key: "proj", label: "Project" });
  store.edges.set(edgeId("FIT", "ada", "proj"), {
    etype: "FIT",
    src: "ada",
    dst: "proj",
    derived: true,
  });
  store.edges.set(edgeId("KNOWS", "ada", "bob"), {
    etype: "KNOWS",
    src: "ada",
    dst: "bob",
    derived: false,
  });
  return store;
}

const edgesResult = (rows: [string, string, string][]) => ({
  columns: ["src", "etype", "dst"],
  rows,
});

describe("history frames", () => {
  it("asks about every key on the live canvas, by key", () => {
    expect(frameKeys(copyLive(liveStore()))).toEqual(["ada", "bob", "proj"]);
    expect(FRAME_NODES).toContain("key(n) IN $keys");
    expect(FRAME_EDGES).toContain("key(a) IN $keys AND key(b) IN $keys");
  });

  it("keeps only the nodes that existed, and edges between them", () => {
    const copy = copyLive(liveStore());
    const frame = frameFrom(
      copy,
      { columns: ["key"], rows: [["ada"], ["proj"]] },
      edgesResult([
        ["ada", "FIT", "proj"],
        ["ada", "KNOWS", "bob"],
      ]),
    );
    expect(frame.nodes.map((n) => n.key)).toEqual(["ada", "proj"]);
    expect(frame.edges).toEqual([
      { etype: "FIT", src: "ada", dst: "proj", derived: true },
    ]);
  });

  it("takes provenance from the live edge, else from the live edge type", () => {
    const copy = copyLive(liveStore());
    const frame = frameFrom(
      copy,
      { columns: ["key"], rows: [["ada"], ["bob"], ["proj"]] },
      edgesResult([
        ["bob", "FIT", "proj"],
        ["proj", "OWNS", "ada"],
      ]),
    );
    expect(frame.edges).toEqual([
      { etype: "FIT", src: "bob", dst: "proj", derived: true },
      { etype: "OWNS", src: "proj", dst: "ada" },
    ]);
  });

  it("applying a frame reports the edges it adds and drops a vanished selection", () => {
    const store = liveStore();
    store.selection = { kind: "edge", id: edgeId("KNOWS", "ada", "bob") };
    const copy = copyLive(store);
    const born = applyFrame(store, {
      nodes: copy.nodes,
      edges: [
        { etype: "FIT", src: "ada", dst: "proj", derived: true },
        { etype: "FIT", src: "bob", dst: "proj", derived: true },
      ],
    });
    expect(born).toEqual([edgeId("FIT", "bob", "proj")]);
    expect([...store.edges.keys()]).toEqual([
      edgeId("FIT", "ada", "proj"),
      edgeId("FIT", "bob", "proj"),
    ]);
    expect(store.selection).toBeNull();
  });

  it("restoring the live copy undoes every frame", () => {
    const store = liveStore();
    store.selection = { kind: "node", id: "bob" };
    const copy = copyLive(store);
    applyFrame(store, { nodes: [], edges: [] });
    expect(store.nodes.size).toBe(0);
    restoreLive(store, copy);
    expect([...store.nodes.keys()]).toEqual(["ada", "bob", "proj"]);
    expect(store.edges.size).toBe(2);
    expect(store.selection).toEqual({ kind: "node", id: "bob" });
  });
});

describe("history range", () => {
  it("names the newest commit, and none for an empty store", () => {
    expect(newestCommit({ floor: 0, total: 40 })).toBe(39);
    expect(newestCommit({ floor: 12, total: 12 })).toBeUndefined();
  });

  it("clamps into floor..total-1", () => {
    const range = { floor: 12, total: 40 };
    expect(clampCommit(3, range)).toBe(12);
    expect(clampCommit(99, range)).toBe(39);
    expect(clampCommit(20.6, range)).toBe(21);
  });

  it("plays about 120 ticks end to end, one commit at a time on small stores", () => {
    expect(playStep({ floor: 0, total: 40 })).toBe(1);
    expect(playStep({ floor: 0, total: 1200 })).toBe(10);
  });

  it("labels a commit one-based, with its UTC time when one was recorded", () => {
    const range = { floor: 0, total: 40 };
    expect(formatCommitLabel(11, range, null)).toBe("commit 12 of 40");
    expect(formatCommitLabel(11, range, Date.UTC(2026, 11, 21, 14, 2, 5))).toBe(
      "commit 12 of 40 · 2026-12-21 14:02:05 UTC",
    );
  });

  it("only the newest request is current", () => {
    const latest = new LatestOnly();
    const first = latest.begin();
    const second = latest.begin();
    expect(latest.isCurrent(first)).toBe(false);
    expect(latest.isCurrent(second)).toBe(true);
  });
});
