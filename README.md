# Copper Vale

[Play Copper Vale](https://animii.github.io/copper-vale/) on a computer, tablet or phone.

A side-on mining settlement game with fully destructible ground. The whole game is one file, so you can also download `index.html` and play offline.

The earlier version, [Skybound](https://animii.github.io/copper-vale/skybound/), is still playable. Saves you made there still load there.

Inspired by the Clonk series. All art, sound and code here are original.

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
| `70_ui` | sound, input, menus |
| `80_main` | drawing, camera, main loop, saves |

Tests need Python and Playwright: `python tests/tutorial.py` plays the tutorial with real key presses, `tests/feel.py` measures movement, `tests/skills.py`, `tests/systems.py`, `tests/bots.py`, `tests/mobile.py` and `tests/flow.py` cover the rest.
