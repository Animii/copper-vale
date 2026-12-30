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

- Nobody knows where the ore lies. Ground that has not been searched is a little darker and hides its ore, and the map is black there. A miner sees a few metres into the ground, a lift shows both sides of its shaft, and a blast shows what is around it.
- Knock on the ground and listen: a ring runs out and shows the ore within 12 metres. If there is a big vein on the level, the miner hears which way it lies and roughly how far.
- Near a shaft there are only small veins. Every layer has two or three big ones, worth rails and a train. Once found, they are on the map.
- From the copper belt down, copper, iron and gold have a small pure heart and a wide ring of rock with only a little metal in it. A blast makes rubble of that rock, and half of the rubble is stone.
- A crusher breaks rubble into clean ore and gravel, with a nugget now and then. Rubble goes in by hand, from a chute above it, or from a lorry or a train beside it. A depot or a hut next to it hands over its rubble and gets the ore. Haul the rubble up to one, or dig a hall beside the vein, bring power down and send up only the ore.
- Gravel fills holes and makes ramps that a lorry can climb. Load a lorry at the crusher and tip it out under Cargo, or pour it by hand.
- Granite lies between the layers, with two to four gaps in each sheet, and never one below another. The way down is a tunnel to a gap and another lift. The site digs its own room, and the power cable follows the tunnel.
- A depot beside a shaft takes what crew, lorries and trains bring and sends it up with the lift: into the hut, into a depot up there, or onto a heap at the top. The hut sends supplies down to it.
- The first piece of something new that reaches the hut unlocks buildings and tools.
- Rooms blasted open in hard rock come down after a warning, unless pit props hold the roof.
- Rails carry an ore train that runs to a depot, or takes the lift by itself.
- Orders at the hut pay more than selling, and every few of them the camp grows by a house.

A claim that was saved in an earlier version keeps its old map and its old goals. There is no mixed rock in it, so there is no crusher either.

Blasted a pit too deep to climb out of? Call the lift from down there: the cage comes as far as it can and lets a rope down to you, round corners too.

## Colony

A Plus game about people who move into the ground. It is a first version: one kind of hall, up to twelve people.

- **Plan** stops the time. Mark halls and tunnels with a finger, set beds, lanterns, kitchens and mushroom beds in them, and the people do the rest: dig, haul, raise the arches, build. If a mark has no way in, a shaft or a tunnel is planned with it.
- They dig where it is marked and nowhere else. Rock and ore, which a miner cannot dig, they chisel out of a marked area, slowly.
- Everybody gets hungry and tired and finds their own way to food and bed. Nobody starves. Unhappy people work slower, and leave if nothing changes.
- Free beds bring newcomers.
- There are no coins. What comes out of the ground gets built into the place, and a trader takes gold nuggets for what the ground does not have.
- You steer one of them yourself, as in the other games, and can take over anybody else. How much each kind of work matters is set for all of them together.

## Working on it

`src/` holds the parts in load order. `node build.mjs` joins them into `index.html`. Setup, commands and the patterns to follow are in [CONTRIBUTING.md](CONTRIBUTING.md).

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
| `55_crusher`            | rubble, the crusher, gravel to pour                                     |
| `56_scout`              | hidden ore: what gets known, knocking, the dark parts of the map        |
| `57_colony`             | the people of a colony: digging, needs, moods, halls and furniture      |
| `60_scen`               | scenarios, lessons, goals                                               |
| `65_claim`              | the Deep Claim map                                                      |
| `65_sound`              | sound playback, and the old synthesized sounds                          |
| `66_colony`             | the Colony map                                                          |
| `70_ui`                 | input, menus                                                            |
| `74_plan`               | the plan screen of a colony                                             |
| `80_main`               | drawing, camera, main loop, saves                                       |

### Sounds

`sounds/catalog.mjs` lists every sound: where it plays, the prompts, how loud it is. Each has five takes, A to E, in `sounds/takes`.

1. `node tools/sounds.mjs gen` makes missing takes with ElevenLabs. `gen dig 05C` makes those again. It needs ffmpeg and `ELEVENLABS_API_KEY`, or `ELEVENLABS_ENV_FILE` pointing to an env file with the key.
2. `node build.mjs` also writes `audition.html`. Open it to hear every take in a small scene of the real game. Keys: A to E play a take, Shift with the letter uses it, up and down change the sound, X turns all five down, O is the old sound, P plays all five in turn, M adds the other sounds.
3. Copy your choices there and run `node tools/sounds.mjs pick "01AC 05B"`. The takes go into `index.html`. With several takes the game never plays the same one twice in a row. A sound without a take keeps its old synthesized version.

`tests/audition.py` checks that every scene plays its sound with all five takes.

`npm test` runs the tests, see [CONTRIBUTING.md](CONTRIBUTING.md#tests).
