# AGENTS.md — forge operating rules

This repository (codenamed **forge**) is an **open-access, mobile-first HTML5 Canvas / PWA
game forge**. The build is deployable to GitHub Pages, itch.io, or any open Devpost game
jam — no invite-only platform, no gatekeeping, no account-restricted distribution.

These rules are binding for every agent and human contributor. When a request conflicts with
this file, stop and ask instead of guessing.

> **No game concept is locked yet.** Until a genre is chosen in a brainstorming session and
> recorded in `docs/gdd.md`, build only foundations: docs, configs, prototype scaffolding,
> and CI. Do not add genre-specific mechanics, assets, or lore.

---

## 1. Mobile-first targets (non-negotiable)

The build ships to phones first. Every feature is reviewed on a phone-sized screen before
anything else.

- **Viewports**: test in **390x844** (portrait) and **844x390** (landscape). Nothing may be
  clipped, overlapped, or require scrolling in either orientation.
- **Touch targets**: interactive elements are **at least 44x44 CSS px**, with at least 8px
  spacing between adjacent targets. No hover-only affordances, no precision drags.
- **Readability**: body text at least 14px (16px preferred) with **WCAG AA contrast**
  (4.5:1 for body text, 3:1 for large text and UI boundaries). Never encode meaning in
  color alone — pair it with an icon, label, or shape.
- **Safe areas**: respect notches and rounded corners; keep HUD inside an 8px inset and
  away from the top and bottom 24px, where system gestures live.
- **Language**: **English-only UI text.** No lorem ipsum, no untranslated strings, no
  placeholder copy in anything that reaches a player.
- **Frame budget**: hold **60fps** on a mid-range phone — **under 16.6ms per frame**, no
  unbounded particle counts, no per-frame allocation in the update loop.
- **Offline-ready delivery**: the game ships as a **PWA / static bundle** that runs from a
  plain file host. Relative asset paths, no backend, no runtime environment variables, and
  the last build stays playable offline after first load.

## 2. Open-web compliance guardrails

- **Original assets and logic only.** No reused third-party art, audio, fonts, or code that
  we do not have rights to. Every asset is created for this project and its provenance is
  recorded in the GDD asset table.
- **No third-party IP.** No characters, names, logos, music, or "inspired by" homages to
  protected properties.
- **Genre-agnostic until locked.** Keep mechanics behind data-driven config (`configs/`) and
  isolated modules under `prototype/src/`. A genre decision should be a config and content
  change, not a rewrite. No speculative genre code before the GDD exists.
- **Release-freeze awareness.** Track the target publish date, jam deadline, and content
  freeze in the GDD header. After the freeze, only critical bug fixes and compliance fixes
  land — no new features, no rebalancing, no asset swaps. Never mark work "done" if it
  would require a post-freeze edit.
- **Truthful release notes.** Docs and the GDD describe what the build actually does. Do not
  claim features that are not implemented and playable in the published build.

## 3. Engineering standards

- **Zero bloat.** No backend servers, databases, Docker, Kubernetes, containers, cloud
  functions, or heavy external engines (Unity, Unreal, Godot, Three.js, Phaser) unless the
  user explicitly requests it. Record the rationale in the GDD's decisions section when such
  a dependency is approved.
- **Preferred stack**: clean TypeScript + HTML5 Canvas, Vite for the dev/build toolchain,
  and modular JSON configs for anything a designer would tune. The shipped output is a static
  bundle.
- **Core primitives stay deterministic**: explicit FSM with guarded transitions, debounced
  pointer/touch input, object pooling for per-frame objects, and a **seedable RNG** so QA can
  reproduce a run.
- **Configs are data, not code.** Every config file carries a `schemaVersion` (semver, e.g.
  `"1.0.0"`) matching the shape in `configs/schemas/`. Bump the major version on breaking
  changes, minor for additive fields.
- **No secrets, ever.** `.env*` is ignored; never commit keys, tokens, or personal data.
- **Naming**: `kebab-case` files and directories, `camelCase` for JSON keys, English
  identifiers.
- **Modular generation**: every mechanic, level, or feature must be expressible as a
  standalone spec in `prompts/game-dev/`, because the shipped build is generated and
  maintained as TypeScript modules.

## 4. Git discipline

- **Before every commit**, run the full local gate and fix failures instead of skipping them:
  `node scripts/validate.mjs`, then `npm --prefix prototype test` and
  `npm --prefix prototype run build`.
- **Conventional commits only**, lowercase, imperative, scoped where useful:
  `chore:`, `feat:`, `docs:`, `test:`, `fix:`, `refactor:`. Example:
  `feat(prototype): add touch joystick with dead zone`.
- **Small, single-purpose commits.** Do not mix docs and logic in one commit.
- **Push only when instructed.** Never force-push, never rewrite shared history, never
  commit build artifacts or `node_modules`.
- **Never delete or rewrite another contributor's work** to make a check pass.

## 5. Definition of done

A task is done when: the change is committed (or staged and reported),
`node scripts/validate.mjs` passes, `npm --prefix prototype test` and
`npm --prefix prototype run build` pass, the mobile-first targets above are satisfied, and
any new config is versioned and documented.

## 6. Repository map

| Path | Purpose |
| --- | --- |
| `docs/target-and-rubric.md` | Open game-jam and mobile-web quality benchmarks |
| `docs/gdd-template.md` | Game Design Document template (copy to `docs/gdd.md` once locked) |
| `prompts/game-dev/PROMPT_TEMPLATE.md` | Modular feature / level generation prompt template |
| `configs/` | Versioned balance/economy JSON + schemas |
| `prototype/` | Genre-agnostic mobile harness and reference build |
| `qa/PLAYTEST_CHECKLIST.md` | Pre-release mobile playtest checklist |
| `scripts/validate.mjs` | Dependency-free JSON + Markdown gate used locally and in CI |
