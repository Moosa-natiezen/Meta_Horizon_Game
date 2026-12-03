import type { StickVector } from "../core/InputController";
import { ObjectPool } from "../core/ObjectPool";

export interface Orb {
  x: number;
  y: number;
  vx: number;
  vy: number;
  lifeMs: number;
  totalMs: number;
  radius: number;
}

export interface SceneBounds {
  readonly width: number;
  readonly height: number;
}

const PLAYER_RADIUS = 18;
const EDGE_PADDING = 24;
const ORB_LIFETIME_MS = 1600;

/**
 * Deliberately concept-free demo: a token that follows the stick and pooled orbs that fly
 * out of taps. Its only job is to make touch feel, frame pacing and pooling measurable.
 */
export class HarnessScene {
  readonly pool = new ObjectPool<Orb>({
    create: () => ({ x: 0, y: 0, vx: 0, vy: 0, lifeMs: 0, totalMs: 0, radius: 6 }),
    reset: (orb) => {
      orb.lifeMs = 0;
      orb.totalMs = 0;
      orb.vx = 0;
      orb.vy = 0;
    },
    initialSize: 24,
    maxSize: 160,
  });

  readonly #player = { x: 0, y: 0 };
  #speed = 220;
  #bounds: SceneBounds = { width: 390, height: 844 };
  #spawned = 0;

  constructor() {
    this.reset();
  }

  get player(): { x: number; y: number } {
    return this.#player;
  }

  get bounds(): SceneBounds {
    return this.#bounds;
  }

  get orbsSpawned(): number {
    return this.#spawned;
  }

  setBounds(bounds: SceneBounds): void {
    this.#bounds = bounds;
    this.#clampPlayer();
  }

  setSpeed(pxPerSecond: number): void {
    if (Number.isFinite(pxPerSecond) && pxPerSecond > 0) this.#speed = pxPerSecond;
  }

  reset(): void {
    this.pool.releaseAll();
    this.#player.x = this.#bounds.width / 2;
    this.#player.y = this.#bounds.height / 2;
    this.#spawned = 0;
  }

  spawnOrb(x: number, y: number): void {
    const orb = this.pool.acquire();
    const angle = (this.#spawned * 2.399963) % (Math.PI * 2);
    orb.x = x;
    orb.y = y;
    orb.vx = Math.cos(angle) * 60;
    orb.vy = Math.sin(angle) * 60;
    orb.totalMs = ORB_LIFETIME_MS;
    orb.lifeMs = ORB_LIFETIME_MS;
    orb.radius = 5 + (this.#spawned % 3);
    this.#spawned += 1;
  }

  update(dtMs: number, stick: StickVector): void {
    const dt = Math.min(dtMs, 50) / 1000;
    this.#player.x += stick.x * this.#speed * dt;
    this.#player.y += stick.y * this.#speed * dt;
    this.#clampPlayer();

    const expired: Orb[] = [];
    this.pool.forEachActive((orb) => {
      orb.lifeMs -= dtMs;
      orb.x += orb.vx * dt;
      orb.y += orb.vy * dt;
      if (orb.lifeMs <= 0) expired.push(orb);
    });
    for (const orb of expired) this.pool.release(orb);
  }

  render(ctx: CanvasRenderingContext2D): void {
    const { width, height } = this.#bounds;

    ctx.fillStyle = "#0d1118";
    ctx.fillRect(0, 0, width, height);

    const grid = 48;
    ctx.strokeStyle = "rgba(120, 150, 200, 0.10)";
    ctx.lineWidth = 1;
    ctx.beginPath();
    for (let x = grid; x < width; x += grid) {
      ctx.moveTo(x + 0.5, 0);
      ctx.lineTo(x + 0.5, height);
    }
    for (let y = grid; y < height; y += grid) {
      ctx.moveTo(0, y + 0.5);
      ctx.lineTo(width, y + 0.5);
    }
    ctx.stroke();

    this.pool.forEachActive((orb) => {
      const remaining = Math.max(0, orb.lifeMs / orb.totalMs);
      ctx.globalAlpha = 0.2 + remaining * 0.8;
      ctx.fillStyle = "#59d0ff";
      ctx.beginPath();
      ctx.arc(orb.x, orb.y, orb.radius, 0, Math.PI * 2);
      ctx.fill();
    });
    ctx.globalAlpha = 1;

    ctx.strokeStyle = "rgba(255, 255, 255, 0.18)";
    ctx.beginPath();
    ctx.arc(this.#player.x, this.#player.y, PLAYER_RADIUS + 8, 0, Math.PI * 2);
    ctx.stroke();

    ctx.fillStyle = "#f4f7ff";
    ctx.beginPath();
    ctx.arc(this.#player.x, this.#player.y, PLAYER_RADIUS, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = "#0d1118";
    ctx.beginPath();
    ctx.arc(this.#player.x, this.#player.y, PLAYER_RADIUS - 7, 0, Math.PI * 2);
    ctx.fill();
  }

  #clampPlayer(): void {
    const minX = EDGE_PADDING;
    const maxX = Math.max(EDGE_PADDING, this.#bounds.width - EDGE_PADDING);
    const minY = EDGE_PADDING;
    const maxY = Math.max(EDGE_PADDING, this.#bounds.height - EDGE_PADDING);
    this.#player.x = Math.min(maxX, Math.max(minX, this.#player.x));
    this.#player.y = Math.min(maxY, Math.max(minY, this.#player.y));
  }
}
