/**
 * Deterministic finite state machine with guarded transitions.
 *
 * Race protection: transitions requested from inside a transition listener are queued and
 * drained after the notification finishes, so listeners never observe a half-applied
 * change. A queued transition is re-checked against the guard table when it is drained and
 * silently dropped if it is no longer legal.
 */
export type TransitionResult = "applied" | "rejected" | "noop" | "queued";

export interface TransitionRecord<State extends string> {
  readonly from: State;
  readonly to: State;
  readonly index: number;
}

/** Guards are keyed by the literal `"FROM->TO"` transition they protect. */
export type StateGuard<State extends string> = (from: State, to: State) => boolean;

export interface StateMachineOptions<State extends string> {
  initial: State;
  transitions: Readonly<Record<State, readonly State[]>>;
  guards?: Readonly<Record<string, StateGuard<State>>>;
  /** Queue depth cap; further re-entrant requests are rejected (default 16). */
  maxQueued?: number;
}

export class StateMachine<State extends string> {
  readonly #transitions: Readonly<Record<State, readonly State[]>>;
  readonly #guards: Readonly<Record<string, StateGuard<State>>>;
  readonly #maxQueued: number;
  readonly #listeners = new Set<(record: TransitionRecord<State>) => void>();
  readonly #history: TransitionRecord<State>[] = [];
  readonly #queue: State[] = [];
  #current: State;
  #depth = 0;
  #dropped = 0;

  constructor(options: StateMachineOptions<State>) {
    const states = Object.keys(options.transitions) as State[];

    if (!states.includes(options.initial)) {
      throw new Error(`StateMachine: initial state "${options.initial}" is not in the transition table`);
    }

    for (const from of states) {
      for (const to of options.transitions[from]) {
        if (!states.includes(to)) {
          throw new Error(`StateMachine: transition ${from} -> ${to} targets an unknown state`);
        }
      }
    }

    this.#transitions = options.transitions;
    this.#guards = options.guards ?? {};
    this.#maxQueued = Math.max(1, options.maxQueued ?? 16);
    this.#current = options.initial;
  }

  get state(): State {
    return this.#current;
  }

  get history(): readonly TransitionRecord<State>[] {
    return this.#history;
  }

  get pending(): readonly State[] {
    return [...this.#queue];
  }

  /** Count of queued transitions dropped because they were no longer legal. */
  get dropped(): number {
    return this.#dropped;
  }

  is(state: State): boolean {
    return this.#current === state;
  }

  can(to: State): boolean {
    const allowed = this.#transitions[this.#current];
    if (!allowed.includes(to)) return false;
    const guard = this.#guards[`${this.#current}->${to}`];
    if (guard === undefined) return true;
    try {
      return guard(this.#current, to);
    } catch (error) {
      // A broken guard fails closed: refusing the transition is safer than corrupting state.
      console.error(`[StateMachine] guard ${this.#current}->${to} threw`, error);
      return false;
    }
  }

  onTransition(listener: (record: TransitionRecord<State>) => void): () => void {
    this.#listeners.add(listener);
    return () => {
      this.#listeners.delete(listener);
    };
  }

  transition(to: State): TransitionResult {
    if (this.#depth > 0) {
      if (to === this.#current) return "noop";
      if (this.#queue.includes(to)) return "queued";
      if (this.#queue.length >= this.#maxQueued) {
        this.#dropped += 1;
        return "rejected";
      }
      this.#queue.push(to);
      return "queued";
    }
    return this.#apply(to);
  }

  #apply(to: State): TransitionResult {
    if (to === this.#current) return "noop";
    if (!this.can(to)) return "rejected";

    const from = this.#current;
    this.#current = to;
    const record: TransitionRecord<State> = { from, to, index: this.#history.length };
    this.#history.push(record);

    this.#depth += 1;
    try {
      for (const listener of [...this.#listeners]) listener(record);
    } finally {
      this.#depth -= 1;
    }

    this.#drain();
    return "applied";
  }

  #drain(): void {
    if (this.#depth > 0) return;
    while (this.#queue.length > 0) {
      const next = this.#queue.shift();
      if (next === undefined) break;
      if (next === this.#current) continue;
      if (!this.can(next)) {
        this.#dropped += 1;
        continue;
      }
      this.#apply(next);
    }
  }
}
