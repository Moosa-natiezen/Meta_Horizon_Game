import rawConfig from "../../configs/example.game-config.json";
import { ConfigLoader } from "./core/ConfigLoader";
import { EventBus } from "./core/EventBus";
import { InputController } from "./core/InputController";
import { StateMachine } from "./core/StateMachine";
import { TelemetryLogger } from "./core/TelemetryLogger";
import { GAME_TRANSITIONS, MAX_HARNESS_ROUNDS, type GameState } from "./core/states";
import { HarnessScene } from "./harness/HarnessScene";
import { MobileShell } from "./ui/MobileShell";

interface AppEvents extends Record<string, unknown> {
  "state:changed": { from: GameState; to: GameState };
  "round:started": { index: number };
  "round:ended": { index: number };
  "input:tap": { x: number; y: number };
}

interface Rect {
  x: number;
  y: number;
  width: number;
  height: number;
}

const BUTTON_WIDTH = 76;
const BUTTON_HEIGHT = 44;
const BUTTON_INSET = 16;

const mount = document.querySelector<HTMLElement>("#app");
if (!mount) throw new Error("#app mount point is missing from index.html");

const config = new ConfigLoader().load(rawConfig, "configs/example.game-config.json");
const fastProgression = config.flag("fastProgression");

const telemetry = new TelemetryLogger();
telemetry.startSession();

const bus = new EventBus<AppEvents>();

const shell = new MobileShell({
  mount,
  debug: config.flag("debugOverlay"),
  onExport: () => {
    telemetry.download();
  },
  onResize: (size) => {
    scene.setBounds({ width: size.width, height: size.height });
  },
});

const scene = new HarnessScene();
scene.setBounds({ width: shell.size.width, height: shell.size.height });
scene.setSpeed(config.config.player?.moveSpeedPxPerSec ?? 220);

const context = shell.canvas.getContext("2d");
if (!context) throw new Error("Canvas 2D context is unavailable");
const drawCtx: CanvasRenderingContext2D = context;

const input = new InputController({
  mapPoint: (clientX, clientY) => shell.mapPoint(clientX, clientY),
  stickRadiusPx: 56,
});
input.attach(shell.canvas);

let sceneReady = false;

const fsm = new StateMachine<GameState>({
  initial: "BOOT",
  transitions: GAME_TRANSITIONS,
  guards: {
    // A real project gates this on asset preload; the harness gates on the first frame.
    "TITLE->PLAYING": () => sceneReady,
  },
});

fsm.onTransition(({ from, to }) => {
  bus.emit("state:changed", { from, to });
  if (to === "PAUSED" || to === "TITLE" || to === "GAME_OVER") input.reset();
});

const loopConfig = config.config.loop ?? {};
const declaredRoundMs =
  (loopConfig.anticipationMs ?? 0) +
  (loopConfig.actionMs ?? 0) +
  (loopConfig.resolveMs ?? 0) +
  (loopConfig.rewardMs ?? 0);
const baseRoundMs = declaredRoundMs > 0 ? declaredRoundMs : 15_000;
const roundDurationMs = Math.max(1_000, fastProgression ? Math.round(baseRoundMs / 4) : baseRoundMs);

let completedRounds = 0;
let roundRemainingMs = 0;
let frameMs = 16.7;
let fps = 60;

input.events.on("tap", (payload) => handleTap({ x: payload.x, y: payload.y }));

document.addEventListener("visibilitychange", () => {
  if (document.visibilityState === "hidden") {
    input.reset();
    if (fsm.is("PLAYING")) fsm.transition("PAUSED");
  }
});

function pauseRect(): Rect {
  return { x: BUTTON_INSET, y: BUTTON_INSET, width: BUTTON_WIDTH, height: BUTTON_HEIGHT };
}

function abortRect(width: number): Rect {
  return {
    x: width - BUTTON_INSET - BUTTON_WIDTH,
    y: BUTTON_INSET,
    width: BUTTON_WIDTH,
    height: BUTTON_HEIGHT,
  };
}

function inside(rect: Rect, point: { x: number; y: number }): boolean {
  return (
    point.x >= rect.x &&
    point.x <= rect.x + rect.width &&
    point.y >= rect.y &&
    point.y <= rect.y + rect.height
  );
}

function handleTap(point: { x: number; y: number }): void {
  bus.emit("input:tap", point);
  const state = fsm.state;

  if (state === "TITLE") {
    fsm.transition("PLAYING");
    startRound();
    return;
  }

  if (state === "PLAYING") {
    const width = shell.size.width;
    if (inside(pauseRect(), point)) {
      fsm.transition("PAUSED");
      return;
    }
    if (inside(abortRect(width), point)) {
      telemetry.failRound("manual-abort");
      fsm.transition("GAME_OVER");
      return;
    }
    scene.spawnOrb(point.x, point.y);
    return;
  }

  if (state === "PAUSED") {
    fsm.transition("PLAYING");
    return;
  }

  if (state === "ROUND_END") {
    fsm.transition("PLAYING");
    startRound();
    return;
  }

  if (state === "GAME_OVER") {
    completedRounds = 0;
    fsm.transition("PLAYING");
    startRound();
  }
}

function startRound(): void {
  telemetry.startRound();
  scene.reset();
  roundRemainingMs = roundDurationMs;
  bus.emit("round:started", { index: completedRounds + 1 });
}

function endRound(): void {
  completedRounds += 1;
  telemetry.recordLoop();
  telemetry.completeRound();
  bus.emit("round:ended", { index: completedRounds });
  fsm.transition(completedRounds >= MAX_HARNESS_ROUNDS ? "GAME_OVER" : "ROUND_END");
}

function drawButton(context: CanvasRenderingContext2D, rect: Rect, label: string): void {
  context.fillStyle = "rgba(12, 16, 24, 0.9)";
  context.strokeStyle = "rgba(255, 255, 255, 0.28)";
  context.lineWidth = 1;
  context.beginPath();
  context.roundRect(rect.x, rect.y, rect.width, rect.height, 10);
  context.fill();
  context.stroke();

  context.fillStyle = "#e8eefc";
  context.font = "700 14px ui-sans-serif, system-ui, sans-serif";
  context.textAlign = "center";
  context.textBaseline = "middle";
  context.fillText(label, rect.x + rect.width / 2, rect.y + rect.height / 2 + 1);
  context.textBaseline = "alphabetic";
}

function drawOverlay(context: CanvasRenderingContext2D, width: number, height: number): void {
  const state = fsm.state;

  if (state === "PLAYING") {
    const progress = roundDurationMs > 0 ? Math.max(0, roundRemainingMs / roundDurationMs) : 0;
    context.fillStyle = "rgba(255, 255, 255, 0.12)";
    context.fillRect(width * 0.18, 76, width * 0.64, 6);
    context.fillStyle = "#59d0ff";
    context.fillRect(width * 0.18, 76, width * 0.64 * progress, 6);

    drawButton(context, pauseRect(), "PAUSE");
    drawButton(context, abortRect(width), "ABORT");

    context.fillStyle = "#9aa7bd";
    context.font = "600 14px ui-sans-serif, system-ui, sans-serif";
    context.textAlign = "center";
    context.fillText(`LOOP ${completedRounds + 1} / ${MAX_HARNESS_ROUNDS}`, width / 2, height - 22);
    return;
  }

  context.fillStyle = "rgba(6, 8, 12, 0.72)";
  context.fillRect(0, 0, width, height);

  const title =
    state === "TITLE"
      ? "HARNESS READY"
      : state === "PAUSED"
        ? "PAUSED"
        : state === "ROUND_END"
          ? "LOOP COMPLETE"
          : "SESSION OVER";
  const hint =
    state === "TITLE"
      ? "TAP TO START A LOOP"
      : state === "PAUSED"
        ? "TAP TO RESUME"
        : state === "ROUND_END"
          ? "TAP FOR THE NEXT LOOP"
          : "TAP TO RESTART";

  context.textAlign = "center";
  context.fillStyle = "#f4f7ff";
  context.font = "700 26px ui-sans-serif, system-ui, sans-serif";
  context.fillText(title, width / 2, height / 2 - 24);

  context.font = "600 16px ui-sans-serif, system-ui, sans-serif";
  context.fillText(hint, width / 2, height / 2 + 12);

  context.fillStyle = "#9aa7bd";
  context.font = "400 14px ui-sans-serif, system-ui, sans-serif";
  context.fillText("Prototype harness — no game concept locked", width / 2, height / 2 + 44);
}

function render(): void {
  const { width, height, dpr } = shell.size;
  drawCtx.setTransform(dpr, 0, 0, dpr, 0, 0);
  drawCtx.clearRect(0, 0, width, height);
  scene.render(drawCtx);
  drawOverlay(drawCtx, width, height);
}

function pushHud(): void {
  const pool = scene.pool.stats;
  shell.updateHud({
    fps,
    frameMs,
    state: fsm.state,
    gesture: input.gestureKind,
    pointer: input.point,
    taps: input.stats.taps,
    loops: telemetry.loops,
    rounds: completedRounds,
    pool: `${pool.active}/${pool.available} (${pool.created} made)`,
    flags: { ...config.flags },
  });
}

let lastFrame = performance.now();

function frame(now: number): void {
  const delta = Math.min(now - lastFrame, 50);
  lastFrame = now;
  frameMs = frameMs * 0.9 + delta * 0.1;
  fps = frameMs > 0 ? 1000 / frameMs : 0;
  telemetry.recordFrame(delta);

  input.update(now);

  if (fsm.is("BOOT")) {
    sceneReady = true;
    fsm.transition("TITLE");
  }

  if (fsm.is("PLAYING")) {
    scene.update(delta, input.stick);
    roundRemainingMs -= delta;
    if (roundRemainingMs <= 0) endRound();
  }

  render();
  pushHud();
  requestAnimationFrame(frame);
}

requestAnimationFrame(frame);
