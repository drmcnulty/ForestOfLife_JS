/* Headless rule/geometry tests for the pure-logic modules (config, random,
 * hexgrid, simulation).  Run with:  node test/rules_test.js
 * Mirrors the assertions in the original ForestOfLife tests/test_rules.py. */
"use strict";
const fs = require("fs");
const path = require("path");
const vm = require("vm");

global.window = global.window || {};
const SRC = path.join(__dirname, "..", "src");
for (const f of ["config.js", "random.js", "hexgrid.js", "simulation.js"]) {
  vm.runInThisContext(fs.readFileSync(path.join(SRC, f), "utf8"), { filename: f });
}
const FL = global.window.FL;
const TS = FL.TileState;

let pass = 0;
let fail = 0;
function check(name, cond) {
  if (cond) {
    pass++;
  } else {
    fail++;
    console.error("FAIL: " + name);
  }
}
const K = (c) => c[0] + "," + c[1];

// ---- geometry ----
check("cellcount r0", FL.hexagonCellCount(0) === 1);
check("cellcount r3", FL.hexagonCellCount(3) === 37);
check("cellcount r1", FL.hexagonCellCount(1) === 7);
check("cells length matches count", FL.hexagonCells(4).length === FL.hexagonCellCount(4));
check("neighbours count", FL.neighbours([0, 0]).length === 6);
// pixel round-trip: a cell maps back to itself.
{
  const c = [2, -1];
  const p = FL.hexToPixel(c, 12);
  const back = FL.pixelToHex(p[0], p[1], 12);
  check("pixel round-trip", back[0] === c[0] && back[1] === c[1]);
}

function makeSim(lifespan, deadLifespan, ashLifespan) {
  return new FL.Simulation({
    radius: 1,
    treeCount: 0,
    lifespan: lifespan || 5,
    deadLifespan: deadLifespan || 4,
    ashLifespan: ashLifespan || 2,
    fireChance: 0,
    seed: 1,
  });
}
function setTiles(sim, entries) {
  for (const e of entries) {
    let cell, st, age;
    if (Array.isArray(e[0])) {
      cell = e[0];
      st = e[1];
      age = e[2];
    } else {
      cell = [e[0], e[1]];
      st = e[2];
      age = e[3];
    }
    sim.tiles.set(K(cell), { state: st, age: age || 0 });
  }
}

// grass -> tree with >= 2 tree neighbours
{
  const s = makeSim();
  const n = FL.neighbours([0, 0]);
  setTiles(s, [[0, 0, TS.GRASS], [n[0], TS.TREE], [n[1], TS.TREE]]);
  s.step();
  check("grass->tree (2 trees)", s.tiles.get(K([0, 0])).state === TS.TREE);
}
// grass stays grass with only 1 tree neighbour
{
  const s = makeSim();
  const n = FL.neighbours([0, 0]);
  setTiles(s, [[0, 0, TS.GRASS], [n[0], TS.TREE]]);
  s.step();
  check("grass stays (1 tree)", s.tiles.get(K([0, 0])).state === TS.GRASS);
}
// grass -> fire with >= 2 fire neighbours
{
  const s = makeSim();
  const n = FL.neighbours([0, 0]);
  setTiles(s, [[0, 0, TS.GRASS], [n[0], TS.FIRE], [n[1], TS.FIRE]]);
  s.step();
  check("grass->fire (2 fire)", s.tiles.get(K([0, 0])).state === TS.FIRE);
}
// grass does NOT catch from a single fire neighbour
{
  const s = makeSim();
  const n = FL.neighbours([0, 0]);
  setTiles(s, [[0, 0, TS.GRASS], [n[0], TS.FIRE]]);
  s.step();
  check("grass resists 1 fire", s.tiles.get(K([0, 0])).state !== TS.FIRE);
}
// tree -> fire with >= 3 fire neighbours
{
  const s = makeSim();
  const n = FL.neighbours([0, 0]);
  setTiles(s, [
    [0, 0, TS.TREE, 0],
    [n[0], TS.FIRE],
    [n[1], TS.FIRE],
    [n[2], TS.FIRE],
  ]);
  s.step();
  check("tree->fire (3 fire)", s.tiles.get(K([0, 0])).state === TS.FIRE);
}
// tree reaches lifespan -> dead tree
{
  const s = makeSim(5);
  setTiles(s, [[0, 0, TS.TREE, 4]]);
  s.step();
  check("tree ages -> dead", s.tiles.get(K([0, 0])).state === TS.DEAD_TREE);
}
// fire wins over ageing (tree old + 3 fire -> fire)
{
  const s = makeSim(5);
  const n = FL.neighbours([0, 0]);
  setTiles(s, [
    [0, 0, TS.TREE, 4],
    [n[0], TS.FIRE],
    [n[1], TS.FIRE],
    [n[2], TS.FIRE],
  ]);
  s.step();
  check("fire beats ageing", s.tiles.get(K([0, 0])).state === TS.FIRE);
}
// dead tree -> fire with 1 fire neighbour
{
  const s = makeSim();
  const n = FL.neighbours([0, 0]);
  setTiles(s, [[0, 0, TS.DEAD_TREE, 0], [n[0], TS.FIRE]]);
  s.step();
  check("dead->fire (1 fire)", s.tiles.get(K([0, 0])).state === TS.FIRE);
}
// dead tree ages -> grass
{
  const s = makeSim(5, 4);
  setTiles(s, [[0, 0, TS.DEAD_TREE, 3]]);
  s.step();
  check("dead ages -> grass", s.tiles.get(K([0, 0])).state === TS.GRASS);
}
// fire -> ash
{
  const s = makeSim();
  setTiles(s, [[0, 0, TS.FIRE, 0]]);
  s.step();
  check("fire->ash", s.tiles.get(K([0, 0])).state === TS.ASH);
}
// ash ages -> grass
{
  const s = makeSim(5, 4, 2);
  setTiles(s, [[0, 0, TS.ASH, 1]]);
  s.step();
  check("ash ages -> grass", s.tiles.get(K([0, 0])).state === TS.GRASS);
}

// planting: exact tree count
{
  const s = new FL.Simulation({ radius: 3, treeCount: 10, lifespan: 5, deadLifespan: 4, fireChance: 0, seed: 7 });
  check("plant exact tree count", s.counts()[TS.TREE] === 10);
}

// end condition: no living trees -> ended
{
  const s = new FL.Simulation({ radius: 1, treeCount: 0, lifespan: 2, deadLifespan: 2, fireChance: 0, seed: 3 });
  // no trees at start: first step must flag ended (0 trees).
  s.step();
  check("ends when no trees", s.ended === true && s.counts()[TS.TREE] === 0);
}

// synchronous spread: fire spreads at most one tile per turn
{
  const s = makeSim();
  // centre tree, its 6 neighbours all grass -> after one step no far tile ignites;
  // place a lone fire at one neighbour: nothing else should ignite (1 fire).
  const n = FL.neighbours([0, 0]);
  setTiles(s, [[0, 0, TS.TREE, 0], [n[0], TS.FIRE]]);
  s.step();
  let fires = 0;
  for (const t of s.tiles.values()) if (t.state === TS.FIRE) fires++;
  check("single fire spreads <=1 ring per turn (no grass ignite)", fires <= 2);
}

// deterministic with a fixed seed
{
  function run(seed) {
    const s = new FL.Simulation({ radius: 3, treeCount: 15, lifespan: 8, deadLifespan: 5, ashLifespan: 3, fireChance: 0.02, seed: seed });
    for (let i = 0; i < 10; i++) s.step();
    return s.counts().join("|");
  }
  check("deterministic with fixed seed", run(42) === run(42));
}

console.log("\n" + pass + " passed, " + fail + " failed");
process.exit(fail === 0 ? 0 : 1);
