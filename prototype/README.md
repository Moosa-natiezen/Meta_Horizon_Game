# Prototype — genre-agnostic mobile harness

A small, phone-first playable harness in TypeScript + Vite + HTML5 Canvas. It exists to
**measure the feel of a loop and its touch controls before building them into the shipped
game**, and it holds no game concept: the demo scene is a labelled test bench, not a game.

The production bundle in `dist/` is the deployable static game — host it on GitHub Pages,
itch.io, or any static host, and install it as an offline-ready PWA.

## Commands

```bash
npm install        # install dev dependencies (TypeScript, Vite, Vitest)
npm run dev        # dev server on http://localhost:5173 (bound to 0.0.0.0)
npm test           # Vitest unit tests
npm run typecheck  # strict TypeScript, no emit
npm run build      # typecheck + production bundle into dist/
```

## Layout

```
prototype/
  index.html                 # mobile viewport meta, #app mount point
  src/
    main.ts                  # wiring: config -> FSM, input, shell, scene, telemetry
    core/
      StateMachine.ts        # guarded FSM, queued re-entrant transitions
      InputController.ts     # tap / hold / drag / thumbstick + rate limiting
      EventBus.ts            # typed pub/sub, sim <-> UI <-> audio
      ObjectPool.ts          # pooled objects, no GC in the loop
      ConfigLoader.ts        # schema-versioned JSON + feature flags
      TelemetryLogger.ts     # loop/round/frame metrics + JSON export
      states.ts              # GameState union and transition table
    ui/
      MobileShell.ts         # locked 390x844 / 844x390 frame + scaling
      DebugHud.ts            # FPS, FSM state, pointer coords overlay
      shell.css              # frame, HUD and toolbar styles
    harness/
      HarnessScene.ts        # concept-free demo: stick token + pooled orbs
  tests/                     # Vitest: FSM, input, pool, config loader
```

## What maps 1:1 to the shipped game

| Harness | Shipped build |
| --- | --- |
| Canvas world units and camera framing | Fixed logical viewport (390x844 / 844x390) and scene scale |
| `InputController` tap / hold / drag zones | World input handlers with the same hit areas |
| Constants in `configs/*.json` | Runtime config with identical keys and defaults |
| HUD anchors and insets | HUD elements at the same anchors |
| Loop beats (anticipate → act → resolve → reward) | The same beats in the shipped loop |
| Debug HUD and telemetry JSON export | Playtest balancing input |

If the harness and the shipped module diverge, **the harness config wins**, and the
divergence is logged as a fix in `docs/gdd.md`.

## Reading the harness demo

- **Tap** on the canvas spawns a pooled orb; **drag** anywhere moves the token.
- A loop runs for the config's summed loop timing (shortened 4× while
  `flags.fastProgression` is on) and then waits for a tap in `LOOP COMPLETE`.
- `PAUSE` / `ABORT` buttons in the top corners exercise `PAUSED` and `GAME_OVER`;
  `ABORT` records a failed round in telemetry.
- **Debug** in the toolbar toggles a live HUD: FPS, frame time, FSM state, gesture,
  pointer coordinates, taps, loops, rounds and pool usage.
- **Export JSON** downloads the session summary for balancing passes.

## Constraints

- Zero runtime dependencies; Vite and TypeScript are dev-only.
- Types crash the build, they are not warnings: `npm run typecheck` must pass.
- Nothing here ships as-is — `dist/` is the deployed build.
- Keep it small. If a change does not improve the loop or the controls, do not make it.
