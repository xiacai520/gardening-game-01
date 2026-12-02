# Bloom & Grow 🌱

[![make.fun](https://make.fun/badge/best-gardening-game-20261201-2200.svg)](https://make.fun/c/best-gardening-game-20261201-2200)
[![rank](https://make.fun/badge/best-gardening-game-20261201-2200/xiacai520/gardening-game-01/rank.svg)](https://make.fun/c/best-gardening-game-20261201-2200)
[![reward](https://make.fun/badge/best-gardening-game-20261201-2200/xiacai520/gardening-game-01/reward.svg)](https://make.fun/c/best-gardening-game-20261201-2200)

A complete, original gardening game for the [make.fun best gardening game bounty](https://make.fun/c/best-gardening-game-20261201-2200). Plant seeds, water them, fight aphids and weeds, and sell your harvest across four seasons — 28 days to grow the richest garden you can.

## How to play

You inherit a 48-bed garden and 60 coins. Each day lasts 75 seconds (or press **N** to end the day early).

1. **Pick a seed** from the seed shelf (left), click an empty bed to plant it. Every crop costs coins and ripens on its own schedule.
2. **Water it** — pick the watering can (**Q**) and click the bed. A plant only grows on days it was watered. A thirsty plant wilts, and a wilted plant left dry dies.
3. **Mind the season** — each crop has a favourite season: it grows 1.5× faster and sells for 25% more there. Plant for the season, not just for the price tag.
4. **Deal with trouble** — aphids appear from day 3 (click them, or use bug spray **E**), weeds sprout on empty beds (click to pull), dead plants need the shovel (**X**).
5. **Harvest and sell** — click a glowing ready crop to put it in your basket, then **Sell All (S)**. Spend the coins on a sprinkler (auto-waters every bed each morning, 60🪙) or fertilizer (instant growth, 25🪙).
6. **Refill at the well** — the can holds 20 water; click the well or press **F** to refill, free.

After day 28 the year ends and your score is tallied: coins earned + 15 per harvest + 50 per level. Level up every 5 harvests.

### Crops

| Crop | Cost | Days to ripen | Sells for | Loves |
| --- | --- | --- | --- | --- |
| 🥕 Carrot | 4🪙 | 2 | 9🪙 | Winter |
| 🌻 Sunflower | 6🪙 | 2 | 12🪙 | Summer |
| 🍅 Tomato | 8🪙 | 3 | 18🪙 | Spring |
| 🍓 Strawberry | 12🪙 | 4 | 30🪙 | Spring |
| 🎃 Pumpkin | 15🪙 | 5 | 40🪙 | Autumn |

## Controls

| Input | Action |
| --- | --- |
| Mouse click | Plant / water / harvest / clear — context-sensitive |
| `1`–`5` | Select a seed |
| `Q` | Watering can |
| `E` | Bug spray |
| `X` | Shovel |
| `F` | Fertilizer (or refill water when out of fertilizer) |
| `N` / `Space` | End the day |
| `S` | Sell all harvested crops |
| `P` / `Esc` | Pause |
| `M` | Mute / unmute |
| `R` | Play again (on the score screen) |
| `Enter` | Start (on the title screen) |

## Running it

```sh
node serve.ts        # serves game/ at http://localhost:8080
```

Open `game/index.html` in a desktop browser (or the address above). No build step, no network requests, no external assets — every sound is synthesized with WebAudio and every plant is drawn in code. Replays are reproducible: the garden's randomness is seeded (`?seed=1`, `?shot=start|water|harvest|end` stages deterministic scenes).

## Structure

- `game/index.html` — the page and canvas
- `game/src/config.js` — layout, tuning, crop catalogue, seasons
- `game/src/random.js` — seeded deterministic RNG
- `game/src/world.js` — the simulation: plots, days, seasons, pests, economy
- `game/src/render.js` — all canvas drawing: beds, plants, HUD, calendar, overlays
- `game/src/input.js` — mouse and keyboard input
- `game/src/audio.js` — synthesized sound effects and music (WebAudio, no files)
- `game/src/shots.js` — deterministic screenshot scenes and the scripted play test
- `game/src/main.js` — game loop and boot
- `main.ts` — the hand-in program (writes `game/`, `screenshots/`, `dossier.json` to `/output`)
- `serve.ts` — tiny local static server

## License

MIT — see [LICENSE](LICENSE).
