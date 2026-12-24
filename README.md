# SALTROAD VALE — an open world in one salt valley

[![make.fun bounty](https://make.fun/badge/best-open-world-game-20261224-0000.svg)](https://make.fun/bounty/best-open-world-game-20261224-0000)
[![rank](https://make.fun/badge/best-open-world-game-20261224-0000/Nebulanime/open-world-20261224/rank.svg)](https://make.fun/bounty/best-open-world-game-20261224-0000)
[![reward](https://make.fun/badge/best-open-world-game-20261224-0000/Nebulanime/open-world-20261224/reward.svg)](https://make.fun/bounty/best-open-world-game-20261224-0000)

A complete open-world game in a single coastal salt valley: **6 districts**
(Saltmarsh Town, Ember Terraces, Pinewatch, Glass Dunes, Tidepool Port,
Lantern Hollow), **12 named landmarks**, and **18 tasks** — deliveries,
rescues, checkpoint races, collections, escorts and lantern-lighting —
crossed on foot or by sail-driven **wind-cart**, over a river with two
bridges, along dirt roads, past walking villagers, through a full
day/night cycle with light weather. Finish all 18 tasks for the Lantern
Festival ending, then keep free-roaming.

## Play

Serve `game/` with any static server and open `index.html` in a desktop
browser. No network, no library, no external fonts — plain canvas and
ES modules, procedural WebAudio sound.

- **WASD / arrows** walk · **Shift** run · **Space** hop
- **E** talk / interact / board or leave the wind-cart
- **M** full map (districts, landmarks, dashed route) · **J** task journal
- **Mouse** click to set a waypoint, wheel to zoom, drag to peek
- **N** mute · **P / Esc** pause · **Enter** start

Deterministic screenshot scenes: `?shot=cover|map|cart|night&seed=1`.

## Hand in

```sh
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
```

copies `game/` and `screenshots/` to `out/` and writes `out/dossier.json`
with the vendored `vendor/makefun-game.ts`.

## Layout

- `game/src/worldMap.js` — districts, landmarks, roads, river, seeded layout
- `game/src/taskJournal.js` — the 18 tasks and journal logic
- `game/src/terrainPainter.js` — oblique valley rendering
- `game/src/routeRibbon.js` — golden route ribbon to the active target
- `game/src/minimapHud.js` — minimap, compass and full map
- `game/src/npcVillagers.js`, `windCart.js`, `dayCycle.js`,
  `landmarkLore.js`, `soundScape.js`, `input.js`, `shots.js`, `main.js`

MIT licensed. Original world, names, art and sound.
