# ForestOfLife (JavaScript / static-site port)

A **front-end-only** JavaScript port of the Python/pygame [ForestOfLife](https://github.com/drmcnulty/ForestOfLife)
project. It is a Conway's-Game-of-Life-style forest simulation on a **hexagonal
grid**. Each hexagonal tile is `grass`, `tree`, `dead tree`, `fire` or `ash`, and
every tile changes state according to its six neighbours and the number of turns
that have passed.

No backend, no build step, no dependencies — just open `index.html`.

## Running it

Either open `index.html` directly in a browser, or serve the folder with any
static server:

```powershell
# from this folder
python -m http.server 8000
# then browse to http://localhost:8000/
```

The scripts are plain classic scripts (no ES modules), so `file://` works too.

## Screens

### Setup screen

Six sliders (rendered as native DOM controls), then **Start**:

| Slider | Range | Notes |
| --- | --- | --- |
| Tile count | 1, 7, 19, 37, … up to **120 601** (200 rings) | Default **25 rings (1 951 tiles)**. A hexagon of *r* rings holds `3·r·(r+1)+1` tiles. A live preview of the chosen grid is drawn on the right on a `<canvas>`. |
| Initial number of trees | 1 … tile count | Default **101**. Randomly placed; the maximum follows the tile count. |
| Tree lifespan | 2 … 60 turns | A tree becomes a dead tree once it has been alive this long. |
| Dead tree lifespan | 2 … 60 turns | A dead tree decomposes back into grass once it has been dead this long. |
| Ash lifespan | 1 … 60 turns | Ash is overgrown by grass once it has lingered this long. |
| Fire chance | 0.01 … 1 % (default **0.02 %**) | Per tile, per turn, the probability of spontaneously catching fire. |

### Simulation screen

* The grid advances at **1 turn per 2 seconds** by default; the speed slider goes
  from **1 turn per 5 seconds** to **10 turns per second** (logarithmic).
* The top bar shows the turn number and a live count of every state; hovering a
  tile shows its coordinates, state and remaining lifespan in the status line.
* A dark arc around each tree grows as it nears the end of its lifespan; a pale
  arc around a dead tree and ash do the same for their decomposition/recovery.
* **End Simulation** stops the run early; **Pause** (or `Space`) freezes it;
  `Esc` returns to setup. The run ends automatically as soon as no living trees
  remain, and a summary panel then offers **Run Again** or **Back to Setup**.

## Rules

Each turn, first every tile that is not already burning has a `fire_chance`
probability of catching fire. Then **every** tile decides its next state from the
grid as it was at the start of the turn, and all of those decisions are applied
together when the turn ends (so a fire never spreads more than one tile per turn).

| Current state | Becomes | Condition |
| --- | --- | --- |
| grass | tree | 2+ neighbours are trees |
| grass | fire | 2+ neighbours are on fire |
| tree | dead tree | its age reaches the tree lifespan |
| tree | fire | 3+ neighbours are on fire |
| dead tree | fire | 1+ neighbour is on fire |
| dead tree | grass | its age reaches the dead-tree lifespan |
| fire | ash | always, after one turn |
| ash | grass | its age reaches the ash lifespan |

Where two rules could apply at once (e.g. a tree that is both old enough to die
and surrounded by fire), the fire rule wins.

## How the port maps to the original

The simulation and hex geometry are faithful, dependency-free ports; only the
presentation differs. The original drew everything (including its custom sliders
and buttons) onto one pygame surface; this port uses **native HTML/CSS controls**
for the UI and the **`<canvas>` only for the hex grid** (and the setup preview).

```
index.html             page + DOM structure for both screens
style.css              palette-styled layout (colours match config)
src/config.js          tile states, state names, slider ranges, colours
src/random.js          seeded PRNG (mulberry32) - JS has none built in
src/hexgrid.js         axial hex coords, hexagon regions, neighbours, pixel<->hex
src/simulation.js      the cellular automaton (pure logic)
src/renderer.js        hex drawing, fitting, hover picking
src/renderer_icons.js  per-state icons + age rings (attached to renderer)
src/app.js             shared namespace, setup screen, preview, start/stop
src/app2.js            HUD, buttons, speed mapping, canvas sizing/rendering
src/app3.js            hover inspection, pause/end, end overlay, game loop
src/app4.js            DOM event wiring + boot
test/rules_test.js     headless rule/geometry assertions (pure logic)
test/app_smoke.js      headless smoke test of the full app with DOM/canvas stubs
```

## Tests

The pure logic has no DOM/canvas dependencies, so it is verified headlessly:

```powershell
node test/rules_test.js   # transition rules, hexagon geometry, determinism, end conditions
node test/app_smoke.js    # boots the full app + loop against DOM/canvas stubs
```

## Notes & deliberate differences

* RNG: the original used Python's `random`; this port uses a seeded
  `mulberry32` PRNG. Runs are reproducible for a fixed seed, and the per-tile
  grass/ash decoration is seeded deterministically by cell coordinates (matching
  the original's hashing scheme). The simulation seeds from the clock by default,
  so each Start differs, just like the original.
* Window fit: the original scaled a fixed 1120x760 pygame window to the desktop;
  here the canvas fills its container (device-pixel-ratio aware) and the DOM
  layout reflows responsively. Behaviour is equivalent for the user.
