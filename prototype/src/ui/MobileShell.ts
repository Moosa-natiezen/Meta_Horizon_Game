import { DebugHud, type HudView } from "./DebugHud";
import "./shell.css";

export type Orientation = "portrait" | "landscape";

export interface ShellSize {
  readonly width: number;
  readonly height: number;
  readonly dpr: number;
}

export interface MobileShellOptions {
  readonly mount: HTMLElement;
  readonly orientation?: Orientation;
  readonly debug?: boolean;
  readonly onResize?: (size: ShellSize) => void;
  readonly onExport?: () => void;
}

export const PORTRAIT_SIZE = { width: 390, height: 844 } as const;
export const LANDSCAPE_SIZE = { width: 844, height: 390 } as const;

/**
 * Locked mobile frame at 390x844 (portrait) or 844x390 (landscape). The canvas keeps its
 * logical size and is scaled to fit, so a layout tested here matches a real phone.
 */
export class MobileShell {
  readonly canvas: HTMLCanvasElement;
  readonly #mount: HTMLElement;
  readonly #slot: HTMLDivElement;
  readonly #stage: HTMLDivElement;
  readonly #frame: HTMLDivElement;
  readonly #hud: DebugHud;
  readonly #debugButton: HTMLButtonElement;
  readonly #onResize: ((size: ShellSize) => void) | undefined;
  readonly #windowResize: () => void;
  #orientation: Orientation;
  #size: ShellSize;
  #observer: ResizeObserver | null = null;
  #destroyed = false;

  constructor(options: MobileShellOptions) {
    this.#mount = options.mount;
    this.#onResize = options.onResize;
    this.#orientation = options.orientation ?? "portrait";
    this.#size = { width: PORTRAIT_SIZE.width, height: PORTRAIT_SIZE.height, dpr: 1 };

    const root = document.createElement("div");
    root.className = "mg-shell";

    const slot = document.createElement("div");
    slot.className = "mg-slot";

    const stage = document.createElement("div");
    stage.className = "mg-stage";

    const frame = document.createElement("div");
    frame.className = "mg-frame";

    this.canvas = document.createElement("canvas");
    this.canvas.className = "mg-canvas";
    this.canvas.setAttribute("aria-label", "Prototype game canvas");

    this.#hud = new DebugHud();

    const toolbar = document.createElement("div");
    toolbar.className = "mg-toolbar";

    const rotateButton = this.#button("Rotate", "Switch portrait and landscape");
    rotateButton.addEventListener("click", () => this.toggleOrientation());

    this.#debugButton = this.#button("Debug", "Toggle the debug HUD");
    this.#debugButton.setAttribute("aria-pressed", String(Boolean(options.debug)));
    this.#debugButton.addEventListener("click", () => this.toggleDebug());

    toolbar.append(rotateButton, this.#debugButton);

    if (options.onExport) {
      const exportButton = this.#button("Export JSON", "Download session telemetry");
      exportButton.addEventListener("click", options.onExport);
      toolbar.append(exportButton);
    }

    frame.append(this.canvas, this.#hud.element);
    stage.append(frame);
    slot.append(stage);
    root.append(slot, toolbar);

    this.#mount.replaceChildren(root);
    this.#slot = slot;
    this.#stage = stage;
    this.#frame = frame;

    this.#hud.setVisible(Boolean(options.debug));
    this.#applyLayout(false);

    this.#windowResize = () => this.#fit();
    window.addEventListener("resize", this.#windowResize);
    if (typeof ResizeObserver !== "undefined") {
      this.#observer = new ResizeObserver(() => this.#fit());
      this.#observer.observe(slot);
    }
  }

  get orientation(): Orientation {
    return this.#orientation;
  }

  get size(): ShellSize {
    return this.#size;
  }

  get debugVisible(): boolean {
    return !this.#hud.element.hidden;
  }

  setOrientation(orientation: Orientation): void {
    if (orientation === this.#orientation) return;
    this.#orientation = orientation;
    this.#applyLayout(true);
  }

  toggleOrientation(): void {
    this.setOrientation(this.#orientation === "portrait" ? "landscape" : "portrait");
  }

  setDebugVisible(visible: boolean): void {
    this.#hud.setVisible(visible);
    this.#debugButton.setAttribute("aria-pressed", String(visible));
  }

  toggleDebug(): void {
    this.setDebugVisible(!this.debugVisible);
  }

  updateHud(view: HudView): void {
    if (this.#destroyed) return;
    this.#hud.update(view, performance.now());
  }

  /** Client coordinates to logical canvas coordinates, accounting for shell scaling. */
  mapPoint(clientX: number, clientY: number): { x: number; y: number } {
    const rect = this.canvas.getBoundingClientRect();
    if (rect.width === 0 || rect.height === 0) return { x: 0, y: 0 };
    return {
      x: ((clientX - rect.left) / rect.width) * this.#size.width,
      y: ((clientY - rect.top) / rect.height) * this.#size.height,
    };
  }

  destroy(): void {
    this.#destroyed = true;
    this.#observer?.disconnect();
    this.#observer = null;
    window.removeEventListener("resize", this.#windowResize);
    this.#mount.replaceChildren();
  }

  #logicalSize(): { width: number; height: number } {
    return this.#orientation === "portrait" ? PORTRAIT_SIZE : LANDSCAPE_SIZE;
  }

  #applyLayout(notify: boolean): void {
    const { width, height } = this.#logicalSize();
    const dpr = Math.min(window.devicePixelRatio || 1, 3);

    this.#frame.style.width = `${width}px`;
    this.#frame.style.height = `${height}px`;
    this.#frame.dataset["orientation"] = this.#orientation;

    this.canvas.width = Math.round(width * dpr);
    this.canvas.height = Math.round(height * dpr);
    this.canvas.style.width = `${width}px`;
    this.canvas.style.height = `${height}px`;

    this.#size = { width, height, dpr };
    this.#fit();
    if (notify) this.#onResize?.({ ...this.#size });
  }

  #fit(): void {
    if (this.#destroyed) return;
    const slotWidth = this.#slot.clientWidth;
    const slotHeight = this.#slot.clientHeight;
    if (slotWidth === 0 || slotHeight === 0) return;

    const { width, height } = this.#logicalSize();
    const scale = Math.min(slotWidth / width, slotHeight / height, 1);
    this.#stage.style.width = `${Math.round(width * scale)}px`;
    this.#stage.style.height = `${Math.round(height * scale)}px`;
    this.#frame.style.transform = `scale(${scale})`;
  }

  #button(label: string, title: string): HTMLButtonElement {
    const button = document.createElement("button");
    button.type = "button";
    button.className = "mg-button";
    button.textContent = label;
    button.title = title;
    return button;
  }
}
