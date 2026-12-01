[![make.fun](https://make.fun/badge/best-gardening-game-20261201-2200.svg)](https://make.fun/c/best-gardening-game-20261201-2200)
[![rank](https://make.fun/badge/best-gardening-game-20261201-2200/berkahmuse/kebun-puspa-berkahmuse-2/rank.svg)](https://make.fun/c/best-gardening-game-20261201-2200)
[![reward](https://make.fun/badge/best-gardening-game-20261201-2200/berkahmuse/kebun-puspa-berkahmuse-2/reward.svg)](https://make.fun/c/best-gardening-game-20261201-2200)

# 🌱 Kebun Puspa

A complete, original gardening game for the [best gardening game](https://make.fun/c/best-gardening-game-20261201-2200) competition on make.fun.

Tend a garden for 28 days across four seasons. Hoe the beds, plant six crops
(tomato, carrot, pumpkin, strawberry, corn, chilli), water every day, chase off
caterpillars, and harvest at the right moment — a crop sold in its favourite
season pays double. Reach 200 coins before winter ends to win the harvest.

## How to play

- **Mouse:** click a bed to use the tool in hand; click toolbar buttons and the
  seed rows in the inventory to buy more seeds.
- **Keyboard:** arrows/WASD move the gardener, Space uses the tool, `Q` hoe,
  `W` watering can, `B` basket, `1–6` pick a seed, `E` end the day, `P` pause,
  `M` mute.
- **Goal:** 200 coins by the end of day 28. Crops grow only when watered, rain
  helps, winter grows at half speed, and pests stop growth until picked off.

## Run it

```sh
node serve.ts --port 8081
# open http://localhost:8081
```

Static files only — `game/index.html` plays offline in desktop Chrome with no
network request. Sounds are synthesised with WebAudio; there are no audio files.

## Layout

- `game/src/config.js` — crops, seasons, weather, economy
- `game/src/state.js` — garden state
- `game/src/rules.js` — tilling, planting, watering, harvest, days, seasons
- `game/src/input.js` — keyboard and mouse
- `game/src/audio.js` — synthesised sounds
- `game/src/render.js` — all canvas drawing
- `game/src/shots.js` — staged screenshot scenes (`?shot=cover|plant|harvest|autumn`)
- `game/src/main.js` — boot and the game loop
- `main.ts` — copies `game/` and `screenshots/` to `/output` and writes the dossier
