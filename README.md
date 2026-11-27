# Giblet's Great Escape — Outrun the Farmer, Dodge the Oven

[![make.fun](https://make.fun/badge/turkey-run-game-01.svg)](https://make.fun/c/turkey-run-game-01)
[![rank](https://make.fun/badge/turkey-run-game-01/noestine/makefun-turkey-run-game-01/rank.svg)](https://make.fun/c/turkey-run-game-01)
[![reward](https://make.fun/badge/turkey-run-game-01/noestine/makefun-turkey-run-game-01/reward.svg)](https://make.fun/c/turkey-run-game-01)

SPDX-License-Identifier: MIT

A Thanksgiving escape game for the make.fun bounty
`turkey-run-game-01`. Giblet the turkey runs for his life from Farmer
Bramwell on Thanksgiving morning at Hollowbrook Farm — through the
farmyard, the barn, and the kitchen — dodging falling carving knives,
flying knives, and a very hot oven, until he reaches the woods gate and
freedom.

## How to play

- **Run:** Giblet runs right on his own.
- **← / A** dawdle (Bramwell gains) · **→ / D** sprint (Bramwell falls back)
- **↑ / W / Space** jump the fences, pumpkins, and ovens
- **↓ / S** hide in a haystack while Bramwell searches
- **Shift / X** feather dash (2 charges, refilled by golden seeds)
- **P / Esc** pause · **M** mute · **R** restart

3 lives. A hit costs a heart **and** lets Bramwell catch up — if he
reaches you, you are caught. Reach the woods gate at 900 m to escape.
Corn is +10, a golden pumpkin seed is +50 and refills a dash. Best
score is kept in your browser.

## Run it

No build step, no network: every file is under `game/` and all sound is
synthesised with WebAudio.

```sh
node serve.ts
# open http://localhost:8080
```

Node 22 or later. Screenshots are staged deterministically with
`?shot=start|play|kitchen|end&seed=1` (see `shots.json`).

## Layout

- `game/index.html` — the game shell (canvas + pause/mute buttons)
- `game/src/config.js` — all tuning numbers and the autumn palette
- `game/src/random.js` — seeded PRNG (mulberry32)
- `game/src/world.js` — the rules: turkey, spawns, collisions, score, lives, stages, endings
- `game/src/farmer.js` — Bramwell's AI: chase, search, corner
- `game/src/stages.js` — Farmyard → Barn → Kitchen → Woods
- `game/src/input.js` — keyboard + mouse
- `game/src/audio.js` — synthesised WebAudio sounds and music
- `game/src/render.js` — all drawing: Giblet, Bramwell, farm, kitchen, HUD, panels
- `game/src/shots.js` — screenshot staging with a real-rules autopilot
- `game/src/main.js` — boot + fixed-step loop + screens
- `main.ts` — hands the game in (copies `game/` + `screenshots/`, writes `dossier.json`)
- `vendor/makefun-game.ts` — the kit's dossier library, unchanged

## License

MIT — see `LICENSE`.
