# Prototype — 1:1 reference build

This folder holds a small, phone-first playable reference of the game: TypeScript + HTML5
Canvas, no bundler, no server, no dependencies. It exists to **prove the loop and the touch
controls before authoring them in Horizon Studio**, and to act as the source of truth when a
Horizon prompt and the design disagree.

## The 1:1 rule

Every element here maps to exactly one thing in the Horizon build:

| Prototype | Horizon Studio build |
| --- | --- |
| Canvas world units and camera framing | Scene scale and player spawn framing |
| Input handlers (tap / swipe / drag zones) | World input triggers with the same hit areas |
| Constants in `configs/*.json` | Exposed parameters with identical keys and defaults |
| HUD drawn in the canvas overlay | HUD elements at the same anchors and insets |
| Timings in the loop (anticipate → act → resolve → reward) | The same beats in the authored logic |
| Placeholder shapes and colors | Original environment and asset pass |

If the prototype and the Horizon build diverge, **the prototype's config wins**, and the
divergence is logged as a fix in `docs/gdd.md`.

## Layout (once the concept is locked)

```
prototype/
  index.html        # entry, mobile viewport meta, no build step
  src/
    main.ts         # bootstrap and fixed-timestep loop
    input.ts        # touch/pointer handling, dead zones, 44px hit areas
    state.ts        # explicit state machine (menu → play → resolve → retry)
    hud.ts          # overlay UI, safe-area and contrast rules
    render.ts       # canvas draw, no per-frame allocation
  tests/            # node test files for pure logic (no DOM)
```

## Running it

No dependencies, no server required: open `index.html` directly, or serve the folder with
any static file server. Test at **360x640 (9:16)** and **640x360 (16:9)** with device
emulation and touch input enabled.

## Constraints

- Types crash the build, they are not warnings: `npm run typecheck` must pass.
- Nothing here is submitted as-is — the submitted build lives in Horizon. This is a design
  instrument, not a deliverable.
- Keep it small. If a change does not improve the loop or the controls, do not make it.
