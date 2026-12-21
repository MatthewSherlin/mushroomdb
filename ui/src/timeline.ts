import type { CommitRange } from "./api";
import { clampCommit, playStep } from "./history";

const PLAY_MS = 450;
const SEEK_DEBOUNCE_MS = 90;

export type TimelineOptions = {
  /** The slider settled on a commit (debounced while dragging). */
  onSeek: (at: number) => void;
  /** "Live" was pressed. */
  onLive: () => void;
};

/**
 * The history bar: a slider over the store's commits, Play, and Live.
 *
 * DOM only. The explorer owns what a commit shows; this reports where the
 * slider is and steps it while playing.
 */
export class Timeline {
  private readonly root: HTMLElement;
  private readonly slider: HTMLInputElement;
  private readonly playBtn: HTMLButtonElement;
  private readonly labelEl: HTMLElement;
  private readonly options: TimelineOptions;
  private range: CommitRange = { floor: 0, total: 0 };
  private seekTimer: number | undefined;
  private playTimer: number | undefined;

  constructor(host: HTMLElement, options: TimelineOptions) {
    this.options = options;
    this.root = document.createElement("div");
    this.root.className = "timeline";
    this.root.setAttribute("role", "group");
    this.root.setAttribute("aria-label", "History");
    this.root.hidden = true;

    this.playBtn = document.createElement("button");
    this.playBtn.type = "button";
    this.playBtn.className = "timeline-btn";
    this.playBtn.textContent = "Play";
    this.playBtn.addEventListener("click", () => {
      if (this.playTimer === undefined) {
        this.play();
      } else {
        this.pause();
      }
    });

    this.slider = document.createElement("input");
    this.slider.type = "range";
    this.slider.className = "timeline-slider";
    this.slider.setAttribute("aria-label", "Commit");
    this.slider.addEventListener("input", () => {
      this.pause();
      this.scheduleSeek();
    });

    this.labelEl = document.createElement("span");
    this.labelEl.className = "timeline-label";
    this.labelEl.setAttribute("aria-live", "polite");

    const live = document.createElement("button");
    live.type = "button";
    live.className = "timeline-btn timeline-live";
    live.textContent = "Live";
    live.addEventListener("click", () => {
      this.options.onLive();
    });

    this.root.append(this.playBtn, this.slider, this.labelEl, live);
    host.append(this.root);
  }

  get isOpen(): boolean {
    return !this.root.hidden;
  }

  get value(): number {
    return Number(this.slider.value);
  }

  /** Show the bar over `range`, at `at`. */
  open(range: CommitRange, at: number): void {
    this.range = range;
    this.slider.min = String(range.floor);
    this.slider.max = String(Math.max(range.floor, range.total - 1));
    this.slider.step = "1";
    this.slider.value = String(clampCommit(at, range));
    this.root.hidden = false;
  }

  close(): void {
    this.pause();
    this.clearSeek();
    this.root.hidden = true;
  }

  setLabel(text: string): void {
    this.labelEl.textContent = text;
  }

  destroy(): void {
    this.close();
    this.root.remove();
  }

  private play(): void {
    if (this.value >= this.range.total - 1) {
      this.slider.value = String(this.range.floor);
      this.options.onSeek(this.value);
    }
    this.playBtn.textContent = "Pause";
    this.playTimer = window.setInterval(() => {
      const next = clampCommit(this.value + playStep(this.range), this.range);
      this.slider.value = String(next);
      this.options.onSeek(next);
      if (next >= this.range.total - 1) {
        this.pause();
      }
    }, PLAY_MS);
  }

  private pause(): void {
    if (this.playTimer !== undefined) {
      window.clearInterval(this.playTimer);
      this.playTimer = undefined;
    }
    this.playBtn.textContent = "Play";
  }

  private scheduleSeek(): void {
    this.clearSeek();
    this.seekTimer = window.setTimeout(() => {
      this.seekTimer = undefined;
      this.options.onSeek(this.value);
    }, SEEK_DEBOUNCE_MS);
  }

  private clearSeek(): void {
    if (this.seekTimer !== undefined) {
      window.clearTimeout(this.seekTimer);
      this.seekTimer = undefined;
    }
  }
}
