# MHCP Game Build — Rules and Rubric

Working reference for the **Meta Horizon Creator Competition: Game Build**.
Verified against the competition site on **2026-12-01**.

> **Source of truth**: the [Official Rules](https://mhcp-game-build.devpost.com/rules) and the
> competition overview at <https://mhcp-game-build.devpost.com/>. If this page and the official
> rules disagree, the official rules win. Re-read them the day we submit.

## Snapshot

| Item | Detail |
| --- | --- |
| Competition window | Nov 23 – Dec 18, 2026 |
| Who can enter | MHCP members only, legal age, eligible country list |
| Build tools | Horizon Create or Horizon Studio |
| Task | Build and publish an original mobile game in one of five genres |
| Prize pool | Up to $1,000,000 across 38 winners ($75,000 per genre 1st place) |
| What to submit | Link to the published game + an English description on Devpost |
| Not required | Separate prototype build, design document, or build log |
| Judges evaluate | The published game itself, played on a phone |

## What must be built

1. An **original game** authored in Horizon Create or Horizon Studio.
2. **Published for the first time during the submission period** (Nov 23 – Dec 18, 2026).
3. **Distribution visibility set to Public**, free of charge, with sufficient access.
4. **Fully playable at submission** and playable on a mobile phone.
5. Content that is **original or properly rights-cleared**, and that **does not copy another
   person's game**.
6. One of the five genres, selected at submission:
   - Survival & Resource Management
   - Simulation & Management
   - Tower Defense & Strategy
   - Puzzle
   - 3D Platformer

Building on your own earlier **Game Design** entry, or a **non-winning Game Prototype** entry,
is allowed if the published game still meets every requirement above. A game that won a prize
in the Game Prototype competition — including rebuilt, continued, or expanded versions — is
**not eligible**.

## What must be submitted

- The URL to the **published game on Meta Horizon** (Public, loads, fully playable through
  that link).
- A description of the game with **all submission text in English**, plus every required
  Devpost field.
- The entry must stay available to the competition team and judges **until winners are
  announced**.

## Hard disqualification triggers

Treat each of these as a build-blocking defect, not a risk to weigh.

1. **Originality failure** — copied game, remixed or uncredited third-party assets, or assets
   we do not have rights to.
2. **Publishing outside the window** — the game (or a version of it) was public before the
   submission period, or it descends from a prize-winning Game Prototype entry.
3. **Post-submission edits** — after the submission period ends, updating, republishing,
   unpublishing, or making the game private before winners are announced. New work must stay
   unpublished.
4. **Not actually playable** through the submitted link — broken load, stuck state, or a core
   loop that cannot be completed.
5. **Access failure** — not Public, paywalled, region- or account-restricted.
6. **Missing or non-English submission text**, or incomplete Devpost fields.
7. **Ineligible entrant** — not an MHCP member, or residency outside the eligible list.
8. **Late submission.**

## Judging weights

| Criterion | Weight | What judges ask | What it means for the build |
| --- | --- | --- | --- |
| **Player Engagement** | 30% | Is it compelling? Would a player keep going and want to come back? | A reason to play session 2, not just a clever first minute. |
| **Playability** | 25% | Does it work? Does it respond, run cleanly, and complete the loop without breaking? | Every input lands, no dead states, no crashes, retry in ≤2s. |
| **Core Loop Design** | 20% | Is the loop clear, coherent, well-constructed? | One readable action → feedback → reward cycle, timed under 30s. |
| **Presentation & Polish** | 15% | Does it look, sound, and feel finished? Cohesive visuals, audio, UI, controls? | Consistent art and audio, HUD that reads on a small screen. |
| **Originality** | 10% | Is it a fresh, creative take within the chosen genre? | A distinct twist on the genre, not a clone. |

Weights sum to 100%. Engagement and Playability are 55% of the score — a small, tight,
reliable game beats an ambitious, fragile one.

**Special awards** (separate from genre prizes): Most Fun to Play, Most Innovative, Best Visual
Direction.

## How this repo enforces it

- Original assets only → `AGENTS.md` §2 and the GDD provenance table; every asset is logged.
- Mobile playability → `AGENTS.md` §1 viewport, touch-target and contrast rules, checked with
  `qa/PLAYTEST_CHECKLIST.md`.
- Loop quality → GDD §3 requires a timed 30-second loop before any build work starts.
- Polish → `prompts/horizon-studio/PROMPT_TEMPLATE.md` blocks 4 and 5, reviewed against the
  checklist.
- Freeze and post-submission lock → recorded in the GDD header; no commits that would require
  republishing after submission.

## Timeline guardrails

| Milestone | Rule |
| --- | --- |
| Concept locked | GDD §1–§3 complete; genre chosen from the five eligible options |
| Content freeze | No new features or assets after this date; fixes only |
| Submission (Dec 18) | Game public, playable, English description complete |
| Post-submission | **Frozen.** No updates, republishing, unpublishing, or visibility changes |
