# AGENTS.md — MHCP Game Build Operating Rules

This repository (codenamed **forge**) is the workspace for the **Meta Horizon Creator
Competition: Game Build** (submission deadline **Dec 18/19, 2026**).

These rules are binding for every agent and human contributor. When a request conflicts
with this file, stop and ask instead of guessing.

> **No game concept is locked yet.** Until a genre is chosen in a brainstorming session and
> recorded in `docs/gdd.md`, build only foundations: docs, configs, prototype scaffolding,
> and CI. Do not add genre-specific mechanics, assets, or lore.

---

## 1. Target platform constraints (non-negotiable)

The build ships to a **mobile headset-and-phone audience**. Every feature is reviewed on a
phone-sized screen first.

- **Viewports**: test in `360x640` (9:16 portrait) and `640x360` (16:9 mobile landscape).
  Nothing may be clipped, overlapped, or require scrolling in either orientation.
- **Touch targets**: interactive elements are **at least 44x44 CSS px**, with at least 8px
  spacing between adjacent targets. No hover-only affordances, no precision drags.
- **Readability**: body text at least 14px (16px preferred) with **WCAG AA contrast**
  (4.5:1 for body text, 3:1 for large text and UI boundaries). Never encode meaning in
  color alone — pair it with an icon, label, or shape.
- **Safe areas**: respect notches and rounded corners; keep HUD inside an 8px inset and
  away from the top and bottom 24px, where system gestures live.
- **Language**: **English-only UI text.** No lorem ipsum, no untranslated strings, no
  placeholder copy in anything that reaches a player.
- **Performance budget**: the prototype must hold a steady 60fps on a mid-range phone.
  No unbounded particle counts, no per-frame allocation in the update loop.

## 2. Competition compliance guardrails

- **Original assets and logic only.** No remixes, no edits of existing Horizon worlds or
  templates, no reused third-party art, audio, fonts, or code. Every asset must be created
  for this entry and its provenance recorded in the GDD asset table.
- **No third-party IP.** No characters, names, logos, music, or "inspired by" homages to
  protected properties.
- **Genre-agnostic until locked.** Keep mechanics behind data-driven config (`configs/`) and
  isolated modules under `prototype/src/`. A genre decision should be a config and content
  change, not a rewrite. No speculative genre code before the GDD exists.
- **Pre-submission freeze awareness.** Track the freeze date in `docs/gdd.md`. After the
  freeze, only critical bug fixes and compliance fixes land — no new features, no
  rebalancing, no asset swaps. Never mark work "done" if it would require post-freeze edits.
- **Submission truthfulness.** Docs and the GDD must describe what the build actually does.
  Do not claim features that are not implemented and playable in the submitted build.

## 3. Engineering standards

- **Zero bloat.** No backend servers, databases, Docker, Kubernetes, containers, cloud
  functions, or heavy external engines (Unity, Unreal, Godot, Three.js, Phaser) unless the
  user explicitly requests it. Add a one-line rationale to `docs/decisions.md`-style notes in
  the GDD when such a dependency is approved.
- **Preferred stack**: clean TypeScript + HTML5 Canvas for the prototype, and modular JSON
  configs for anything a designer would tune. Plain ES modules, no bundler unless needed.
- **Configs are data, not code.** Every config file carries a `schemaVersion` (semver, e.g.
  `"1.0.0"`) matching the shape in `configs/schemas/`. Bump the major version on breaking
  changes, minor for additive fields.
- **Determinism**: seedable randomness so QA can reproduce a run.
- **No secrets, ever.** `.env*` is ignored; never commit keys, tokens, or personal data.
- **Naming**: `kebab-case` files and directories, `camelCase` for JSON keys, English
  identifiers.
- **Horizon Studio translation**: every mechanic must be expressible as plain-English
  prompts in `prompts/horizon-studio/`, because the shipped build is authored there.

## 4. Git discipline

- **Before every commit**, run the full local gate and fix failures instead of skipping
  them: `node scripts/validate.mjs` plus `npm run typecheck` and `npm test` when a
  `package.json` defines them.
- **Conventional commits only**, lowercase, imperative, scoped where useful:
  `chore:`, `feat:`, `docs:`, `test:`, `fix:`, `refactor:`. Example:
  `feat(prototype): add touch joystick with dead zone`.
- **Small, single-purpose commits.** Do not mix docs and logic in one commit.
- **Push only when instructed.** Never force-push, never rewrite shared history, never
  commit build artifacts or `node_modules`.
- **Never delete or rewrite another contributor's work** to make a check pass.

## 5. Definition of done

A task is done when: the change is committed (or staged and reported), `node
scripts/validate.mjs` passes, affected typecheck/tests pass, mobile viewport requirements
above are satisfied, and any new config is versioned and documented.

## 6. Repository map

| Path | Purpose |
| --- | --- |
| `docs/rules-and-rubric.md` | Competition rules, disqualification triggers, judging weights |
| `docs/gdd-template.md` | Game Design Document template (copy to `docs/gdd.md` once locked) |
| `prompts/horizon-studio/PROMPT_TEMPLATE.md` | Spec → Horizon Create / Studio prompt translation |
| `configs/` | Versioned balance/economy JSON + schemas |
| `prototype/` | 1:1 mobile-viewport playable prototype |
| `qa/PLAYTEST_CHECKLIST.md` | Pre-submission mobile playtest checklist |
| `scripts/validate.mjs` | Dependency-free JSON + Markdown gate used locally and in CI |
