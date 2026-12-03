/**
 * Session telemetry for playtest balancing: round durations, loop completions, fail states
 * and frame-time spikes, all exportable as JSON.
 *
 * Frame samples are kept in a bounded buffer so a long session cannot grow memory.
 */
export type RoundOutcome = "completed" | "failed" | "abandoned";

export interface RoundRecord {
  readonly index: number;
  readonly durationMs: number;
  readonly loops: number;
  readonly outcome: RoundOutcome;
  readonly failReason?: string;
}

export interface FrameStats {
  readonly samples: number;
  readonly avgFrameMs: number;
  readonly maxFrameMs: number;
  readonly avgFps: number;
  readonly minFps: number;
  readonly spikes: number;
}

export interface SessionSummary {
  readonly sessionId: string;
  readonly startedAt: string;
  readonly exportedAt: string;
  readonly durationMs: number;
  readonly rounds: number;
  readonly completedRounds: number;
  readonly failedRounds: number;
  readonly loops: number;
  readonly avgRoundMs: number;
  readonly frames: FrameStats;
  readonly history: readonly RoundRecord[];
}

export interface TelemetryOptions {
  clock?: () => number;
  /** A frame slower than this counts as a spike (default 32ms ≈ below 31fps). */
  spikeFrameMs?: number;
  maxFrameSamples?: number;
  maxRoundHistory?: number;
  sessionId?: string;
}

interface ActiveRound {
  startedAt: number;
  loops: number;
}

function defaultSessionId(): string {
  const stamp = Date.now().toString(36);
  const noise = Math.random().toString(36).slice(2, 8);
  return `forge-${stamp}-${noise}`;
}

export class TelemetryLogger {
  static readonly DEFAULT_SPIKE_FRAME_MS = 32;

  readonly #clock: () => number;
  readonly #spikeFrameMs: number;
  readonly #maxFrameSamples: number;
  readonly #maxRoundHistory: number;
  #sessionId: string;
  #startedAtIso: string;
  #sessionStart: number;
  #round: ActiveRound | null = null;
  #roundIndex = 0;
  #history: RoundRecord[] = [];
  #frames: number[] = [];
  #completedRounds = 0;
  #failedRounds = 0;
  #loops = 0;
  #spikes = 0;

  constructor(options: TelemetryOptions = {}) {
    this.#clock = options.clock ?? (() => performance.now());
    this.#spikeFrameMs = options.spikeFrameMs ?? TelemetryLogger.DEFAULT_SPIKE_FRAME_MS;
    this.#maxFrameSamples = Math.max(1, options.maxFrameSamples ?? 900);
    this.#maxRoundHistory = Math.max(1, options.maxRoundHistory ?? 200);
    this.#sessionId = options.sessionId ?? defaultSessionId();
    this.#sessionStart = this.#clock();
    this.#startedAtIso = new Date().toISOString();
  }

  get sessionId(): string {
    return this.#sessionId;
  }

  get hasActiveRound(): boolean {
    return this.#round !== null;
  }

  get roundsPlayed(): number {
    return this.#roundIndex;
  }

  get loops(): number {
    return this.#loops;
  }

  startSession(): void {
    this.#sessionStart = this.#clock();
    this.#startedAtIso = new Date().toISOString();
  }

  startRound(): void {
    if (this.#round) this.#finishRound("abandoned");
    this.#roundIndex += 1;
    this.#round = { startedAt: this.#clock(), loops: 0 };
  }

  completeRound(): RoundRecord | null {
    return this.#finishRound("completed");
  }

  failRound(reason?: string): RoundRecord | null {
    return this.#finishRound("failed", reason);
  }

  abandonRound(): RoundRecord | null {
    return this.#finishRound("abandoned");
  }

  recordLoop(count = 1): void {
    if (!Number.isFinite(count) || count <= 0) return;
    this.#loops += count;
    if (this.#round) this.#round.loops += count;
  }

  recordFrame(deltaMs: number): void {
    if (!Number.isFinite(deltaMs) || deltaMs <= 0) return;
    this.#frames.push(deltaMs);
    if (this.#frames.length > this.#maxFrameSamples) this.#frames.shift();
    if (deltaMs > this.#spikeFrameMs) this.#spikes += 1;
  }

  get frames(): FrameStats {
    const samples = this.#frames.length;
    if (samples === 0) {
      return { samples: 0, avgFrameMs: 0, maxFrameMs: 0, avgFps: 0, minFps: 0, spikes: 0 };
    }
    let total = 0;
    let worst = 0;
    for (const frame of this.#frames) {
      total += frame;
      if (frame > worst) worst = frame;
    }
    const avgFrameMs = total / samples;
    return {
      samples,
      avgFrameMs: round(avgFrameMs, 2),
      maxFrameMs: round(worst, 2),
      avgFps: round(avgFrameMs > 0 ? 1000 / avgFrameMs : 0, 1),
      minFps: round(worst > 0 ? 1000 / worst : 0, 1),
      spikes: this.#spikes,
    };
  }

  summary(): SessionSummary {
    const finished = this.#history;
    const avgRoundMs =
      finished.length === 0
        ? 0
        : round(finished.reduce((total, round_) => total + round_.durationMs, 0) / finished.length, 1);
    return {
      sessionId: this.#sessionId,
      startedAt: this.#startedAtIso,
      exportedAt: new Date().toISOString(),
      durationMs: Math.round(this.#clock() - this.#sessionStart),
      rounds: finished.length,
      completedRounds: this.#completedRounds,
      failedRounds: this.#failedRounds,
      loops: this.#loops,
      avgRoundMs,
      frames: this.frames,
      history: [...finished],
    };
  }

  exportJson(pretty = true): string {
    return pretty ? JSON.stringify(this.summary(), null, 2) : JSON.stringify(this.summary());
  }

  /** Triggers a JSON download in the browser. @returns false outside a DOM. */
  download(filename = "forge-telemetry.json"): boolean {
    if (typeof document === "undefined" || typeof URL === "undefined") return false;
    const blob = new Blob([this.exportJson()], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const anchor = document.createElement("a");
    anchor.href = url;
    anchor.download = filename;
    anchor.rel = "noopener";
    anchor.click();
    URL.revokeObjectURL(url);
    return true;
  }

  reset(): void {
    this.#history = [];
    this.#frames = [];
    this.#round = null;
    this.#roundIndex = 0;
    this.#completedRounds = 0;
    this.#failedRounds = 0;
    this.#loops = 0;
    this.#spikes = 0;
    this.#sessionId = defaultSessionId();
    this.startSession();
  }

  #finishRound(outcome: RoundOutcome, reason?: string): RoundRecord | null {
    const active = this.#round;
    if (!active) return null;
    this.#round = null;

    const record: RoundRecord = {
      index: this.#roundIndex,
      durationMs: Math.round(this.#clock() - active.startedAt),
      loops: active.loops,
      outcome,
      ...(reason === undefined ? {} : { failReason: reason }),
    };
    this.#history.push(record);
    if (this.#history.length > this.#maxRoundHistory) this.#history.shift();
    if (outcome === "completed") this.#completedRounds += 1;
    if (outcome === "failed") this.#failedRounds += 1;
    return record;
  }
}

function round(value: number, decimals: number): number {
  const factor = 10 ** decimals;
  return Math.round(value * factor) / factor;
}
