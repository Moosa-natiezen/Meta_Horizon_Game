/** The harness loop's states: no genre, no concept, just the furniture every loop needs. */
export type GameState = "BOOT" | "TITLE" | "PLAYING" | "PAUSED" | "ROUND_END" | "GAME_OVER";

export const GAME_STATES: readonly GameState[] = [
  "BOOT",
  "TITLE",
  "PLAYING",
  "PAUSED",
  "ROUND_END",
  "GAME_OVER",
];

export const GAME_TRANSITIONS: Readonly<Record<GameState, readonly GameState[]>> = {
  BOOT: ["TITLE"],
  TITLE: ["PLAYING"],
  PLAYING: ["PAUSED", "ROUND_END", "GAME_OVER"],
  PAUSED: ["PLAYING", "TITLE"],
  ROUND_END: ["PLAYING", "GAME_OVER", "TITLE"],
  GAME_OVER: ["TITLE", "PLAYING"],
};

/** How many loops the harness demo runs before it shows the game-over state. */
export const MAX_HARNESS_ROUNDS = 3;
