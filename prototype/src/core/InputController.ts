import { EventBus } from "./EventBus";

export interface Vec2 {
  readonly x: number;
  readonly y: number;
}

export interface StickVector {
  /** Direction times magnitude, each component in -1..1. */
  readonly x: number;
  readonly y: number;
  /** 0..1, already rescaled past the dead zone. */
  readonly magnitude: number;
  /** Radians, 0 = right, PI/2 = down. */
  readonly angle: number;
}

export interface TapPayload {
  readonly pointerId: number;
  readonly x: number;
  readonly y: number;
  readonly durationMs: number;
}

export interface HoldPayload {
  readonly pointerId: number;
  readonly x: number;
  readonly y: number;
  readonly heldMs: number;
}

export interface DragPayload {
  readonly pointerId: number;
  readonly origin: Vec2;
  readonly position: Vec2;
  readonly delta: Vec2;
  readonly stick: StickVector;
}

export interface ReleasePayload {
  readonly pointerId: number;
  readonly x: number;
  readonly y: number;
  readonly durationMs: number;
  readonly distance: number;
  readonly wasDrag: boolean;
}

export interface InputEvents extends Record<string, unknown> {
  tap: TapPayload;
  hold: HoldPayload;
  drag: DragPayload;
  release: ReleasePayload;
  cancel: ReleasePayload;
}

export interface InputOptions {
  /** A press released within this window counts as a tap. */
  tapMaxDurationMs?: number;
  /** Movement beyond this distance turns a press into a drag. */
  tapMaxMovePx?: number;
  /** A press held still for this long emits `hold`. */
  holdThresholdMs?: number;
  /** Minimum gap between accepted taps; absorbs double-taps and gesture spam. */
  tapDebounceMs?: number;
  /** Drag events are throttled to this interval (frame pacing). */
  moveThrottleMs?: number;
  /** Stick dead zone as a fraction of the radius (0..1). */
  deadZone?: number;
  stickRadiusPx?: number;
  clock?: () => number;
  /** Converts client coordinates into canvas logical coordinates (for scaled shells). */
  mapPoint?: (clientX: number, clientY: number) => Vec2;
}

export interface InputStats {
  readonly taps: number;
  readonly holds: number;
  readonly drags: number;
  readonly droppedTaps: number;
  readonly ignoredPointers: number;
  readonly active: boolean;
}

export type GestureKind = "idle" | "press" | "hold" | "drag";

interface ResolvedOptions {
  tapMaxDurationMs: number;
  tapMaxMovePx: number;
  holdThresholdMs: number;
  tapDebounceMs: number;
  moveThrottleMs: number;
  deadZone: number;
  stickRadiusPx: number;
  clock: () => number;
  mapPoint: ((clientX: number, clientY: number) => Vec2) | null;
}

interface Gesture {
  pointerId: number;
  originX: number;
  originY: number;
  x: number;
  y: number;
  startTime: number;
  lastDragAt: number;
  holdFired: boolean;
  dragging: boolean;
  distance: number;
}

const ZERO_STICK: StickVector = { x: 0, y: 0, magnitude: 0, angle: 0 };

/**
 * Unified pointer + touch input for the harness.
 *
 * One gesture at a time (first pointer wins) so multi-touch cannot desync the loop, with
 * tap debouncing and drag throttling. DOM wiring is isolated in `attach`; the
 * `pointerDown/Move/Up/Cancel` methods are the testable core.
 */
export class InputController {
  readonly events = new EventBus<InputEvents>();
  readonly #options: ResolvedOptions;
  #bounds = { left: 0, top: 0, width: 390, height: 844 };
  #gesture: Gesture | null = null;
  #lastTapAt = Number.NEGATIVE_INFINITY;
  #taps = 0;
  #holds = 0;
  #drags = 0;
  #droppedTaps = 0;
  #ignoredPointers = 0;
  #detach: (() => void) | null = null;

  constructor(options: InputOptions = {}) {
    this.#options = {
      tapMaxDurationMs: options.tapMaxDurationMs ?? 260,
      tapMaxMovePx: options.tapMaxMovePx ?? 14,
      holdThresholdMs: options.holdThresholdMs ?? 240,
      tapDebounceMs: options.tapDebounceMs ?? 140,
      moveThrottleMs: options.moveThrottleMs ?? 16,
      deadZone: options.deadZone ?? 0.15,
      stickRadiusPx: options.stickRadiusPx ?? 56,
      clock: options.clock ?? (() => performance.now()),
      mapPoint: options.mapPoint ?? null,
    };
  }

  get active(): boolean {
    return this.#gesture !== null;
  }

  get gestureKind(): GestureKind {
    const gesture = this.#gesture;
    if (!gesture) return "idle";
    if (gesture.dragging) return "drag";
    if (gesture.holdFired) return "hold";
    return "press";
  }

  get stats(): InputStats {
    return {
      taps: this.#taps,
      holds: this.#holds,
      drags: this.#drags,
      droppedTaps: this.#droppedTaps,
      ignoredPointers: this.#ignoredPointers,
      active: this.active,
    };
  }

  /** Latest stick sample; zero when no gesture is in progress. Poll this per frame. */
  get stick(): StickVector {
    return this.#gesture ? this.#stickVector(this.#gesture) : ZERO_STICK;
  }

  /** Latest pointer position in logical canvas pixels, or null when idle. */
  get point(): Vec2 | null {
    const gesture = this.#gesture;
    return gesture ? { x: gesture.x, y: gesture.y } : null;
  }

  setBounds(bounds: Partial<{ left: number; top: number; width: number; height: number }>): void {
    this.#bounds = {
      left: bounds.left ?? this.#bounds.left,
      top: bounds.top ?? this.#bounds.top,
      width: bounds.width ?? this.#bounds.width,
      height: bounds.height ?? this.#bounds.height,
    };
  }

  attach(element: HTMLElement): () => void {
    this.detach();

    const syncBounds = (): void => {
      const rect = element.getBoundingClientRect();
      this.setBounds({ left: rect.left, top: rect.top, width: rect.width, height: rect.height });
    };

    const onDown = (event: PointerEvent): void => {
      syncBounds();
      try {
        element.setPointerCapture(event.pointerId);
      } catch {
        // Pointer capture is best-effort; input still works without it.
      }
      this.pointerDown(event.pointerId, event.clientX, event.clientY);
      event.preventDefault();
    };
    const onMove = (event: PointerEvent): void => {
      this.pointerMove(event.pointerId, event.clientX, event.clientY);
    };
    const onUp = (event: PointerEvent): void => {
      this.pointerUp(event.pointerId, event.clientX, event.clientY);
    };
    const onCancel = (event: PointerEvent): void => {
      this.pointerCancel(event.pointerId);
    };

    element.addEventListener("pointerdown", onDown);
    element.addEventListener("pointermove", onMove);
    element.addEventListener("pointerup", onUp);
    element.addEventListener("pointercancel", onCancel);
    element.addEventListener("lostpointercapture", onCancel);
    element.style.touchAction = "none";

    const teardown = (): void => {
      element.removeEventListener("pointerdown", onDown);
      element.removeEventListener("pointermove", onMove);
      element.removeEventListener("pointerup", onUp);
      element.removeEventListener("pointercancel", onCancel);
      element.removeEventListener("lostpointercapture", onCancel);
      if (this.#detach === teardown) this.#detach = null;
    };

    this.#detach = teardown;
    return teardown;
  }

  detach(): void {
    this.#detach?.();
  }

  pointerDown(pointerId: number, clientX: number, clientY: number): void {
    if (this.#gesture) {
      this.#ignoredPointers += 1;
      return;
    }
    const point = this.#toPoint(clientX, clientY);
    const now = this.#options.clock();
    this.#gesture = {
      pointerId,
      originX: point.x,
      originY: point.y,
      x: point.x,
      y: point.y,
      startTime: now,
      lastDragAt: now,
      holdFired: false,
      dragging: false,
      distance: 0,
    };
  }

  pointerMove(pointerId: number, clientX: number, clientY: number): void {
    const gesture = this.#gesture;
    if (!gesture || gesture.pointerId !== pointerId) return;

    const point = this.#toPoint(clientX, clientY);
    gesture.x = point.x;
    gesture.y = point.y;
    gesture.distance = Math.max(
      gesture.distance,
      Math.hypot(point.x - gesture.originX, point.y - gesture.originY),
    );

    if (!gesture.dragging && gesture.distance > this.#options.tapMaxMovePx) {
      gesture.dragging = true;
    }
    if (!gesture.dragging) return;

    const now = this.#options.clock();
    if (now - gesture.lastDragAt < this.#options.moveThrottleMs) return;
    gesture.lastDragAt = now;
    this.#drags += 1;

    this.events.emit("drag", {
      pointerId,
      origin: { x: gesture.originX, y: gesture.originY },
      position: point,
      delta: { x: point.x - gesture.originX, y: point.y - gesture.originY },
      stick: this.#stickVector(gesture),
    });
  }

  pointerUp(pointerId: number, clientX: number, clientY: number): void {
    const gesture = this.#gesture;
    if (!gesture || gesture.pointerId !== pointerId) return;

    const point = this.#toPoint(clientX, clientY);
    const now = this.#options.clock();
    gesture.x = point.x;
    gesture.y = point.y;
    gesture.distance = Math.max(
      gesture.distance,
      Math.hypot(point.x - gesture.originX, point.y - gesture.originY),
    );

    const durationMs = now - gesture.startTime;
    const wasDrag = gesture.dragging;

    this.events.emit("release", {
      pointerId,
      x: point.x,
      y: point.y,
      durationMs,
      distance: gesture.distance,
      wasDrag,
    });

    if (!wasDrag && durationMs <= this.#options.tapMaxDurationMs) {
      if (now - this.#lastTapAt >= this.#options.tapDebounceMs) {
        this.#lastTapAt = now;
        this.#taps += 1;
        this.events.emit("tap", { pointerId, x: point.x, y: point.y, durationMs });
      } else {
        this.#droppedTaps += 1;
      }
    }

    this.#gesture = null;
  }

  pointerCancel(pointerId: number): void {
    const gesture = this.#gesture;
    if (!gesture || gesture.pointerId !== pointerId) return;
    this.events.emit("cancel", {
      pointerId,
      x: gesture.x,
      y: gesture.y,
      durationMs: this.#options.clock() - gesture.startTime,
      distance: gesture.distance,
      wasDrag: gesture.dragging,
    });
    this.#gesture = null;
  }

  /** Resolves time-based gestures. Call once per frame before reading `stick`. */
  update(now: number = this.#options.clock()): void {
    const gesture = this.#gesture;
    if (!gesture || gesture.holdFired || gesture.dragging) return;
    const heldMs = now - gesture.startTime;
    if (heldMs < this.#options.holdThresholdMs) return;
    gesture.holdFired = true;
    this.#holds += 1;
    this.events.emit("hold", {
      pointerId: gesture.pointerId,
      x: gesture.x,
      y: gesture.y,
      heldMs,
    });
  }

  /** Drops any in-flight gesture. Use on pause, blur, or orientation change. */
  reset(): void {
    this.#gesture = null;
  }

  #toPoint(clientX: number, clientY: number): Vec2 {
    if (this.#options.mapPoint) return this.#options.mapPoint(clientX, clientY);
    return { x: clientX - this.#bounds.left, y: clientY - this.#bounds.top };
  }

  #stickVector(gesture: Gesture): StickVector {
    const dx = gesture.x - gesture.originX;
    const dy = gesture.y - gesture.originY;
    const distance = Math.hypot(dx, dy);
    const raw = Math.min(1, distance / Math.max(1, this.#options.stickRadiusPx));
    const deadZone = Math.min(0.9, Math.max(0, this.#options.deadZone));
    const magnitude = raw <= deadZone ? 0 : (raw - deadZone) / (1 - deadZone);
    const angle = distance === 0 ? 0 : Math.atan2(dy, dx);
    if (magnitude === 0 || distance === 0) return ZERO_STICK;
    return { x: (dx / distance) * magnitude, y: (dy / distance) * magnitude, magnitude, angle };
  }
}
