# Mobile Playtest Checklist

Run this on a **real phone browser** (iOS Safari and Chrome Android, plus the installed PWA)
before every release hand-off, and a final time before publishing. Tick each box with a build
hash and tester name; anything unticked is a release blocker.

Build: `__________`  Tester: `__________`  Date: `__________`
Orientation tested: ☐ portrait (390x844) ☐ landscape (844x390)
Client tested: ☐ iOS Safari ☐ Chrome Android ☐ installed PWA

## 1. Input and responsiveness

- [ ] Every interactive element is ≥ 44x44 px with ≥ 8px spacing.
- [ ] All controls are reachable with one thumb; no control sits under a notch or gesture bar.
- [ ] Tap, swipe, and drag all register on the first attempt (10/10 trials).
- [ ] Visible response to input within 100ms; no dropped inputs during rapid tapping.
- [ ] Multi-touch does not produce stuck, double, or phantom inputs.
- [ ] Backgrounding and returning resumes cleanly with no stuck state.
- [ ] Incoming call/system dialog mid-run does not corrupt the session.
- [ ] No hover-only or keyboard-only affordances are required anywhere.
- [ ] Orientation change (if supported) preserves progress and re-lays out the HUD.

## 2. State transitions

- [ ] Title/menu → play → resolve → retry → menu all work with no dead ends.
- [ ] Restart from a fail state takes ≤ 2s and never shows a blank screen.
- [ ] Pause/resume restores exactly the pre-pause state.
- [ ] Progress is not lost on retry, and reset actually resets.
- [ ] No state is reachable twice or skipped (log every transition during the run).
- [ ] Rapid double-tap on a transition button cannot double-apply rewards or skip a screen.

## 3. Core-loop completion

- [ ] The full loop completes in ≤ 30s and is repeatable without a reload.
- [ ] The player always knows what to do next within 3s of a state change.
- [ ] Win and loss are both reachable and clearly distinguished.
- [ ] The reward beat reads instantly (no text wall, no unexplained numbers).
- [ ] Difficulty ramp matches `configs/` values; the tunables used are recorded.
- [ ] A first-time player can finish loop 1 without verbal instructions.
- [ ] The loop still holds up on loop 5 and loop 20 (no degenerate strategy).

## 4. Progression

- [ ] First upgrade/unlock is reachable inside the first 2 minutes.
- [ ] Returning-player reason to come back is visible on the first screen.
- [ ] No dead end: a losing player can always make progress.
- [ ] Economy numbers on screen match `configs/` after any balance change.

## 5. UI and readability

- [ ] Body text ≥ 14px, primary labels ≥ 16px, all English, no placeholder copy.
- [ ] WCAG AA contrast: 4.5:1 body text, 3:1 large text and UI boundaries.
- [ ] Nothing overlaps, clips, or requires scrolling at either test viewport.
- [ ] Score/state is readable while the action is moving (high-motion check).
- [ ] Color is never the only signal (icon, label, or shape also carries the meaning).
- [ ] Safe-area insets respected: HUD stays clear of notches and gesture zones.

## 6. Audio and haptics

- [ ] Every meaningful action has audible feedback within 100ms.
- [ ] No audio clipping, silence gaps, or looping artifacts over a 3-minute run.
- [ ] Mute respects the system volume/silent switch and persists across restarts.
- [ ] Haptics (if used) are subtle, optional, and never fire during menus.
- [ ] All audio is original or license-free; sources recorded in the GDD asset table.
- [ ] Reduced-motion / reduced-flash option behaves as described.

## 7. Edge cases and robustness

- [ ] 5-minute continuous run: no memory growth, no frame-time spikes above budget.
- [ ] Low-battery / thermal-throttled device still keeps the loop playable.
- [ ] Airplane mode and no-network runs behave identically (no backend dependencies).
- [ ] First launch with empty save state works; corrupted save recovers to a clean start.
- [ ] Clock/timezone changes do not break timers or daily logic.
- [ ] Screen-off/screen-on mid-run does not pause audio or duplicate entities.
- [ ] Rapid menu spam, back-button spam, and mid-transition taps do not desync state.

## 8. Install and offline delivery

- [ ] The site loads from a clean cache on both browsers with no console errors.
- [ ] Asset paths work under a repository subpath (GitHub Pages) and at an itch.io root.
- [ ] The PWA installs, launches standalone, and has a working offline shell after first load.
- [ ] A version bump updates the service worker/cache without serving stale assets forever.
- [ ] The deployed link matches the tested build hash.

## 9. Compliance (blocking)

- [ ] All assets are original or properly licensed and logged in the GDD provenance table.
- [ ] No third-party IP, trademarks, or recognisable licensed characters.
- [ ] The GDD describes exactly what this build does — no aspirational claims.
- [ ] Content freeze respected: only critical fixes since the freeze date.
- [ ] Submission package (build link, description) matches this tested build.

## Sign-off

- Tester: `__________`  Result: ☐ PASS ☐ FAIL
- Open blockers: `__________`
- Build hash submitted: `__________`
