# Game Design Document — [Game Title]

| Field | Value |
| --- | --- |
| Working title | |
| Genre | |
| Platform | Mobile web — HTML5 Canvas / installable PWA |
| Distribution | GitHub Pages / itch.io / static host |
| One-line pitch | |
| Owner | |
| Concept locked | ☐ no ☐ yes (date: ) |
| Content freeze | |
| Target release / jam deadline | |
| Doc version | 0.1.0 |

> Copy this file to `docs/gdd.md` and fill it in during the brainstorming session. Keep it
> under two pages of real content — it is a decision record, not marketing.

---

## 1. Genre

- Primary genre (any genre; locked in the brainstorming session):
- Secondary influence (mechanic only, not IP):
- Why this genre fits a 60-second mobile session:
- Comparable references (describe mechanics, never copy assets):
- Explicitly out of scope:

## 2. Hook

- The one-sentence hook a player would repeat to a friend:
- The first 5 seconds: what the player sees, hears, and does:
- What makes it different from the obvious version of this genre:
- Failure mode to avoid (the thing that would make it generic):

## 3. 30-Second Core Loop

Describe the loop as a repeatable cycle, then time it.

| Beat | Player action | Game response | Target duration |
| --- | --- | --- | --- |
| 1. Anticipate | | | ~3s |
| 2. Act | | | ~10s |
| 3. Resolve | | | ~10s |
| 4. Reward | | | ~5s |
| 5. Re-engage | | | ~2s |

- Loop completes in ≤ 30s: ☐ yes ☐ no
- Skill expression (what a good player does better):
- Loss condition / fail state:
- Restart cost (time to next attempt): ≤ 2s ☐
- Tuning knobs (must match keys in `configs/`):

## 4. Progression / Retention Curve

- Session 1 (0–2 min) goal:
- Session 2 (day 1 return) reason to come back:
- Session 5 (week 1) goal:
- Unlock / upgrade table:

| Step | Requirement | Reward | Est. time to reach |
| --- | --- | --- | --- |
| | | | |

- Difficulty curve shape (e.g. stepped, ramped, sawtooth):
- Economy sinks and sources:
- Anti-frustration rule (what prevents a dead end):

## 5. Mobile Controls

- Control scheme (tap / swipe / drag / virtual stick / gyro):
- Thumb zones used: left ☐ right ☐ both ☐
- One-handed playable: ☐ yes ☐ no
- Touch target sizes (min 44x44 px):
- Input latency budget:
- Failure handling (missed taps, backgrounding, interrupted touches):
- Viewports verified: 390x844 ☐ 844x390 ☐
- Accessibility options (remappable zones, reduced motion, colorblind-safe cues):

## 6. Audio / Visual Direction

- Art style (original, producible as 2D canvas/vector assets):
- Palette (3–5 hex values) and contrast notes:
- Readability at 390x844: silhouette test result:
- Sound design: ambience / feedback / reward stings
- Music: original or licensed-free only — source:
- Haptics / vibration cues:
- Perf budget: draw calls, particle caps, texture sizes, <16.6ms frame:

## 7. Risks and Open Questions

| Risk | Impact | Mitigation | Owner |
| --- | --- | --- | --- |
| | | | |

## 8. Asset Provenance

| Asset | Type | Created by | Tool | Original? |
| --- | --- | --- | --- | --- |
| | | | | ☐ |

## 9. Scope Guard

- Must-have for release:
- Nice-to-have (cut first):
- Explicitly cut:
- Freeze rule: after the content-freeze date, only critical fixes land before the jam
  deadline.
