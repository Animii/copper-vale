# Copper Vale

[Play Copper Vale](https://animii.github.io/copper-vale/) on a computer, tablet or phone.

A side-on mining settlement game with fully destructible ground. The whole game is one file, so you can also download `index.html` and play offline.

The earlier version, [Skybound](https://animii.github.io/copper-vale/skybound/), is still playable. Saves you made there still load there.

Inspired by the Clonk series. All art and code here are original. Recorded sounds are generated with ElevenLabs.

## Rules

- **Classic** keeps close to the originals: two items per miner, everything by hand, no map.
- **Plus** adds crew orders, dark tunnels, cave-ins, firedamp, grapples, digging moles, aimed throws, a map and three to five item slots. Charges can be drilled into the ore, and haulers ride the lift, fill the lorry on a deep level and bring it home. A blasting box fires every charge you wired to it at once, and chutes slide ore down to a lorry.

## Deep Claim

A Plus game about one deep mine, twice as deep as the other maps and new every time. It has five layers, and each has its own ore and its own trouble: topsoil, a copper belt with flooded caves, hard rock with iron and falling roofs, gas caves with crystal, and the heat with one vein of sun gold.

- Granite lies between the layers, with a single gap in each sheet, somewhere else every time. The way down is a tunnel to the gap and another lift. The site digs its own room, and the power cable follows the tunnel.
- Near a shaft there are only small veins. The big ones lie 30 to 60 metres off to a side, far enough for rails and a train.
- A depot beside a shaft takes what crew, lorries and trains bring and sends it up with the lift: into the hut, into a depot up there, or onto a heap at the top. The hut sends supplies down to it.
- The first piece of something new that reaches the hut unlocks buildings and tools.
- Rooms blasted open in hard rock come down after a warning, unless pit props hold the roof.
- Rails carry an ore train that runs to a depot, or takes the lift by itself.
- Orders at the hut pay more than selling, and every few of them the camp grows by a house.

A claim that was saved before the granite came in keeps its old map and its old goals.

Blasted a pit too deep to climb out of? Call the lift from down there: the cage comes as far as it can and lets a rope down to you, round corners too.

## Working on it

`src/` holds the parts in load order. `node build.mjs` joins them into `index.html`.

| File                    | What is in it                                                           |
| ----------------------- | ----------------------------------------------------------------------- |
| `00_core`               | helpers, materials, ground textures                                     |
| `10_pix`, `15_buildart` | sprites, drawn by code                                                  |
| `20_land`               | terrain, liquids, digging, blasting, map generation                     |
| `30_objects`            | items, vehicles, trees, buildings, power, lift                          |
| `40_crew`               | movement, throwing, building, everything a miner does                   |
| `50_life`               | animals, weather, path finding, crew orders, bots                       |
| `52_claim`              | blasting box, chutes, roofs, rails, ore train, orders, the growing town |
| `54_depot`              | the granite and its gaps, building underground, the depot, supplies     |
| `60_scen`               | scenarios, lessons, goals                                               |
| `65_claim`              | the Deep Claim map                                                      |
| `65_sound`              | sound playback, and the old synthesized sounds                          |
| `70_ui`                 | input, menus                                                            |
| `80_main`               | drawing, camera, main loop, saves                                       |

### Sounds

`sounds/catalog.mjs` lists every sound: where it plays, the prompts, how loud it is. Each has five takes, A to E, in `sounds/takes`.

1. `node tools/sounds.mjs gen` makes missing takes with ElevenLabs. `gen dig 05C` makes those again. It needs ffmpeg and `ELEVENLABS_API_KEY`, or `ELEVENLABS_ENV_FILE` pointing to an env file with the key.
2. `node build.mjs` also writes `audition.html`. Open it to hear every take in a small scene of the real game. Keys: A to E play a take, Shift with the letter uses it, up and down change the sound, X turns all five down, O is the old sound, P plays all five in turn, M adds the other sounds.
3. Copy your choices there and run `node tools/sounds.mjs pick "01AC 05B"`. The takes go into `index.html`. With several takes the game never plays the same one twice in a row. A sound without a take keeps its old synthesized version.

`tests/audition.py` checks that every scene plays its sound with all five takes.

Tests need Python and Playwright: `python tests/tutorial.py` plays the tutorial with real key presses, `tests/feel.py` measures movement, `tests/skills.py`, `tests/systems.py`, `tests/bots.py`, `tests/mobile.py` and `tests/flow.py` cover the rest. `tests/claim.py` and `tests/mine.py` are for Deep Claim.
