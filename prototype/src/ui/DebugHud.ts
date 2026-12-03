export interface HudView {
  fps: number;
  frameMs: number;
  state: string;
  gesture: string;
  pointer: { x: number; y: number } | null;
  taps: number;
  loops: number;
  rounds: number;
  pool: string;
  flags: Record<string, boolean>;
}

const ROWS = [
  "FPS",
  "FRAME",
  "STATE",
  "INPUT",
  "POINTER",
  "TAPS",
  "LOOPS",
  "ROUNDS",
  "POOL",
  "FLAGS",
] as const;

type Row = (typeof ROWS)[number];

/**
 * Debug overlay: live FPS, active FSM state and touch coordinates. DOM writes are
 * throttled to 10Hz so the overlay itself cannot cost frames.
 */
export class DebugHud {
  readonly element: HTMLDivElement;
  readonly #values = new Map<Row, HTMLElement>();
  #lastPaint = 0;
  #painted = false;

  constructor() {
    this.element = document.createElement("div");
    this.element.className = "mg-hud";
    this.element.hidden = true;

    const title = document.createElement("div");
    title.className = "mg-hud__title";
    title.textContent = "DEBUG";

    const list = document.createElement("dl");
    list.className = "mg-hud__list";
    for (const row of ROWS) {
      const term = document.createElement("dt");
      term.textContent = row;
      const value = document.createElement("dd");
      value.textContent = "—";
      list.append(term, value);
      this.#values.set(row, value);
    }

    this.element.append(title, list);
  }

  setVisible(visible: boolean): void {
    this.element.hidden = !visible;
    if (visible) this.#painted = false;
  }

  update(view: HudView, now: number): void {
    if (this.element.hidden) return;
    if (this.#painted && now - this.#lastPaint < 100) return;
    this.#painted = true;
    this.#lastPaint = now;

    this.#set("FPS", view.fps.toFixed(0));
    this.#set("FRAME", `${view.frameMs.toFixed(1)}ms`);
    this.#set("STATE", view.state);
    this.#set("INPUT", view.gesture);
    this.#set("POINTER", view.pointer ? `${Math.round(view.pointer.x)}, ${Math.round(view.pointer.y)}` : "—");
    this.#set("TAPS", String(view.taps));
    this.#set("LOOPS", String(view.loops));
    this.#set("ROUNDS", String(view.rounds));
    this.#set("POOL", view.pool);

    const enabled = Object.entries(view.flags)
      .filter(([, value]) => value)
      .map(([name]) => name);
    this.#set("FLAGS", enabled.length > 0 ? enabled.join(", ") : "none");
  }

  destroy(): void {
    this.element.remove();
  }

  #set(row: Row, value: string): void {
    const cell = this.#values.get(row);
    if (cell && cell.textContent !== value) cell.textContent = value;
  }
}
