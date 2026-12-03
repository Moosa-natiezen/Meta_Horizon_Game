import { describe, expect, it } from "vitest";
import { ObjectPool } from "../src/core/ObjectPool";

interface Bullet {
  id: number;
  life: number;
}

function makePool(options: { initialSize?: number; maxSize?: number } = {}) {
  const counters = { created: 0, resets: 0 };
  const pool = new ObjectPool<Bullet>({
    create: () => {
      counters.created += 1;
      return { id: counters.created, life: 100 };
    },
    reset: (bullet) => {
      counters.resets += 1;
      bullet.life = 100;
    },
    ...options,
  });
  return { pool, counters };
}

describe("ObjectPool", () => {
  it("prewarms without allocating during play", () => {
    const { pool, counters } = makePool({ initialSize: 3 });
    expect(counters.created).toBe(3);
    expect(pool.available).toBe(3);

    const bullet = pool.acquire();
    expect(bullet.id).toBe(3);
    expect(pool.available).toBe(2);
    expect(pool.activeCount).toBe(1);
    expect(counters.created).toBe(3);
  });

  it("reuses a released instance instead of creating a new one", () => {
    const { pool, counters } = makePool({ initialSize: 1 });
    const first = pool.acquire();
    first.life = 0;
    pool.release(first);

    const reusedBefore = pool.stats.reused;
    const second = pool.acquire();
    expect(second).toBe(first);
    expect(pool.stats.reused).toBe(reusedBefore + 1);
    expect(counters.created).toBe(1);
    expect(counters.resets).toBe(1);
    expect(second.life).toBe(100);
  });

  it("guards against double release", () => {
    const { pool } = makePool();
    const bullet = pool.acquire();

    expect(pool.release(bullet)).toBe(true);
    expect(pool.release(bullet)).toBe(false);
    expect(pool.available).toBe(1);
    expect(pool.activeCount).toBe(0);
  });

  it("discards releases beyond the retention cap", () => {
    const { pool } = makePool({ maxSize: 1 });
    const first = pool.acquire();
    const second = pool.acquire();

    pool.release(first);
    pool.release(second);

    expect(pool.available).toBe(1);
    expect(pool.stats.discarded).toBe(1);
  });

  it("releases everything at once for a scene reset", () => {
    const { pool } = makePool();
    const bullets = [pool.acquire(), pool.acquire(), pool.acquire()];

    expect(pool.releaseAll()).toBe(3);
    expect(pool.activeCount).toBe(0);
    expect(pool.available).toBe(3);
    expect(pool.release(bullets[0]!)).toBe(false);
  });

  it("iterates only active items", () => {
    const { pool } = makePool();
    const kept = pool.acquire();
    const dropped = pool.acquire();
    pool.release(dropped);

    const seen: Bullet[] = [];
    pool.forEachActive((item) => seen.push(item));

    expect(seen).toEqual([kept]);
  });
});
