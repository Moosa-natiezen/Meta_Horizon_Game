# Game-Dev Prompt Template

Purpose: turn an approved spec into **clean, iterative build prompts for our own TypeScript +
HTML5 Canvas engine**, so the shipped module matches `docs/gdd.md` and the `prototype/`
reference 1:1.

Rules for writing prompts:

1. **One concern per prompt.** Never mix mechanics, level content, and UI in one message.
2. **Iterate, don't regenerate.** Follow each prompt with a check and a small correction
   prompt; do not rewrite whole modules.
3. **State constraints explicitly** — mobile-first 390x844 / 844x390, 44px targets, WCAG AA,
   English text, original assets only, 60fps (<16.6ms) budget.
4. **Be concrete and measurable.** Numbers, sizes, colors, timings — never "fun" or "cool".
5. **Keep it data-driven.** Anything a designer would retune belongs in `configs/` behind
   `schemaVersion`, not in prompt prose.
6. **Record every prompt** in the log at the bottom with its result and the change made.

---

## Prompt block 1 — Module / Feature Spec

```
Add one genre-agnostic module under prototype/src/core/ (or prototype/src/features/):
name: [ModuleName]
responsibility: [single responsibility, one sentence]
inputs: [events or state it reads]
outputs: [events it emits, state it owns]
determinism: seedable RNG only; no wall-clock reads inside the update path
performance: no allocation per frame; reuse pooled objects; budget <16.6ms
tests: [unit tests to add under prototype/tests/]
Do not add genre-specific rules, assets, or lore.
```

**Verify:** `npm --prefix prototype test` and `npm --prefix prototype run build` pass; no
existing module behavior changes.

---

## Prompt block 2 — Core Mechanics

```
Implement the core loop: [verb 1], [verb 2], [reward].
Input: tap / swipe / drag in the lower [n]% of the screen; 44px minimum targets.
Timing: [anticipation]s → [action]s → [resolve]s → [reward]s, driven by config keys.
Rules: [scoring], [fail condition], [restart in ≤2s].
Tuning values come from configs/ — expose them, don't hardcode them.
Feel: [impact feedback], [camera response], [screen shake amount].
```

**Parameters to expose:** `[key] = [value] ([min]–[max], step [n])`

**Verify:** loop completes in ≤30s; state transitions visible; no input dead frames.

---

## Prompt block 3 — Level / Content Generation

```
Generate level content data-driven from configs/ (schemaVersion bump if the shape changes):
layout: [grid / lanes / zones], sized for 390x844 portrait and 844x390 landscape.
content: [elements], counts [n]–[m], seeded so a seed reproduces the exact level.
difficulty: curve [shape], starts at [value], steps by [value] per loop, caps at [value].
readability: every element has a distinct silhouette and a non-color-only cue.
Do not hardcode level data in TypeScript; config is the source of truth.
```

**Verify:** same seed → identical level; changing one config value changes only its intended
outcome; both viewports show the full playfield.

---

## Prompt block 4 — Economy / Parameters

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

## Prompt block 5 — Mobile UI / HUD

```
Design a touch HUD for 390x844 portrait and 844x390 landscape.
Placement: [element] at [anchor], inset at least 24px from screen edges and notches.
Touch targets: minimum 44x44 with 8px separation; thumb-reachable in one hand.
Typography: body 16px minimum; WCAG AA contrast (4.5:1); no color-only meaning.
Text: English only, sentence case, [max] words per label.
Show: score, [progress indicator], [primary action]. Hide: everything else.
Interruptions: pause cleanly when the app is backgrounded or a system dialog appears.
```

**Verify:** both orientations at 390x844 and 844x390; no overlap; all taps land first try.

---

## Prompt block 6 — Polish / Audio

```
Add feedback polish within the 16.6ms frame budget:
- Hit/action: [visual] + [sound] within 80ms of input.
- Reward: [sting] + [particle burst capped at n].
- Fail: [dimmer], [camera dip], no harsh flash.
Audio: original or license-free only; master at [-x] dB; mute respects system settings.
Motion: all effects optional under a reduced-motion setting.
```

**Verify:** audio and haptics stay in sync; no asset is third-party or reused.

---

## Prompt log

| # | Block | Prompt summary | Result | Follow-up fix |
| --- | --- | --- | --- | --- |
| 1 | Module | | | |
| 2 | Mechanics | | | |
| 3 | Content | | | |
| 4 | Economy | | | |
| 5 | UI | | | |
| 6 | Polish | | | |
