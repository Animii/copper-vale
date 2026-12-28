# Working on Copper Vale

## Setup

Node 22 or newer, and Python 3 for the tests.

```
npm install
pip install -r requirements-dev.txt
python -m playwright install chromium
git config blame.ignoreRevsFile .git-blame-ignore-revs
```

## Commands

| Command                  | What it does                                                |
| ------------------------ | ----------------------------------------------------------- |
| `npm run build`          | joins `src/` into `index.html`, and makes `audition.html`   |
| `npm run format`         | formats everything                                          |
| `npm run check`          | linter, formatting, and whether `index.html` matches `src/` |
| `npm test`               | builds, then runs all tests                                 |
| `npm test -- lift cargo` | builds, then runs only these                                |

GitHub runs `check` and `test` on every pull request and on every push to `main`. The site is served straight from `main`, so what is pushed there is live. `index.html` is in the repository for that reason: commit it together with the change in `src/`.

Never merge `index.html` by hand. Resolve `src/`, then build again.

## How the code hangs together

There are no imports. The build joins the files in `src/` by name into one script, so all top-level names are shared, and the number in front of a file name decides when it runs. Code that runs while loading may only use files with a lower number; code inside functions may use everything. Gaps between the numbers leave room for new files.

The linter reads the shared names from the files themselves. It reports a name that does not exist anywhere, and a name that two files declare. A top-level `let` that only other files assign needs an `/* exported name */` comment.

- **The world** is a grid with one material per pixel. Read it with `matAt` or `solid`, write it with `setM`, which also wakes up liquids and repaints. Below the map counts as granite, except on floating islands, see `isVoid`.
- **Objects** are plain data in `objs`: miners, lumps of coal, buildings, falling ground. `def` in `30_objects` describes a kind, `D(o)` looks it up. `spawn` makes an object, `kill` removes it.
- **One tick** is `stepGame` in `60_scen`, about 36 a second. It moves the whole game and does not draw. Everything that has to happen over time starts there.
- **Drawing** is `80_main`. It only reads the game.
- **Input** goes from keys, touch and gamepads through `RAW` and `feed` to `c.in`. Miners act on `c.in` only, so players, crew and bots are moved by the same code.

## Patterns to follow

- **Refer to objects by id.** Store `o.u` and look it up with `O(u)`, which gives null once the object is gone. An object that holds another one directly breaks saving.
- **Whatever is on `G` or on an object is saved** as JSON, unless `saveGame` skips it. Pictures and other things made from the data are skipped there and made again in `loadGame`, as `chunkLooks` does for falling ground.
- **Old saves must keep loading.** A new field may be missing: read it with a default.
- **Bags** (`o.bag`) hold counts by id. Change them with `put`, which removes empty entries.
- **Coins** for goods go through `sell`. It knows which goods were bought, so that selling them back is no income.
- **Goals** read `G.stats`. Count there what a goal needs instead of searching the world.
- **Classic and Plus** differ by `G.plus`, Deep Claim by `deepMode()`, and a map's own rules are on `G.S`. Try a change in both Classic and Plus.
- **Chance in the game** uses `rnd`, `rr`, `ri` and `pick`.
- **Tell the player why** something does not work: `sayC` for a miner, `say` for a message to the team, `note` for a short word in the world.
- **One statement per line, one job per function.** Older code has long functions. When you change one, pull the part you touch out into a function with a name.
- **Comments** say why, not what.

## Tests

A test is a Python script in `tests/` that plays the real `index.html` in a browser. The runner picks up new files by itself.

```python
"""What this script is about, in one sentence."""

from pw import *

g = Game()
g.start("vale", plus=True, players=1)
g.ev("(UI.modal='t',0)")  # stops the clock: from here on time only passes in stepGame()
r = g.ev("(()=>{ const c=O(G.players[0].cur); for(let i=0;i<100;i++) stepGame(); return c.hp; })()")
ok("nothing hurts a miner who stands still", r == 100, r)
g.close()
```

- `ok` reports a check. The script fails if one check fails or the page reports an error.
- Stop the clock and call `stepGame` yourself wherever you can. Tests that wait for real time are slow and depend on the computer. If one has to, add it to `ALONE` in `tests/run.py`.
- A bug fix comes with a test that fails without the fix.
- Output and pictures land in `tests/shots/`.

`tests/ai.py`, `tests/look.py` and `tests/tour.py` are not tests but tools: they let the crew work alone for some minutes, or take pictures to look at.
