# Horizon Create / Horizon Studio Prompt Template

Purpose: translate an approved spec into **clean, iterative build prompts** for Meta
Horizon's creation tools, so the shipped world matches `docs/gdd.md` and the
`prototype/` reference build 1:1.

Rules for writing prompts:

1. **One concern per prompt.** Never mix environment, mechanics, and UI in one message.
2. **Iterate, don't regenerate.** Follow each prompt with a check and a small correction
   prompt; do not rewrite whole scenes.
3. **State constraints explicitly** — mobile-first, touch controls, 44px targets, English
   text, original assets only, 60fps budget.
4. **Be concrete and measurable.** Numbers, sizes, colors, timings — never "fun" or "cool".
5. **Record every prompt** in the log at the bottom with its result and the change made.

---

## Prompt block 1 — Scene / Environment

```
Build an original [environment type] for a mobile-first game.
Scale: the playable area is roughly [X] x [Y] world units.
Layout: [landmarks and their positions], a clear [path/open area] for the player,
and readable silhouettes from a phone screen at arm's length.
Palette: [3-5 hex values]; background contrast must keep the player readable.
Lighting: [time of day], [mood], one strong key light with soft fill.
Performance: [max draw calls], no dense particle emitters, baked-feel lighting only.
Do not copy or remix any existing world, template, or third-party asset.
```

**Verify:** enters in under [n] seconds, no clipping, player silhouette readable at 360x640.

---

## Prompt block 2 — Core Mechanics

```
Implement the core loop: [verb 1], [verb 2], [reward].
Input: [tap / swipe / drag] anywhere on the lower [n]% of the screen.
Timing: [anticipation]s → [action]s → [resolve]s → [reward]s.
Rules: [scoring], [fail condition], [restart in ≤2s].
Tuning values come from the parameters listed below — expose them, don't hardcode.
Feel: [impact feedback], [camera response], [screen shake amount].
```

**Parameters to expose:** `[key] = [value] ([min]–[max], step [n])`

**Verify:** loop completes in ≤30s; state transitions are visible; no input dead frames.

---

## Prompt block 3 — Economy / Parameters

```
Create tunable parameters for balance. Each has a name, default, range, and unit.
- [parameter]: default [v], range [min–max], affects [outcome]
- [parameter]: default [v], range [min–max], affects [outcome]
Progression: [unlock at X] → [reward Y] → [next gate Z].
Sinks: [costs]. Sources: [rewards]. Target: [time to first upgrade] ≈ [n]s.
```

Mirror the values in `configs/` with the same keys and bump `schemaVersion` on change.

**Verify:** changing one parameter only changes its intended outcome.

---

## Prompt block 4 — Mobile UI / HUD

```
Design a touch HUD for 9:16 portrait and 16:9 landscape.
Placement: [element] at [anchor], inset at least 24px from screen edges and notches.
Touch targets: minimum 44x44 with 8px separation; thumb-reachable in one hand.
Typography: body 16px minimum; WCAG AA contrast (4.5:1); no color-only meaning.
Text: English only, sentence case, [max] words per label.
Show: score, [progress indicator], [primary action]. Hide: everything else.
Interruptions: pause cleanly when the app is backgrounded or a system dialog appears.
```

**Verify:** both orientations at 360x640 and 640x360; no overlap; all taps land first try.

---

## Prompt block 5 — Polish / Audio

```
Add feedback polish within the performance budget:
- Hit/action: [visual] + [sound] within 80ms of input.
- Reward: [sting] + [particle burst capped at n].
- Fail: [dimmer], [camera dip], no harsh flash.
Audio: original or license-free only; master at [-x] dB; mute respects system settings.
Motion: all effects optional under a reduced-motion setting.
```

**Verify:** audio and haptics stay in sync; no asset is third-party or remixed.

---

## Prompt log

| # | Block | Prompt summary | Result | Follow-up fix |
| --- | --- | --- | --- | --- |
| 1 | Scene | | | |
| 2 | Mechanics | | | |
| 3 | Economy | | | |
| 4 | UI | | | |
| 5 | Polish | | | |
