# Copper Vale

[Play Copper Vale](https://animii.github.io/copper-vale/) on a computer, tablet or phone.

A side-on mining settlement game with fully destructible ground. The whole game is one file, so you can also download `index.html` and play offline.

The earlier version, [Skybound](https://animii.github.io/copper-vale/skybound/), is still playable. Saves you made there still load there.

Inspired by the Clonk series. All art and code here are original. Recorded sounds are generated with ElevenLabs.

## Rules

- **Classic** keeps close to the originals: two items per miner, everything by hand, no map.
- **Plus** adds crew orders, dark tunnels, cave-ins, firedamp, grapples, digging moles, aimed throws, a map and three to five item slots. Charges can be drilled into the ore, and haulers ride the lift, fill the lorry on a deep level and bring it home.

## Working on it

`src/` holds the parts in load order. `node build.mjs` joins them into `index.html`.

| File | What is in it |
| --- | --- |
| `00_core` | helpers, materials, ground textures |
| `10_pix`, `15_buildart` | sprites, drawn by code |
| `20_land` | terrain, liquids, digging, blasting, map generation |
| `30_objects` | items, vehicles, trees, buildings, power, lift |
| `40_crew` | movement, throwing, building, everything a miner does |
| `50_life` | animals, weather, path finding, crew orders, bots |
| `60_scen` | scenarios, lessons, goals |
| `65_sound` | sound playback, and the old synthesized sounds |
| `70_ui` | input, menus |
| `80_main` | drawing, camera, main loop, saves |

### Sounds

`sounds/catalog.mjs` lists every sound: where it plays, the prompts, how loud it is. Each has five takes, A to E, in `sounds/takes`.

1. `node tools/sounds.mjs gen` makes missing takes with ElevenLabs. `gen dig 05C` makes those again. It needs ffmpeg and `ELEVENLABS_API_KEY`, or `ELEVENLABS_ENV_FILE` pointing to an env file with the key.
2. `node build.mjs` also writes `audition.html`. Open it to hear every take in a small scene of the real game. Keys: A to E play a take, Shift with the letter uses it, up and down change the sound, X turns all five down, O is the old sound, P plays all five in turn, M adds the other sounds.
3. Copy your choices there and run `node tools/sounds.mjs pick "01AC 05B"`. The takes go into `index.html`. With several takes the game never plays the same one twice in a row. A sound without a take keeps its old synthesized version.

`tests/audition.py` checks that every scene plays its sound with all five takes.

Tests need Python and Playwright: `python tests/tutorial.py` plays the tutorial with real key presses, `tests/feel.py` measures movement, `tests/skills.py`, `tests/systems.py`, `tests/bots.py`, `tests/mobile.py` and `tests/flow.py` cover the rest.
