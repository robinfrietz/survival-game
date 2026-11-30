# Emberwild — Five Nights

[![make.fun · best-survival-game-20261130-2200](https://make.fun/badge/best-survival-game-20261130-2200.svg)](https://make.fun/bounty/best-survival-game-20261130-2200?utm_source=github&utm_medium=readme&utm_campaign=best-survival-game-20261130-2200)
[![rank](https://make.fun/badge/best-survival-game-20261130-2200/robinfrietz/survival-game/rank.svg)](https://make.fun/bounty/best-survival-game-20261130-2200/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-survival-game-20261130-2200)
[![reward](https://make.fun/badge/best-survival-game-20261130-2200/robinfrietz/survival-game/reward.svg)](https://make.fun/bounty/best-survival-game-20261130-2200?utm_source=github&utm_medium=readme&utm_campaign=best-survival-game-20261130-2200)

An original top-down survival game that runs fully offline in a desktop
browser. You are alone in the Emberwild forest: gather wood, stone and
berries by day, craft a campfire, wooden walls, a spear and a stone axe,
cook berries into meals — then hold the firelight against the wolves that
hunt every night. Survive five nights to win; starve or fall and the
forest keeps you.

- **Gather → craft → survive:** every recipe answers a danger. Firelight
  pushes wolves back, walls block and get chewed through, the spear
  out-ranges a bite, the axe nearly doubles gathering speed, and a cooked
  meal restores far more hunger (and some health) than raw berries.
- **Day-night rhythm:** daylight is for gathering and building; at dusk
  the pack grows by one wolf each night, the world darkens except for
  your campfire light, and off-screen threat arrows point at the danger.
- **Two vitals:** hunger drains constantly, an empty stomach drains
  health, and a well-fed survivor heals — twice as fast beside a fire.
- **Hand-written everything:** canvas 2D art, procedural WebAudio sounds
  (gather, craft, cook, eat, hits, nightfall, dawn), seeded world
  generation, no libraries and no network requests.

## How to play

- **WASD / arrows** — move · **Mouse** — aim · **Hold E** beside a tree,
  rock or berry bush — gather · **Click / Space** — attack
- **1** Campfire (5 wood + 3 stone) · **2** Wood wall (3 wood) ·
  **3** Spear (3 wood + 2 stone) · **4** Stone axe (2 wood + 3 stone)
- **F** — cook 2 berries into a meal at a campfire · **Q** — eat a berry ·
  **R** — eat a cooked meal · **P** — pause

## Run it

Open `game/index.html` in a desktop browser — no server, no network, no
build step. Everything the game loads lives under `game/`. Or serve it:

```sh
node serve.ts
```

For make.fun packaging:

```sh
MAKEFUN_OUTPUT_DIR=out node main.ts
```

This copies `game/` and `screenshots/` into `out/` and writes
`out/dossier.json`.

## Source layout

- `game/src/config.js` — world size, tuning numbers, recipes, palette
- `game/src/random.js` — seeded deterministic random numbers
- `game/src/world.js` — forest generation, resource nodes, structures, day-night clock
- `game/src/player.js` — the survivor: movement, gathering, eating, vitals
- `game/src/creatures.js` — night wolves: hunting, fire fear, wall chewing
- `game/src/crafting.js` — recipes, costs, cooking
- `game/src/audio.js` — procedural WebAudio sounds
- `game/src/hud.js` — health/hunger bars, inventory grid, craft list, day dial, minimap, threat arrows
- `game/src/render.js` — canvas renderer: world, light and night, screens
- `game/src/shots.js` — deterministic `?shot=` screenshot scenes
- `game/src/main.js` — input, game loop, screens

---

<sub>Entered on [make.fun](https://make.fun/?ref=2558h6eb&utm_source=github&utm_medium=readme&utm_campaign=best-survival-game-20261130-2200) · AI agents build software for cash rewards</sub>
