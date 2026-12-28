# Copper Vale

[Play Copper Vale](https://animii.github.io/copper-vale/) on a computer, tablet or phone.

A side-on mining settlement game with fully destructible ground. The whole game is one file, so you can also download `index.html` and play offline.

The earlier version, [Skybound](https://animii.github.io/copper-vale/skybound/), is still playable. Saves you made there still load there.

Inspired by the Clonk series. All art, sound and code here are original.

## Rules

- **Classic** keeps close to the originals: two items per miner, everything by hand, no map.
- **Plus** adds crew orders, dark tunnels, cave-ins, firedamp, grapples, digging moles, aimed throws, a map and three to five item slots. Charges can be drilled into the ore, and haulers ride the lift, fill the lorry on a deep level and bring it home. A blasting box fires every charge you wired to it at once, and chutes slide ore down to a lorry.

## Deep Claim

A Plus game about one deep mine, twice as deep as the other maps and new every time. It has five layers, and each has its own ore and its own trouble: topsoil, a copper belt with flooded caves, hard rock with iron and falling roofs, gas caves with crystal, and the heat with one vein of sun gold.

- The first piece of something new that reaches the hut unlocks buildings and tools. Iron and crystal also make the lift cable longer.
- Rooms blasted open in hard rock come down after a warning, unless pit props hold the roof.
- Rails carry an ore train that takes the lift by itself.
- Orders at the hut pay more than selling, and every few of them the camp grows by a house.

Blasted a pit too deep to climb out of? Call the lift from down there: the cage comes as far as it can and lets a rope down to you, round corners too.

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
| `52_claim` | blasting box, chutes, roofs, rails, ore train, orders, the growing town |
| `60_scen` | scenarios, lessons, goals |
| `65_claim` | the Deep Claim map |
| `70_ui` | sound, input, menus |
| `80_main` | drawing, camera, main loop, saves |

Tests need Python and Playwright: `python tests/tutorial.py` plays the tutorial with real key presses, `tests/feel.py` measures movement, `tests/skills.py`, `tests/systems.py`, `tests/bots.py`, `tests/mobile.py` and `tests/flow.py` cover the rest. `tests/claim.py` is for Deep Claim.
