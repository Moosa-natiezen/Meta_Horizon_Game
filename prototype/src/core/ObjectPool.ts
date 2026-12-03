export interface ObjectPoolOptions<T> {
  create: () => T;
  reset?: (item: T) => void;
  /** Items created up front (default 0). */
  initialSize?: number;
  /** Cap on retained free items; beyond this, released items are discarded (default 256). */
  maxSize?: number;
  onDiscard?: (item: T) => void;
}

export interface PoolStats {
  readonly created: number;
  readonly reused: number;
  readonly discarded: number;
  readonly available: number;
  readonly active: number;
  readonly total: number;
}

/**
 * Fixed-shape object pool. Nothing is allocated inside the gameplay loop once the pool is
 * warm, which is what keeps mobile GC pauses out of the frame budget.
 */
export class ObjectPool<T> {
  readonly #create: () => T;
  readonly #reset: ((item: T) => void) | undefined;
  readonly #maxSize: number;
  readonly #onDiscard: ((item: T) => void) | undefined;
  readonly #free: T[] = [];
  readonly #active = new Set<T>();
  #created = 0;
  #reused = 0;
  #discarded = 0;

  constructor(options: ObjectPoolOptions<T>) {
    this.#create = options.create;
    this.#reset = options.reset;
    this.#maxSize = Math.max(0, options.maxSize ?? 256);
    this.#onDiscard = options.onDiscard;
    if (options.initialSize) this.prewarm(options.initialSize);
  }

  get stats(): PoolStats {
    return {
      created: this.#created,
      reused: this.#reused,
      discarded: this.#discarded,
      available: this.#free.length,
      active: this.#active.size,
      total: this.#free.length + this.#active.size,
    };
  }

  get available(): number {
    return this.#free.length;
  }

  get activeCount(): number {
    return this.#active.size;
  }

  prewarm(count: number): void {
    for (let index = 0; index < count; index += 1) {
      if (this.#free.length >= this.#maxSize) return;
      this.#free.push(this.#spawn());
    }
  }

  acquire(): T {
    const item = this.#free.pop();
    this.#reused += item === undefined ? 0 : 1;
    const value = item ?? this.#spawn();
    this.#active.add(value);
    return value;
  }

  /** @returns false when the item was not acquired from this pool (double release guard). */
  release(item: T): boolean {
    if (!this.#active.delete(item)) return false;
    this.#reset?.(item);
    if (this.#free.length >= this.#maxSize) {
      this.#discarded += 1;
      this.#onDiscard?.(item);
      return true;
    }
    this.#free.push(item);
    return true;
  }

  releaseAll(): number {
    let released = 0;
    for (const item of [...this.#active]) {
      if (this.release(item)) released += 1;
    }
    return released;
  }

  forEachActive(callback: (item: T) => void): void {
    for (const item of [...this.#active]) callback(item);
  }

  #spawn(): T {
    this.#created += 1;
    return this.#create();
  }
}
