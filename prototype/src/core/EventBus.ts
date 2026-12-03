/**
 * Typed publish/subscribe bus. Keeps simulation, rendering, UI and audio decoupled: the
 * simulation emits facts, observers react, and neither side imports the other.
 */
export type EventMap = Record<string, unknown>;

export type EventHandler<Payload> = (payload: Payload) => void;

export interface EventBusOptions {
  /** Called when a handler throws. Defaults to console.error. */
  onError?: (error: unknown, type: string) => void;
}

export class EventBus<Events extends EventMap> {
  readonly #handlers = new Map<keyof Events, Set<EventHandler<unknown>>>();
  readonly #onError: ((error: unknown, type: string) => void) | undefined;

  constructor(options: EventBusOptions = {}) {
    this.#onError = options.onError;
  }

  on<K extends keyof Events>(type: K, handler: EventHandler<Events[K]>): () => void {
    let handlers = this.#handlers.get(type);
    if (!handlers) {
      handlers = new Set();
      this.#handlers.set(type, handlers);
    }
    handlers.add(handler as unknown as EventHandler<unknown>);
    return () => {
      this.off(type, handler);
    };
  }

  once<K extends keyof Events>(type: K, handler: EventHandler<Events[K]>): () => void {
    const unsubscribe = this.on(type, (payload) => {
      unsubscribe();
      handler(payload);
    });
    return unsubscribe;
  }

  off<K extends keyof Events>(type: K, handler: EventHandler<Events[K]>): boolean {
    const handlers = this.#handlers.get(type);
    if (!handlers) return false;
    const removed = handlers.delete(handler as unknown as EventHandler<unknown>);
    if (handlers.size === 0) this.#handlers.delete(type);
    return removed;
  }

  /**
   * Emits to a snapshot of the handler set, so subscribing or unsubscribing inside a
   * handler is safe. A throwing handler never blocks the others.
   *
   * @returns the number of handlers that ran without throwing.
   */
  emit<K extends keyof Events>(type: K, payload: Events[K]): number {
    const handlers = this.#handlers.get(type);
    if (!handlers) return 0;
    let delivered = 0;
    for (const handler of [...handlers]) {
      if (!handlers.has(handler)) continue; // unsubscribed by an earlier handler
      try {
        handler(payload);
        delivered += 1;
      } catch (error) {
        if (this.#onError) this.#onError(error, String(type));
        else console.error(`[EventBus] handler for "${String(type)}" threw`, error);
      }
    }
    return delivered;
  }

  count(type: keyof Events): number {
    return this.#handlers.get(type)?.size ?? 0;
  }

  clear(type?: keyof Events): void {
    if (type === undefined) this.#handlers.clear();
    else this.#handlers.delete(type);
  }
}
