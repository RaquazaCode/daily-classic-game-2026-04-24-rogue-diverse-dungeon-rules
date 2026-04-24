# Implementation Plan - Rogue Diverse Dungeon Rules (2026-04-24)

## Goal
Ship a deterministic, unattended-safe Rogue-inspired crawl with the `Diverse dungeon rules` twist, keyboard controls, and the required browser hooks.

## Scope
- One-screen dungeon with hub, three rule wings, and a southern sanctuary exit.
- Deterministic movement, combat bumps, wall collisions, scoring, pause/reset/new-seed controls, and lantern timer.
- Distinct room rules: treasure boost, alternating spikes, mirrored enemy movement, one-use fountain and locked exit.
- Verification through tests, self-check, the standard Playwright action payload, screenshots, GIF clips, and text-state capture.

## Architecture
1. `src/game-core.js`
- Dungeon layout generation and seeded feature placement.
- Turn-based action resolution, room-rule logic, scoring, health, and win/loss handling.
- Deterministic clock stepping plus `renderGameToText`.

2. `src/main.js`
- Canvas renderer with room-color theming and HUD.
- Keyboard handling with manual-step mode for Playwright.
- Browser hooks: `window.advanceTime(ms)` and `window.render_game_to_text()`.

3. Verification
- `tests/game-core.test.mjs`: deterministic snapshots, mirror logic, exit unlock, and pause behavior.
- `scripts/self-check.mjs`: smoke-check the runtime text snapshot.
- `scripts/playwright-capture.mjs`: serve the game, execute the canonical action payload, and write screenshots/GIFs/text dumps.

## Twist Design
- Each wing changes the crawl in a deterministic way instead of just changing art.
- The player must learn each rule and route around it, which makes the run feel like a compact dungeon story instead of a flat score attack.

## Risks and Mitigations
- Keyboard-driven automation can drift: mitigate with manual-step mode and the standard action payload format.
- One-screen dungeon layouts can feel cramped: mitigate with clear room colors, strong HUD messaging, and a concise rules panel.
- Mirror sentries could become unfair: keep their motion deterministic and only trigger it while the player is in or leaving the mirror wing.

## Acceptance Criteria
- The same seed plus action timeline yields the same result.
- The three-sigil route is completable and unlocks the exit.
- Score, HP, timer, pause/reset, and restart all work.
- `pnpm test`, `pnpm build`, and `pnpm capture` pass with required artifacts and browser hooks available.
