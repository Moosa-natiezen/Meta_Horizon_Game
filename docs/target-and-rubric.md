# Open Mobile-Web Game — Target and Rubric

Working reference for building and submitting a **mobile-first HTML5 Canvas / PWA game** to
GitHub Pages, itch.io, or any open game jam. No invite-only platform, no account-gated
distribution, no proprietary build tools.

> **Source of truth**: the specific game jam's published rules, if we enter one. If this page
> and those rules disagree, the jam's rules win. Re-read them the day we submit.

## Snapshot

| Item | Detail |
| --- | --- |
| Distribution | GitHub Pages, itch.io, any static host, installable PWA |
| Audience | Anyone with the link — no account, no membership, no region lock |
| Form factor | Mobile browser first: 390x844 portrait, 844x390 landscape |
| What is judged | The playable build itself (plus the jam's written description requirements) |
| Frame budget | 60fps on a mid-range phone (under 16.6ms per frame) |
| Offline behavior | Static bundle loads after first visit and stays playable offline |
| Language | English-only UI and submission text |

## Universal jam quality benchmarks

These hold for a public game jam entry and for mobile-web quality independently of genre.

1. **Public and playable through one link.** No sign-in, no install step required to try it;
   an optional PWA install enhances but never gates play.
2. **Loads clean on a phone browser** (iOS Safari and Chrome Android) with no console
   errors, no blank screen, and no "rotate your device" dead end.
3. **A readable loop from the first screen.** A new player knows what to do within 3s and
   completes the core loop without verbal instructions.
4. **No dead states.** Every state is reachable and escapable; retry from a fail state in
   ≤2s; backgrounding and returning resumes cleanly.
5. **Touch-first input.** Everything works one-handed with 44x44 targets and visible
   feedback within 100ms; no hover-only or keyboard-only paths.
6. **WCAG AA readability.** 4.5:1 body contrast, 14px minimum body text, no color-only
   meaning, safe-area-aware HUD.
7. **Honest assets.** Original or properly licensed assets only, logged in the GDD
   provenance table; no third-party IP, no copied builds.
8. **Fit for the frame budget.** Stable 60fps on a mid-range phone; no unbounded particles,
   no per-frame allocations, no unpooled hot-path objects.
9. **Stays published and playable through judging.** The deployed link and its static
   assets remain reachable until the jam's results are announced.

## Judging weights

| Criterion | Weight | What reviewers ask | What it means for the build |
| --- | --- | --- | --- |
| **Engagement** | 30% | Is it compelling? Would a player keep going and want to return? | A reason to play session 2, not just a clever first minute. |
| **Playability & Controls** | 25% | Does it work on a phone? Does every touch land and the loop complete? | No dead states, no crashes, retry in ≤2s, one-handed play. |
| **Core Loop Depth** | 20% | Is the loop clear, coherent, and worth repeating? | One readable action → feedback → reward cycle, under 30s. |
| **Visual & Audio Polish** | 15% | Does it look, sound, and feel finished? | Cohesive original visuals and audio, a HUD that reads small. |
| **Originality** | 10% | Is it a fresh, creative take? | A distinct twist, not a clone. |

Weights sum to 100%. Engagement and Playability are 55% of the score — a small, tight,
reliable game beats an ambitious, fragile one.

## How this repo enforces it

- Original assets only → `AGENTS.md` §2 and the GDD provenance table; every asset is logged.
- Mobile-web playability → `AGENTS.md` §1 viewport, touch-target and contrast rules, checked
  with `qa/PLAYTEST_CHECKLIST.md` and the harness in `prototype/`.
- Loop quality → GDD §3 requires a timed 30-second loop before any build work starts.
- Polish → `prompts/game-dev/PROMPT_TEMPLATE.md` blocks 4 and 5, reviewed against the
  checklist.
- Frame budget and pooling → `prototype/src/core/` primitives, covered by `npm --prefix
  prototype test`.
- Freeze and post-deadline lock → recorded in the GDD header; no commits that would require
  redeploying after the deadline.

## Timeline guardrails

| Milestone | Rule |
| --- | --- |
| Concept locked | GDD §1–§3 complete; genre chosen in the brainstorming session |
| Content freeze | No new features or assets after this date; fixes only |
| Release | Build passes `node scripts/validate.mjs`, `npm --prefix prototype test`, and `npm --prefix prototype run build` |
| Post-deadline | **Frozen.** No updates or redeploys until the jam's results are announced |
