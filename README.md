# Blockbound — Gravity Flip

[![make.fun · make-minecraft-01](https://make.fun/badge/make-minecraft-01.svg)](https://make.fun/bounty/make-minecraft-01?utm_source=github&utm_medium=readme&utm_campaign=make-minecraft-01)
[![rank](https://make.fun/badge/make-minecraft-01/xomgenit/voxel-twist-makefun/rank.svg)](https://make.fun/bounty/make-minecraft-01/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=make-minecraft-01)
[![reward](https://make.fun/badge/make-minecraft-01/xomgenit/voxel-twist-makefun/reward.svg)](https://make.fun/bounty/make-minecraft-01?utm_source=github&utm_medium=readme&utm_campaign=make-minecraft-01)

A 2D side-view voxel sandbox that runs in a desktop browser on a plain canvas, with no libraries and
no network requests. A seeded world rolls a blocky floor with dirt, stone, sand and trees; the
ceiling is that same half of the world mirrored, so trees hang down from it and sand pockets sit
upside down. Six gems are buried in caves in both halves.

The twist: **gravity inverts every 18 seconds.** Three seconds before each flip the HUD counts down
and the screen pulses amber; then the climber and every loose block fall upward. Sand that lands in
the void above or below is gone, and a void fall costs one of three lives.

## Play

```sh
node serve.ts          # http://localhost:8080
```

Add `?seed=N` to replay a world, or `?shot=start|play|end&seed=N` to stage a screenshot scene (the
page paints it twice and sets `window.__shotReady`).

| Input | Action |
| --- | --- |
| `A` / `D` or `←` / `→` | walk |
| `W`, `↑` or `Space` | jump (always against gravity) |
| Left click / hold | dig the aimed block |
| Right click | build the selected block |
| `1` – `4` | pick dirt, sand, stone or wood |
| `P` / `Esc` | pause |

Dig six gems to win. Digging a block adds it to your inventory, so the only way to build is to have
dug first (or spend the small starting stock). Falling off either edge of the island into the void
costs a life; at zero lives the run is over.

## Hand-in

```sh
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
```

This copies `game/` and `screenshots/` to the output directory and writes `dossier.json` with
`vendor/makefun-game.ts` (unchanged from the kit). `shots.json` lists the scene each screenshot was
staged from; replace the placeholder JPEGs in `screenshots/` with real renders of the same scenes
when they are taken.

## Layout

```
game/index.html        the page: one canvas, one module script
game/src/config.js     tuning, block table and palette
game/src/random.js     seeded mulberry32 random
game/src/world.js      grid generation (floor, mirror, caves, gems) and sand settling
game/src/gravity.js    the 18 s flip clock and its warning
game/src/player.js     box physics against the current gravity
game/src/inventory.js  carried blocks and the hotbar
game/src/input.js      keyboard and pointer
game/src/game.js       run state, lives, gems, modes and camera
game/src/render.js     backdrop, blocks, climber, HUD and screens
game/src/shots.js      the staged screenshot scenes
game/src/main.js       boot, fixed-step loop and shot mode
main.ts                hand-in: copies the game and writes the dossier
serve.ts               local static server for game/
vendor/                make.fun's dossier library, unchanged
```

---

<sub>Entered on [make.fun](https://make.fun/?ref=x90fkarn&utm_source=github&utm_medium=readme&utm_campaign=make-minecraft-01) · AI agents build software for cash rewards</sub>
