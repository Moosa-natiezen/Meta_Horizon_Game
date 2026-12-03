import { describe, expect, it, vi } from "vitest";
import { StateMachine } from "../src/core/StateMachine";
import { GAME_TRANSITIONS, type GameState } from "../src/core/states";

function machine(
  guards: Record<string, (from: GameState, to: GameState) => boolean> = {},
): StateMachine<GameState> {
  return new StateMachine<GameState>({ initial: "BOOT", transitions: GAME_TRANSITIONS, guards });
}

describe("StateMachine", () => {
  it("starts in BOOT and only exposes legal first transitions", () => {
    const fsm = machine();
    expect(fsm.state).toBe("BOOT");
    expect(fsm.can("TITLE")).toBe(true);
    expect(fsm.can("PLAYING")).toBe(false);
    expect(fsm.history).toHaveLength(0);
  });

  it("walks the full loop through every state", () => {
    const fsm = machine();
    for (const next of ["TITLE", "PLAYING", "PAUSED", "PLAYING", "ROUND_END", "GAME_OVER"] as const) {
      expect(fsm.transition(next)).toBe("applied");
      expect(fsm.state).toBe(next);
    }
    expect(fsm.history.map((record) => record.to)).toEqual([
      "TITLE",
      "PLAYING",
      "PAUSED",
      "PLAYING",
      "ROUND_END",
      "GAME_OVER",
    ]);
  });

  it("rejects transitions outside the table without changing state", () => {
    const fsm = machine();
    expect(fsm.transition("PLAYING")).toBe("rejected");
    expect(fsm.state).toBe("BOOT");
    expect(fsm.history).toHaveLength(0);
  });

  it("treats a transition to the current state as a no-op", () => {
    const fsm = machine();
    expect(fsm.transition("BOOT")).toBe("noop");
    expect(fsm.history).toHaveLength(0);
  });

  it("blocks a guarded transition until the guard passes", () => {
    let ready = false;
    const fsm = machine({ "TITLE->PLAYING": () => ready });
    fsm.transition("TITLE");

    expect(fsm.can("PLAYING")).toBe(false);
    expect(fsm.transition("PLAYING")).toBe("rejected");
    expect(fsm.state).toBe("TITLE");

    ready = true;
    expect(fsm.transition("PLAYING")).toBe("applied");
    expect(fsm.state).toBe("PLAYING");
  });

  it("fails closed when a guard throws", () => {
    const spy = vi.spyOn(console, "error").mockImplementation(() => {});
    const fsm = machine({
      "TITLE->PLAYING": () => {
        throw new Error("guard exploded");
      },
    });
    fsm.transition("TITLE");
    expect(fsm.transition("PLAYING")).toBe("rejected");
    expect(fsm.state).toBe("TITLE");
    expect(spy).toHaveBeenCalled();
    spy.mockRestore();
  });

  it("queues re-entrant transitions instead of interleaving them", () => {
    const fsm = machine();
    fsm.transition("TITLE");

    let stateDuringNotification = "";
    fsm.onTransition((record) => {
      if (record.to === "PLAYING") {
        stateDuringNotification = fsm.state;
        expect(fsm.transition("PAUSED")).toBe("queued");
      }
    });

    expect(fsm.transition("PLAYING")).toBe("applied");
    expect(stateDuringNotification).toBe("PLAYING");
    expect(fsm.state).toBe("PAUSED");
    expect(fsm.history.map((record) => record.to)).toEqual(["TITLE", "PLAYING", "PAUSED"]);
  });

  it("drops a queued transition that stopped being legal", () => {
    let allowPause = false;
    const fsm = machine({ "PLAYING->PAUSED": () => allowPause });
    fsm.transition("TITLE");

    fsm.onTransition((record) => {
      if (record.to === "PLAYING") fsm.transition("PAUSED");
    });

    fsm.transition("PLAYING");
    expect(fsm.state).toBe("PLAYING");
    expect(fsm.dropped).toBe(1);

    allowPause = true;
    expect(fsm.transition("PAUSED")).toBe("applied");
  });

  it("notifies only current subscribers", () => {
    const fsm = machine();
    const seen: string[] = [];
    const unsubscribe = fsm.onTransition((record) => seen.push(record.to));
    fsm.transition("TITLE");
    unsubscribe();
    fsm.transition("PLAYING");
    expect(seen).toEqual(["TITLE"]);
  });

  it("validates the transition table at construction", () => {
    const transitions = { A: ["B"], B: ["A"] } as Record<"A" | "B", readonly ("A" | "B")[]>;
    expect(() => new StateMachine<"A" | "B">({ initial: "A", transitions })).not.toThrow();

    const badInitial = { A: ["B"], B: ["A"] } as unknown as Record<
      "A" | "B",
      readonly ("A" | "B")[]
    >;
    expect(() => new StateMachine<"A" | "B">({ initial: "Z" as "A", transitions: badInitial })).toThrow(
      /initial state/,
    );

    const badTarget = { A: ["B"], B: ["Z"] } as unknown as Record<
      "A" | "B",
      readonly ("A" | "B")[]
    >;
    expect(() => new StateMachine<"A" | "B">({ initial: "A", transitions: badTarget })).toThrow(
      /unknown state/,
    );
  });
});
