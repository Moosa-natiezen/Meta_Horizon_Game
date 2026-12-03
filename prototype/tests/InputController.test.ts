import { describe, expect, it } from "vitest";
import { InputController, type InputOptions, type StickVector } from "../src/core/InputController";

interface Harness {
  input: InputController;
  advance: (ms: number) => void;
}

function createHarness(overrides: InputOptions = {}): Harness {
  let now = 0;
  const input = new InputController({
    tapMaxDurationMs: 250,
    tapMaxMovePx: 10,
    holdThresholdMs: 200,
    tapDebounceMs: 120,
    moveThrottleMs: 16,
    deadZone: 0.2,
    stickRadiusPx: 50,
    clock: () => now,
    ...overrides,
  });
  return {
    input,
    advance: (ms: number) => {
      now += ms;
    },
  };
}

describe("InputController", () => {
  it("emits a tap with logical coordinates", () => {
    const { input } = createHarness();
    const taps: Array<{ x: number; y: number }> = [];
    input.events.on("tap", (payload) => taps.push({ x: payload.x, y: payload.y }));

    input.pointerDown(1, 40, 60);
    input.pointerUp(1, 40, 60);

    expect(taps).toEqual([{ x: 40, y: 60 }]);
    expect(input.stats.taps).toBe(1);
    expect(input.active).toBe(false);
  });

  it("rate-limits rapid double-taps", () => {
    const { input, advance } = createHarness();
    let taps = 0;
    input.events.on("tap", () => {
      taps += 1;
    });

    input.pointerDown(1, 10, 10);
    input.pointerUp(1, 10, 10);

    advance(40);
    input.pointerDown(2, 10, 10);
    input.pointerUp(2, 10, 10);

    expect(taps).toBe(1);
    expect(input.stats.droppedTaps).toBe(1);

    advance(200);
    input.pointerDown(3, 10, 10);
    input.pointerUp(3, 10, 10);

    expect(taps).toBe(2);
    expect(input.stats.droppedTaps).toBe(1);
  });

  it("does not emit a tap for a long press", () => {
    const { input, advance } = createHarness();
    let taps = 0;
    input.events.on("tap", () => {
      taps += 1;
    });

    input.pointerDown(1, 10, 10);
    advance(400);
    input.update();
    input.pointerUp(1, 10, 10);

    expect(taps).toBe(0);
    expect(input.stats.holds).toBe(1);
  });

  it("fires hold once after the threshold, not before", () => {
    const { input, advance } = createHarness();
    let holds = 0;
    input.events.on("hold", () => {
      holds += 1;
    });

    input.pointerDown(1, 30, 30);
    advance(150);
    input.update();
    expect(holds).toBe(0);

    advance(100);
    input.update();
    expect(holds).toBe(1);

    advance(400);
    input.update();
    expect(holds).toBe(1);
  });

  it("turns movement into a clamped thumbstick vector", () => {
    const { input, advance } = createHarness();
    const sticks: StickVector[] = [];
    input.events.on("drag", (payload) => sticks.push(payload.stick));

    input.pointerDown(1, 100, 300);
    advance(20);
    input.pointerMove(1, 100, 250);

    expect(sticks).toHaveLength(1);
    expect(sticks[0]?.magnitude).toBeCloseTo(1, 5);
    expect(sticks[0]?.y).toBeCloseTo(-1, 5);
    expect(input.gestureKind).toBe("drag");
  });

  it("throttles drag events but keeps the polled stick current", () => {
    const { input, advance } = createHarness();
    const sticks: StickVector[] = [];
    input.events.on("drag", (payload) => sticks.push(payload.stick));

    input.pointerDown(1, 100, 300);
    advance(20);
    input.pointerMove(1, 100, 250);
    expect(sticks).toHaveLength(1);

    advance(4);
    input.pointerMove(1, 100, 200);
    expect(sticks).toHaveLength(1);
    expect(input.stick.magnitude).toBeCloseTo(1, 5);

    advance(20);
    input.pointerMove(1, 100, 190);
    expect(sticks).toHaveLength(2);
  });

  it("applies the dead zone and never emits a tap after a drag", () => {
    const { input, advance } = createHarness();
    let taps = 0;
    input.events.on("tap", () => {
      taps += 1;
    });

    input.pointerDown(1, 100, 100);
    advance(20);
    input.pointerMove(1, 105, 100);

    expect(input.stick.magnitude).toBe(0);
    expect(input.gestureKind).toBe("press");

    input.pointerUp(1, 105, 100);
    expect(taps).toBe(1);
  });

  it("ignores additional pointers while a gesture is active", () => {
    const { input, advance } = createHarness();
    let taps = 0;
    input.events.on("tap", () => {
      taps += 1;
    });

    input.pointerDown(1, 10, 10);
    input.pointerDown(2, 200, 200);
    expect(input.stats.ignoredPointers).toBe(1);

    advance(60);
    input.pointerUp(2, 200, 200);
    expect(input.active).toBe(true);

    input.pointerUp(1, 10, 10);
    expect(taps).toBe(1);
    expect(input.active).toBe(false);
  });

  it("emits cancel and drops the tap on an interrupted gesture", () => {
    const { input } = createHarness();
    let cancels = 0;
    input.events.on("cancel", () => {
      cancels += 1;
    });

    input.pointerDown(1, 5, 5);
    input.pointerCancel(1);

    expect(cancels).toBe(1);
    expect(input.active).toBe(false);
    expect(input.stats.taps).toBe(0);
  });

  it("reset clears an in-flight gesture", () => {
    const { input } = createHarness();
    let taps = 0;
    input.events.on("tap", () => {
      taps += 1;
    });

    input.pointerDown(1, 5, 5);
    input.reset();
    input.pointerUp(1, 5, 5);

    expect(input.active).toBe(false);
    expect(taps).toBe(0);
  });
});
