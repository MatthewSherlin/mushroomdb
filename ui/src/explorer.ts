import type { Graph } from "@cosmos.gl/graph";
import { ApiClient, ApiError, type CommitRange } from "./api";
import { QueryConsole } from "./console";
import { expandNode, loadDemoNeighborhood } from "./expand";
import { GlowQueue, bornEdgeIds } from "./glow";
import {
  FRAME_EDGES,
  FRAME_NODES,
  LatestOnly,
  applyFrame,
  copyLive,
  formatCommitLabel,
  frameFrom,
  frameKeys,
  newestCommit,
  restoreLive,
  type LiveCopy,
} from "./history";
import { Inspector } from "./inspector";
import {
  FLASH_MS,
  ResyncGate,
  applyLiveEvent,
  formatLaggedLine,
  formatTickerLine,
  nextDot,
  resyncNeighborhoods,
  triggersResync,
  watchUrl,
  type WatchDot as LiveDot,
} from "./live";
import { ActivityTicker } from "./ticker";
import { Timeline } from "./timeline";
import {
  FORCE_LAYOUT,
  flattenColors,
  flattenLinks,
  formatHoverCard,
  nextPositions,
  paintExplorer,
  pointSizes,
  sameKeys,
  simulationOn,
  visibleEdgeIds,
  edgeLegend,
} from "./paint";
import { COLOR, GraphStore } from "./store";
import { WatchClient, type MutationEvent } from "./watch";

const CLICK_EXPAND_MS = 280;
const POINT_SIZE = 6;
const LINK_WIDTH = 1.15;
const GLOW_WIDTH = 2.4;
const ZOOM_STEP = 1.25;

export type WatchDot = LiveDot;

export type ExplorerOptions = {
  api: ApiClient;
  store: GraphStore;
  onEdgeSelect?: (id: string) => void;
};

/**
 * Thin cosmos.gl + chrome view over {@link GraphStore}.
 *
 * Roots and query-added stubs get label/props from `GET /node/{key}`
 * inside {@link expandNode}. Blank-label nodes still render muted paper
 * with no chip if that fill misses (legacy server or unknown key).
 */
export class Explorer {
  private readonly host: HTMLElement;
  private readonly api: ApiClient;
  private readonly store: GraphStore;
  private readonly onEdgeSelect: ((id: string) => void) | undefined;
  private readonly glow = new GlowQueue();
  private readonly queryConsole: QueryConsole;
  private readonly inspector: Inspector;
  private readonly ticker: ActivityTicker;
  private readonly watch: WatchClient;
  private readonly timeline: Timeline;

  private readonly rail: HTMLElement;
  private readonly exploreBtn: HTMLButtonElement;
  private readonly consoleBtn: HTMLButtonElement;
  private readonly rulesBtn: HTMLButtonElement;
  private readonly historyBtn: HTMLButtonElement;
  private readonly wordmark: HTMLElement;
  private readonly statusDot: HTMLElement;
  private readonly stage: HTMLElement;
  private readonly canvasHost: HTMLDivElement;
  private readonly emptyEl: HTMLElement;
  private readonly hoverEl: HTMLElement;
  private readonly labelsEl: HTMLElement;
  private readonly errorEl: HTMLElement;
  private readonly toolsEl: HTMLElement;
  private readonly legendEl: HTMLElement;
  private readonly legendToggle: HTMLButtonElement;
  private readonly legendList: HTMLElement;

  private graph: Graph | undefined;
  private graphLoading = false;
  private lastKeys: string[] = [];
  private lastPushedKeys: string[] = [];
  private lastPos = new Map<string, [number, number]>();
  private lastFitCount = -1;
  private legendOpen = true;
  private settleFitTimer: number | undefined;
  private hoverKey: string | undefined;
  private clickTimer: number | undefined;
  private glowTimer: number | undefined;
  private flashTimer: number | undefined;
  private tail: Promise<void> = Promise.resolve();
  private dot: WatchDot = "idle";
  private readonly resyncGate = new ResyncGate();
  private readonly motionQuery: MediaQueryList;
  /** The live canvas while history mode shows a past commit; undefined when live. */
  private historyCopy: LiveCopy | undefined;
  private historyRange: CommitRange = { floor: 0, total: 0 };
  /** A watch event arrived while in history: resync the live canvas on the way out. */
  private historyStale = false;
  private readonly frames = new LatestOnly();

  constructor(host: HTMLElement, options: ExplorerOptions) {
    this.host = host;
    this.api = options.api;
    this.store = options.store;
    this.onEdgeSelect = options.onEdgeSelect;
    this.motionQuery = window.matchMedia("(prefers-reduced-motion: reduce)");

    host.innerHTML = "";
    host.classList.add("shell");

    this.wordmark = el("div", "wordmark");
    const name = el("span", "wordmark-name");
    name.textContent = "mushroomdb";
    this.statusDot = el("span", "status-dot");
    this.statusDot.dataset.watch = "idle";
    this.statusDot.setAttribute("aria-label", "watch status");
    this.wordmark.append(name, this.statusDot);

    this.rail = el("nav", "rail");
    this.rail.setAttribute("aria-label", "views");
    this.exploreBtn = railButton("explore", "Explore", ICON_EXPLORE, true);
    this.consoleBtn = railButton("console", "Console", ICON_CONSOLE, false);
    this.rulesBtn = railButton("rules", "Rules", ICON_RULES, false);
    this.historyBtn = railButton("history", "History", ICON_HISTORY, false);
    this.consoleBtn.setAttribute("aria-expanded", "false");
    this.rulesBtn.setAttribute("aria-expanded", "false");
    this.historyBtn.setAttribute("aria-pressed", "false");
    this.rail.append(this.exploreBtn, this.consoleBtn, this.rulesBtn, this.historyBtn);
    this.exploreBtn.addEventListener("click", () => {
      this.exitHistory();
      this.queryConsole.close();
      this.inspector.closeRules();
    });
    this.consoleBtn.addEventListener("click", () => {
      this.exitHistory();
      this.queryConsole.toggle();
    });
    this.historyBtn.addEventListener("click", () => {
      if (this.historyCopy === undefined) {
        this.run(() => this.enterHistory());
      } else {
        this.exitHistory();
      }
    });
    this.rulesBtn.addEventListener("click", () => {
      this.inspector.toggleRules();
    });

    this.stage = el("div", "stage");
    this.canvasHost = el("div", "canvas-host") as HTMLDivElement;
    this.labelsEl = el("div", "label-layer");
    this.labelsEl.setAttribute("aria-hidden", "true");

    this.emptyEl = el("div", "empty");
    const emptyCopy = el("p");
    emptyCopy.textContent = "Open a node to start";
    const demoBtn = el("button", "empty-action") as HTMLButtonElement;
    demoBtn.type = "button";
    demoBtn.textContent = "Load demo neighborhood";
    demoBtn.addEventListener("click", () => {
      this.run(() => this.loadDemo());
    });
    this.emptyEl.append(emptyCopy, demoBtn);

    this.hoverEl = el("div", "hover-card");
    this.hoverEl.hidden = true;

    this.errorEl = el("div", "error-strip");
    this.errorEl.hidden = true;

    this.toolsEl = el("div", "canvas-tools");
    this.toolsEl.setAttribute("role", "toolbar");
    this.toolsEl.setAttribute("aria-label", "Canvas");
    this.toolsEl.hidden = true;
    this.toolsEl.append(
      toolButton("Zoom in", ICON_ZOOM_IN, () => {
        this.zoomBy(ZOOM_STEP);
      }),
      toolButton("Zoom out", ICON_ZOOM_OUT, () => {
        this.zoomBy(1 / ZOOM_STEP);
      }),
      toolButton("Fit", ICON_FIT, () => {
        this.scheduleFit();
      }),
    );

    this.legendEl = el("aside", "legend");
    this.legendEl.setAttribute("aria-label", "Edge types");
    this.legendEl.hidden = true;
    this.legendToggle = el("button", "legend-toggle") as HTMLButtonElement;
    this.legendToggle.type = "button";
    this.legendToggle.textContent = "Edges";
    this.legendToggle.setAttribute("aria-expanded", "true");
    this.legendToggle.addEventListener("click", () => {
      this.legendOpen = !this.legendOpen;
      this.legendToggle.setAttribute(
        "aria-expanded",
        this.legendOpen ? "true" : "false",
      );
      this.legendList.hidden = !this.legendOpen;
    });
    this.legendList = el("ul", "legend-list");
    this.legendEl.append(this.legendToggle, this.legendList);

    this.stage.append(
      this.canvasHost,
      this.labelsEl,
      this.emptyEl,
      this.hoverEl,
      this.errorEl,
      this.toolsEl,
      this.legendEl,
    );
    host.append(this.rail, this.wordmark, this.stage);

    const onMotion = (): void => {
      this.syncSimulation();
    };
    if (typeof this.motionQuery.addEventListener === "function") {
      this.motionQuery.addEventListener("change", onMotion);
    } else {
      this.motionQuery.addListener(onMotion);
    }

    this.queryConsole = new QueryConsole(host, {
      api: this.api,
      store: this.store,
      onCanvasChange: () => {
        this.paint();
        this.scheduleFit();
      },
      onOpenChange: (open) => {
        this.syncRail(open ? "console" : this.inspector.isRulesOpen ? "rules" : "explore");
      },
    });
    this.ticker = new ActivityTicker(host);
    this.timeline = new Timeline(this.stage, {
      onSeek: (at) => {
        this.run(() => this.showCommit(at));
      },
      onLive: () => {
        this.exitHistory();
      },
    });
    this.watch = new WatchClient({
      url: watchUrl(window.location),
      onConnected: () => {
        this.advanceDot("connected");
      },
      onReconnecting: () => {
        this.advanceDot("reconnecting");
      },
      onEvent: (event) => {
        this.applyWatchEvent(event);
      },
      onLagged: (n) => {
        this.ticker.push(formatLaggedLine(n));
        this.requestResync();
      },
    });
    this.inspector = new Inspector(host, {
      api: this.api,
      store: this.store,
      onNeedPaint: () => {
        this.paint();
      },
      onOpenChange: (which, open) => {
        if (which === "rules") {
          this.syncRail(
            open ? "rules" : this.queryConsole.isOpen ? "console" : "explore",
          );
        }
      },
    });

    this.canvasHost.addEventListener(
      "dblclick",
      (event) => {
        event.preventDefault();
        event.stopPropagation();
      },
      true,
    );

    this.paint();
    if (import.meta.env.DEV) {
      const glowScheduled: string[] = [];
      const inner = this.glow.schedule.bind(this.glow);
      this.glow.schedule = (ids, now, durationMs) => {
        glowScheduled.push(...ids);
        inner(ids, now, durationMs);
      };
      window.__testHooks = { glowScheduled };
    }
  }

  setWatchStatus(state: WatchDot): void {
    this.dot = state;
    this.statusDot.dataset.watch = state;
  }

  applyWatchEvent(event: MutationEvent): void {
    if (this.historyCopy !== undefined) {
      // The canvas shows a past commit; the live copy is put back and
      // resynced when history closes.
      this.historyStale = true;
      this.ticker.push(formatTickerLine(event));
      this.advanceDot("event");
      return;
    }
    const before = [...this.store.edges.keys()];
    applyLiveEvent(this.store, event);
    this.inspector.closeIfEdgeMissing();
    this.ticker.push(formatTickerLine(event));
    this.advanceDot("event");
    if (!this.prefersReducedMotion()) {
      const born = bornEdgeIds(before, this.store.edges.keys());
      if (born.length > 0) {
        this.glow.schedule(born, performance.now());
        this.armGlow();
      }
    }
    if (triggersResync(event)) {
      this.requestResync();
    }
    this.paint();
  }

  destroy(): void {
    this.clearClick();
    if (this.glowTimer !== undefined) {
      window.clearTimeout(this.glowTimer);
      this.glowTimer = undefined;
    }
    if (this.flashTimer !== undefined) {
      window.clearTimeout(this.flashTimer);
      this.flashTimer = undefined;
    }
    if (this.settleFitTimer !== undefined) {
      window.clearTimeout(this.settleFitTimer);
      this.settleFitTimer = undefined;
    }
    this.watch.close();
    this.ticker.destroy();
    this.timeline.destroy();
    this.graph?.destroy();
    this.graph = undefined;
    this.graphLoading = false;
    this.queryConsole.destroy();
    this.inspector.destroy();
    this.host.replaceChildren();
  }

  private syncRail(view: "explore" | "console" | "rules"): void {
    const consoleOpen = this.queryConsole.isOpen;
    const rulesOpen = this.inspector.isRulesOpen;
    this.consoleBtn.setAttribute("aria-expanded", consoleOpen ? "true" : "false");
    this.rulesBtn.setAttribute("aria-expanded", rulesOpen ? "true" : "false");
    setCurrent(this.exploreBtn, view === "explore");
    setCurrent(this.consoleBtn, view === "console");
    setCurrent(this.rulesBtn, view === "rules");
  }

  private async enterHistory(): Promise<void> {
    this.clearError();
    if (this.store.nodes.size === 0) {
      throw new Error("Open a node first: history replays the nodes on the canvas");
    }
    const range = await this.api.commitRange();
    const newest = newestCommit(range);
    if (newest === undefined) {
      throw new Error("This store has no commits to replay");
    }
    this.queryConsole.close();
    this.clearClick();
    this.historyRange = range;
    this.historyCopy = copyLive(this.store);
    this.historyStale = false;
    this.historyBtn.setAttribute("aria-pressed", "true");
    this.host.classList.add("is-history");
    this.timeline.open(range, newest);
    this.timeline.setLabel(formatCommitLabel(newest, range, null));
    await this.showCommit(newest);
  }

  private async showCommit(at: number): Promise<void> {
    const copy = this.historyCopy;
    if (copy === undefined) {
      return;
    }
    const token = this.frames.begin();
    const params = { keys: frameKeys(copy) };
    const [nodes, edges, info] = await Promise.all([
      this.api.queryAt(FRAME_NODES, at, params),
      this.api.queryAt(FRAME_EDGES, at, params),
      this.api.commitAt(at),
    ]);
    if (!this.frames.isCurrent(token) || this.historyCopy !== copy) {
      return;
    }
    this.clearError();
    const born = applyFrame(this.store, frameFrom(copy, nodes, edges));
    this.timeline.setLabel(formatCommitLabel(at, this.historyRange, info.time_ms));
    if (born.length > 0 && !this.prefersReducedMotion()) {
      this.glow.schedule(born, performance.now());
      this.armGlow();
    }
    this.paint();
  }

  private exitHistory(): void {
    const copy = this.historyCopy;
    if (copy === undefined) {
      return;
    }
    this.frames.begin();
    this.historyCopy = undefined;
    this.timeline.close();
    restoreLive(this.store, copy);
    this.historyBtn.setAttribute("aria-pressed", "false");
    this.host.classList.remove("is-history");
    this.clearError();
    this.paint();
    if (this.historyStale) {
      this.historyStale = false;
      this.requestResync();
    }
  }

  private advanceDot(action: Parameters<typeof nextDot>[1]): void {
    this.setWatchStatus(nextDot(this.dot, action, this.prefersReducedMotion()));
    if (this.flashTimer !== undefined) {
      window.clearTimeout(this.flashTimer);
      this.flashTimer = undefined;
    }
    if (this.dot === "flash") {
      this.flashTimer = window.setTimeout(() => {
        this.flashTimer = undefined;
        this.advanceDot("flash_end");
      }, FLASH_MS);
    }
  }

  private requestResync(): void {
    this.resyncGate.request(async () => {
      try {
        await this.resync();
      } catch (err: unknown) {
        this.showError(err);
      }
    });
  }

  private async resync(): Promise<void> {
    const born = await resyncNeighborhoods(
      this.store,
      this.api,
      this.prefersReducedMotion(),
    );
    if (born.length > 0) {
      this.glow.schedule(born, performance.now());
      this.armGlow();
    }
    this.paint();
    this.scheduleFit();
  }

  private prefersReducedMotion(): boolean {
    return this.motionQuery.matches;
  }

  private async loadDemo(): Promise<void> {
    this.clearError();
    await loadDemoNeighborhood(this.store, this.api);
    this.paint();
    this.scheduleFit();
  }

  private async expand(key: string, depth: 1 | 2): Promise<void> {
    this.clearError();
    await expandNode(this.store, this.api, key, depth);
    this.paint();
    this.scheduleFit();
  }

  private scheduleFit(durationMs?: number): void {
    const graph = this.graph;
    if (graph === undefined) {
      return;
    }
    const duration =
      durationMs ?? (this.prefersReducedMotion() ? 0 : 280);
    const run = (): void => {
      graph.fitView(duration, 0.22, false);
    };
    void graph.ready.then(() => {
      run();
      window.requestAnimationFrame(() => {
        window.requestAnimationFrame(run);
      });
    });
  }

  private armSettleFit(): void {
    if (this.settleFitTimer !== undefined) {
      window.clearTimeout(this.settleFitTimer);
      this.settleFitTimer = undefined;
    }
    if (this.prefersReducedMotion()) {
      return;
    }
    this.settleFitTimer = window.setTimeout(() => {
      this.settleFitTimer = undefined;
      this.freezeLayout();
    }, 2800);
  }

  private freezeLayout(): void {
    this.graph?.pause();
    this.scheduleFit(0);
  }

  private run(fn: () => Promise<void>): void {
    this.tail = this.tail
      .catch(() => undefined)
      .then(fn)
      .catch((err: unknown) => {
        this.showError(err);
      });
  }

  private paint(): void {
    this.inspector.closeIfEdgeMissing();
    const now = performance.now();
    const snap = paintExplorer(
      this.store,
      this.store.toCosmos(),
      new Set(this.glow.active(now)),
      this.inspector.highlightIds,
    );
    const empty = snap.pointKeys.length === 0;
    // A past commit before anything on the canvas existed is empty, not unstarted.
    this.emptyEl.hidden = !empty || this.historyCopy !== undefined;
    this.toolsEl.hidden = empty;
    this.paintLegend();

    if (empty) {
      this.labelsEl.replaceChildren();
      this.hoverEl.hidden = true;
      this.legendEl.hidden = true;
      return;
    }

    this.captureLivePositions();
    const { positions, map } = nextPositions(snap.pointKeys, this.lastPos);
    this.lastPos = map;
    this.lastKeys = snap.pointKeys;

    const graph = this.ensureGraph();
    if (graph === undefined) {
      return;
    }
    const glowing = new Set(this.glow.active(now));
    const edgeIds = visibleEdgeIds(this.store);
    const highlighted = this.inspector.highlightIds;
    const widths = new Float32Array(
      edgeIds.map((id) =>
        glowing.has(id) || highlighted.has(id) ? GLOW_WIDTH : LINK_WIDTH,
      ),
    );
    const sizes = pointSizes(this.store, snap.pointKeys);
    const simulating = simulationOn(this.prefersReducedMotion());
    const keysChanged = !sameKeys(this.lastPushedKeys, snap.pointKeys);

    if (!simulating || keysChanged) {
      graph.setPointPositions(positions, true);
      this.lastPushedKeys = [...snap.pointKeys];
    }
    graph.setPointColors(flattenColors(snap.pointColors));
    graph.setPointSizes(sizes);
    graph.setLinks(flattenLinks(snap.links));
    graph.setLinkColors(flattenColors(snap.linkColors));
    graph.setLinkWidths(widths);
    graph.setLinkArrows(snap.links.map(() => true));

    const selectedNode =
      this.store.selection?.kind === "node" ? this.store.selection.id : undefined;
    const selectedEdge =
      this.store.selection?.kind === "edge" ? this.store.selection.id : undefined;
    const focusedPoint =
      selectedNode === undefined ? undefined : snap.pointKeys.indexOf(selectedNode);
    const focusedLink =
      selectedEdge === undefined ? undefined : edgeIds.indexOf(selectedEdge);

    graph.setConfigPartial({
      focusedPointIndex:
        focusedPoint !== undefined && focusedPoint >= 0 ? focusedPoint : undefined,
      focusedLinkIndex:
        focusedLink !== undefined && focusedLink >= 0 ? focusedLink : undefined,
    });

    graph.render();
    if (simulating && keysChanged) {
      graph.start(0.4);
      this.armSettleFit();
    }
    if (this.lastKeys.length !== this.lastFitCount) {
      this.lastFitCount = this.lastKeys.length;
      this.scheduleFit();
    }

    const labeled: number[] = [];
    for (let i = 0; i < snap.pointKeys.length; i++) {
      const node = this.store.nodes.get(snap.pointKeys[i]!);
      if (node !== undefined && node.label !== "") {
        labeled.push(i);
      }
    }
    graph.trackPointPositionsByIndices(labeled);
    this.syncLabels();
  }

  private ensureGraph(): Graph | undefined {
    if (this.graph !== undefined) {
      return this.graph;
    }
    if (!this.graphLoading) {
      this.graphLoading = true;
      void import("@cosmos.gl/graph")
        .then(({ Graph }) => {
          this.graph = this.createGraph(Graph);
          this.paint();
        })
        .catch((err: unknown) => {
          this.graphLoading = false;
          this.showError(err);
        });
    }
    return undefined;
  }

  private createGraph(GraphCtor: typeof import("@cosmos.gl/graph").Graph): Graph {
    const rgba = (c: readonly [number, number, number, number]) =>
      [c[0], c[1], c[2], c[3]] as [number, number, number, number];
    return new GraphCtor(this.canvasHost, {
      backgroundColor: rgba(COLOR.ink),
      pointDefaultColor: rgba(COLOR.paper),
      linkDefaultColor: rgba(COLOR.structure),
      hoveredPointRingColor: rgba(COLOR.signal),
      focusedPointRingColor: rgba(COLOR.signal),
      hoveredLinkColor: rgba(COLOR.signal),
      outlinedPointRingColor: rgba(COLOR.signal),
      renderHoveredPointRing: true,
      enableDrag: true,
      enableZoom: true,
      enableSimulation: simulationOn(this.prefersReducedMotion()),
      attribution: "",
      randomSeed: 1,
      fitViewOnInit: false,
      rescalePositions: false,
      transitionDuration: 0,
      simulationDecay: FORCE_LAYOUT.simulationDecay,
      simulationGravity: FORCE_LAYOUT.simulationGravity,
      simulationCenter: FORCE_LAYOUT.simulationCenter,
      simulationRepulsion: FORCE_LAYOUT.simulationRepulsion,
      simulationLinkSpring: FORCE_LAYOUT.simulationLinkSpring,
      simulationLinkDistance: FORCE_LAYOUT.simulationLinkDistance,
      simulationFriction: FORCE_LAYOUT.simulationFriction,
      simulationCollision: FORCE_LAYOUT.simulationCollision,
      simulationLinkDistRandomVariationRange: [
        ...FORCE_LAYOUT.simulationLinkDistRandomVariationRange,
      ],
      scalePointsOnZoom: true,
      pointDefaultSize: POINT_SIZE,
      linkDefaultWidth: LINK_WIDTH,
      hoveredLinkWidthIncrease: 2,
      focusedLinkWidthIncrease: 2,
      linkVisibilityDistanceRange: [8, 800],
      linkArrowsSizeScale: 0.7,
      onPointClick: (index, _pos, event) => {
        this.onPointClick(index, event);
      },
      onLinkClick: (linkIndex) => {
        this.onLinkClick(linkIndex);
      },
      onBackgroundClick: () => {
        this.store.select(null);
        this.inspector.closeWhy();
        this.paint();
      },
      onPointMouseOver: (index) => {
        this.showHover(index);
      },
      onPointMouseOut: () => {
        this.hoverKey = undefined;
        this.hoverEl.hidden = true;
      },
      onSimulationTick: () => {
        this.syncLabels();
        this.syncHover();
      },
      onSimulationEnd: () => {
        this.freezeLayout();
      },
      onZoom: () => {
        this.syncLabels();
        this.syncHover();
      },
    });
  }

  private onPointClick(index: number | undefined, event?: MouseEvent): void {
    if (
      index === undefined ||
      !Number.isInteger(index) ||
      index < 0 ||
      index >= this.lastKeys.length
    ) {
      return;
    }
    const key = this.lastKeys[index];
    if (key === undefined) {
      return;
    }
    this.store.select({ kind: "node", id: key });
    this.inspector.closeWhy();
    this.paint();
    if (this.historyCopy !== undefined) {
      // A past commit is read-only: expanding would mix in the live graph.
      return;
    }
    if (event !== undefined && event.detail >= 2) {
      this.clearClick();
      this.run(() => this.expand(key, 2));
      return;
    }
    this.clearClick();
    this.clickTimer = window.setTimeout(() => {
      this.clickTimer = undefined;
      this.run(() => this.expand(key, 1));
    }, CLICK_EXPAND_MS);
  }

  private onLinkClick(linkIndex: number): void {
    const id = visibleEdgeIds(this.store)[linkIndex];
    if (id === undefined) {
      return;
    }
    this.store.select({ kind: "edge", id });
    this.onEdgeSelect?.(id);
    this.run(() => this.inspector.openWhy(id));
    this.paint();
  }

  private showHover(index: number): void {
    const key = this.lastKeys[index];
    const node = key === undefined ? undefined : this.store.nodes.get(key);
    if (key === undefined || node === undefined) {
      this.hoverEl.hidden = true;
      return;
    }
    this.hoverKey = key;
    this.hoverEl.replaceChildren();
    const lines = formatHoverCard(node);
    for (let i = 0; i < lines.length; i++) {
      const line = el("div", i === 0 ? "hover-key" : i === 1 && node.label !== "" ? "hover-label" : "hover-props");
      line.textContent = lines[i]!;
      this.hoverEl.append(line);
    }
    this.hoverEl.hidden = false;
    this.syncHover();
  }

  private syncHover(): void {
    if (this.hoverKey === undefined || this.hoverEl.hidden || this.graph === undefined) {
      return;
    }
    const index = this.lastKeys.indexOf(this.hoverKey);
    if (index < 0) {
      this.hoverEl.hidden = true;
      return;
    }
    const live = this.graph.getPointPositions();
    const x = live[index * 2];
    const y = live[index * 2 + 1];
    if (x === undefined || y === undefined) {
      return;
    }
    const [sx, sy] = this.graph.spaceToScreenPosition([x, y]);
    const rect = this.canvasHost.getBoundingClientRect();
    const left = rect.left + sx + 14;
    const top = rect.top + sy + 14;
    this.hoverEl.style.left = `${Math.min(left, window.innerWidth - 180)}px`;
    this.hoverEl.style.top = `${Math.min(top, window.innerHeight - 80)}px`;
  }

  private syncLabels(): void {
    if (this.graph === undefined) {
      return;
    }
    const tracked = this.graph.getTrackedPointPositionsMap();
    const next: HTMLElement[] = [];
    for (const [index, pos] of tracked) {
      const key = this.lastKeys[index];
      const node = key === undefined ? undefined : this.store.nodes.get(key);
      if (node === undefined || node.label === "") {
        continue;
      }
      const [sx, sy] = this.graph.spaceToScreenPosition(pos);
      const chip = el("div", "label-chip");
      chip.textContent = node.label;
      chip.style.left = `${sx}px`;
      chip.style.top = `${sy}px`;
      next.push(chip);
    }
    this.labelsEl.replaceChildren(...next);
  }

  private captureLivePositions(): void {
    if (this.graph === undefined || this.lastKeys.length === 0) {
      return;
    }
    const live = this.graph.getPointPositions();
    for (let i = 0; i < this.lastKeys.length; i++) {
      const x = live[i * 2];
      const y = live[i * 2 + 1];
      if (x === undefined || y === undefined || !Number.isFinite(x) || !Number.isFinite(y)) {
        continue;
      }
      this.lastPos.set(this.lastKeys[i]!, [x, y]);
    }
  }

  private armGlow(): void {
    if (this.glowTimer !== undefined) {
      window.clearTimeout(this.glowTimer);
      this.glowTimer = undefined;
    }
    const expiry = this.glow.nextExpiry();
    if (expiry === undefined) {
      return;
    }
    const delay = Math.max(0, expiry - performance.now());
    this.glowTimer = window.setTimeout(() => {
      this.glowTimer = undefined;
      this.glow.prune(performance.now());
      this.paint();
      this.armGlow();
    }, delay);
  }

  private clearClick(): void {
    if (this.clickTimer !== undefined) {
      window.clearTimeout(this.clickTimer);
      this.clickTimer = undefined;
    }
  }

  private zoomBy(factor: number): void {
    const graph = this.graph;
    if (graph === undefined) {
      return;
    }
    const reduced = this.prefersReducedMotion();
    graph.setZoomLevel(
      graph.getZoomLevel() * factor,
      reduced ? 0 : 180,
      false,
    );
  }

  private syncSimulation(): void {
    const graph = this.graph;
    const on = simulationOn(this.prefersReducedMotion());
    if (graph !== undefined) {
      graph.setConfigPartial({
        enableSimulation: on,
        rescalePositions: false,
      });
      if (on) {
        graph.start(0.45);
      } else {
        graph.stop();
      }
    }
    this.lastPushedKeys = [];
    this.lastFitCount = -1;
    this.paint();
  }

  private paintLegend(): void {
    const rows = edgeLegend(this.store);
    this.legendEl.hidden = rows.length === 0;
    if (rows.length === 0) {
      this.legendList.replaceChildren();
      return;
    }
    const items: HTMLElement[] = [];
    for (const row of rows) {
      const item = el("li", "legend-item");
      const swatch = el("span", "legend-swatch");
      swatch.dataset.kind = row.derived ? "derived" : "user";
      const etype = el("span", "legend-etype");
      etype.textContent = row.etype;
      const count = el("span", "legend-count");
      count.textContent = String(row.count);
      item.append(swatch, etype, count);
      items.push(item);
    }
    this.legendList.replaceChildren(...items);
    this.legendList.hidden = !this.legendOpen;
  }

  private showError(err: unknown): void {
    const message =
      err instanceof ApiError
        ? err.message
        : err instanceof Error
          ? err.message
          : String(err);
    this.errorEl.textContent = message;
    this.errorEl.hidden = false;
  }

  private clearError(): void {
    this.errorEl.hidden = true;
    this.errorEl.textContent = "";
  }
}

function setCurrent(btn: HTMLElement, on: boolean): void {
  if (on) {
    btn.setAttribute("aria-current", "page");
  } else {
    btn.removeAttribute("aria-current");
  }
}

function el(tag: string, className?: string): HTMLElement {
  const node = document.createElement(tag);
  if (className !== undefined) {
    node.className = className;
  }
  return node;
}

function railButton(
  view: string,
  label: string,
  svg: string,
  current: boolean,
): HTMLButtonElement {
  const btn = document.createElement("button");
  btn.type = "button";
  btn.className = "rail-btn";
  btn.dataset.view = view;
  btn.setAttribute("aria-label", label);
  if (current) {
    btn.setAttribute("aria-current", "page");
  }
  btn.innerHTML = svg;
  const tag = document.createElement("span");
  tag.className = "rail-label";
  tag.textContent = label;
  tag.setAttribute("aria-hidden", "true");
  btn.append(tag);
  return btn;
}

function toolButton(
  label: string,
  svg: string,
  onClick: () => void,
): HTMLButtonElement {
  const btn = document.createElement("button");
  btn.type = "button";
  btn.className = "rail-btn";
  btn.setAttribute("aria-label", label);
  btn.innerHTML = svg;
  btn.addEventListener("click", onClick);
  return btn;
}

const ICON_EXPLORE = `<svg viewBox="0 0 20 20" aria-hidden="true"><circle cx="6" cy="10" r="2" fill="none" stroke="currentColor" stroke-width="1.4"/><circle cx="14" cy="5.5" r="2" fill="none" stroke="currentColor" stroke-width="1.4"/><circle cx="14" cy="14.5" r="2" fill="none" stroke="currentColor" stroke-width="1.4"/><path d="M8 10h4M12.4 6.8 8 9.2M12.4 13.2 8 10.8" fill="none" stroke="currentColor" stroke-width="1.4"/></svg>`;

const ICON_CONSOLE = `<svg viewBox="0 0 20 20" aria-hidden="true"><path d="M5 6.5 9 10l-4 3.5" fill="none" stroke="currentColor" stroke-width="1.4" stroke-linecap="square"/><path d="M10.5 14.5H15" fill="none" stroke="currentColor" stroke-width="1.4" stroke-linecap="square"/></svg>`;

const ICON_RULES = `<svg viewBox="0 0 20 20" aria-hidden="true"><path d="M5 6h10M5 10h7M5 14h4" fill="none" stroke="currentColor" stroke-width="1.4" stroke-linecap="square"/></svg>`;

const ICON_HISTORY = `<svg viewBox="0 0 20 20" aria-hidden="true"><circle cx="10" cy="10" r="6" fill="none" stroke="currentColor" stroke-width="1.4"/><path d="M10 6.5V10l2.5 1.8" fill="none" stroke="currentColor" stroke-width="1.4" stroke-linecap="square"/></svg>`;

const ICON_ZOOM_IN = `<svg viewBox="0 0 20 20" aria-hidden="true"><path d="M5 10h10M10 5v10" fill="none" stroke="currentColor" stroke-width="1.4" stroke-linecap="square"/></svg>`;

const ICON_ZOOM_OUT = `<svg viewBox="0 0 20 20" aria-hidden="true"><path d="M5 10h10" fill="none" stroke="currentColor" stroke-width="1.4" stroke-linecap="square"/></svg>`;

const ICON_FIT = `<svg viewBox="0 0 20 20" aria-hidden="true"><path d="M4 8V4h4M16 8V4h-4M4 12v4h4M16 12v4h-4" fill="none" stroke="currentColor" stroke-width="1.4" stroke-linecap="square"/></svg>`;
