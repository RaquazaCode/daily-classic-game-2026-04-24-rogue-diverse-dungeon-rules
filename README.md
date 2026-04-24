# daily-classic-game-2026-04-24-rogue-diverse-dungeon-rules

<div align="center">
  <h3>Deterministic Rogue-inspired dungeon crawl with four room rules and a one-screen escape route.</h3>
  <p>Harvest three sigils, read each wing's rule, and reach the southern stairs before the lantern burns out.</p>
</div>

<div align="center">
  <img src="./artifacts/playwright/screen-start.png" alt="Rogue diverse dungeon rules title screen" width="48%" />
  <img src="./artifacts/playwright/screen-final.png" alt="Rogue diverse dungeon rules victory screen" width="48%" />
</div>

## Quick Start
- `pnpm install`
- `pnpm dev`
- Open `http://127.0.0.1:4173`

## How To Play
- Press `Enter` to start the crawl.
- Move with `WASD` or the arrow keys.
- Press `Space` to wait one turn and let room rules change around you.
- Collect the vault, trap, and mirror sigils, then escape through the southern stairs.

## Rules
- The dungeon is deterministic for a given seed and action timeline.
- Bumping a wall still spends a turn and advances room hazards.
- Trap-hall spikes fire on alternating turns, and echo sentries copy your movement inside the mirror wing.
- The sanctuary fountain heals only once, and the exit stays locked until all three sigils are claimed.

## Scoring
- Each sigil is worth a flat score bonus.
- Vault treasure pays a higher bonus than any other pickup.
- Defeating an echo sentry awards combat score.
- Escaping adds a finish bonus based on remaining lantern time and health.

## Twist
- **Diverse Dungeon Rules**: each branch changes the crawl in a different deterministic way.
- The vault boosts treasure value, the trap hall alternates spike timing, the echo gallery mirrors your steps, and the sanctuary offers a single recovery window before the exit.

## Verification
- `pnpm test`
- `pnpm build`
- `pnpm capture`
- Browser hooks:
  - `window.advanceTime(ms)`
  - `window.render_game_to_text()`

## Project Layout
- `src/` game loop, rendering, and deterministic rules engine
- `tests/` simulation and rules coverage
- `scripts/` build, self-check, and Playwright capture pipeline
- `docs/plans/` implementation notes and Playwright action payloads
- `artifacts/playwright/` screenshots, GIF clips, and text state dumps

## GIF Captures
- `clip-01-vault-heist.gif` - opening route into the treasure wing
- `clip-02-spike-timing.gif` - trap-hall timing and sigil recovery
- `clip-03-echo-exit.gif` - mirror-wing escape into the unlocked stairs
