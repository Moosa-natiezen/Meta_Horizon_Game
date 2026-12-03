# Configs — data-driven balance and economy

All tunable game data lives here as JSON. Designers edit these files; code reads them.
Nothing about balance is hardcoded in logic.

## Conventions

- One concern per file: `balance.json` (combat/scoring/timing), `economy.json` (sources,
  sinks, unlocks, prices).
- Every file has a top-level **`schemaVersion`** in semver, e.g. `"1.0.0"`.
  - **major** — breaking shape change (key removed or renamed, unit changed)
  - **minor** — additive change (new field or new tuning entry)
  - **patch** — value-only retune
- Matching shapes live in `configs/schemas/*.schema.json` (JSON Schema draft 2020-12).
- Keys are `camelCase`, units are part of the key (`moveSpeedPxPerSec`, `cooldownMs`).
- No NaN, no negative durations, no magic strings — use enumerated values.
- Every retune records its reason in the commit message (`chore(configs): retune x`).
- `flags` holds boolean feature toggles consumed by the prototype harness and the
  shipped module (`debugOverlay`, `fastProgression`, `showHitboxes`, `infiniteResources`).
  Defaults live in `prototype/src/core/ConfigLoader.ts`; a document may add new flags.

## Files

| File | Purpose |
| --- | --- |
| `schemas/game-config.schema.json` | Shape shared by all config documents |
| `example.game-config.json` | Reference document with neutral placeholder values |
| `example.economy.json` | Reference economy-only document |

## Change procedure

1. Copy the example, or edit an existing document.
2. Bump `schemaVersion` per the rules above.
3. Run `node scripts/validate.mjs` — CI fails on unparsable JSON or a bad version.
4. Update the matching keys in `docs/gdd.md` §3 tuning knobs and in the module spec under
   `prompts/game-dev/`, so prototype, config, and shipped module stay 1:1.

> Values in `example.game-config.json` are **placeholders**. Replace them during the
> concept session; they are not a balance proposal.
