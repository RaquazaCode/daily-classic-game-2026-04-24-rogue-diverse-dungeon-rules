# Design - Rogue Diverse Dungeon Rules

## Core Idea
Build a compact Rogue-inspired crawl where the whole dungeon fits on one screen. The player explores three themed wings, learns each wing's deterministic rule, collects one sigil per wing, then escapes through the southern stairs.

## Twist
`Diverse dungeon rules`: each branch changes the loop in a different way instead of reskinning the same movement puzzle.

- Vault wing: treasure payouts are boosted.
- Trap hall: spike tiles punish the wrong turn timing.
- Echo gallery: sentries mirror the player's movement.
- Sanctuary: a one-use fountain stabilizes the final run to the exit.

## MVP Loop
1. Start in the central hub.
2. Route into a wing and resolve its local rule.
3. Grab the sigil and optional score pickups.
4. Return to the hub and repeat until all three sigils are collected.
5. Heal in the sanctuary if needed, unlock the stairs, and escape.

## Controls
- `Enter` start
- `WASD` / arrow keys move
- `Space` wait
- `P` pause/resume
- `R` reset current seed
- `N` start a fresh seeded run

## Determinism and Hooks
- Fixed-step simulation with deterministic action resolution.
- `window.advanceTime(ms)` steps the game without relying on wall-clock timing.
- `window.render_game_to_text()` returns a concise JSON snapshot for verification and scripted play.
