/* The cellular-automaton rules for the hexagonal forest.
 * Mirrors game/simulation.py. */
(function () {
  "use strict";
  const FL = (window.FL = window.FL || {});
  const TS = FL.TileState;

  /** Stable map key for an axial cell. */
  function key(cell) {
    return cell[0] + "," + cell[1];
  }
  FL.cellKey = key;

  /** A single hexagonal tile. */
  function makeTile(state, age) {
    return { state: state === undefined ? TS.GRASS : state, age: age || 0 };
  }

  class Simulation {
    constructor(opts) {
      const radius = opts.radius;
      if (radius < 0) throw new Error("radius must be non-negative");
      this.radius = radius;
      this.cells = FL.hexagonCells(radius);
      this.lifespan = Math.max(1, Math.trunc(opts.lifespan));
      this.deadLifespan = Math.max(1, Math.trunc(opts.deadLifespan));
      this.ashLifespan = Math.max(1, Math.trunc(opts.ashLifespan));
      this.fireChance = Math.min(Math.max(Number(opts.fireChance), 0.0), 1.0);
      this.seed = opts.seed === undefined ? FL.randomSeed() : opts.seed >>> 0;
      this._rand = FL.mulberry32(this.seed);
      this.turn = 0;
      this.ended = false;
      this.endReason = "";

      this.tiles = new Map();
      for (const cell of this.cells) this.tiles.set(key(cell), makeTile(TS.GRASS, 0));
      this._plantTrees(Math.trunc(opts.treeCount));
    }

    // ---------------------------------------------------------------- //
    // Setup
    // ---------------------------------------------------------------- //
    _plantTrees(treeCount) {
      treeCount = Math.max(0, Math.min(treeCount, this.cells.length));
      const pool = this.cells.slice();
      for (let i = 0; i < treeCount; i++) {
        const j = i + Math.floor(this._rand() * (pool.length - i));
        const tmp = pool[i];
        pool[i] = pool[j];
        pool[j] = tmp;
        const cell = pool[i];
        this.tiles.set(key(cell), makeTile(TS.TREE, 0));
      }
    }

    // ---------------------------------------------------------------- //
    // Rules
    // ---------------------------------------------------------------- //
    _neighbourCounts(cell) {
      const counts = [0, 0, 0, 0, 0];
      for (const nb of FL.neighbours(cell)) {
        const tile = this.tiles.get(key(nb));
        if (tile !== undefined) counts[tile.state] += 1;
      }
      return counts;
    }

    _nextTile(cell, tile) {
      const state = tile.state;

      // Fire always advances on its own schedule; ash lingers for its own
      // configured lifespan before the tile regrows.
      if (state === TS.FIRE) return makeTile(TS.ASH, 0);
      if (state === TS.ASH) {
        const age = tile.age + 1;
        if (age >= this.ashLifespan) return makeTile(TS.GRASS, 0);
        return makeTile(TS.ASH, age);
      }

      const counts = this._neighbourCounts(cell);

      if (state === TS.GRASS) {
        if (counts[TS.FIRE] >= FL.GRASS_FIRE_NEIGHBOURS) return makeTile(TS.FIRE, 0);
        if (counts[TS.TREE] >= FL.TREE_GROWTH_NEIGHBOURS) return makeTile(TS.TREE, 0);
        return makeTile(TS.GRASS, tile.age);
      }

      if (state === TS.TREE) {
        if (counts[TS.FIRE] >= FL.TREE_FIRE_NEIGHBOURS) return makeTile(TS.FIRE, 0);
        const age = tile.age + 1;
        if (age >= this.lifespan) return makeTile(TS.DEAD_TREE, 0);
        return makeTile(TS.TREE, age);
      }

      // DEAD_TREE
      if (counts[TS.FIRE] >= 1) return makeTile(TS.FIRE, 0);
      const age = tile.age + 1;
      if (age >= this.deadLifespan) return makeTile(TS.GRASS, 0);
      return makeTile(TS.DEAD_TREE, age);
    }

    // ---------------------------------------------------------------- //
    // Stepping
    // ---------------------------------------------------------------- //
    step() {
      if (this.ended) return;

      // 1. Spontaneous ignition happens before any transition is decided.
      if (this.fireChance > 0.0) {
        for (const tile of this.tiles.values()) {
          if (tile.state !== TS.FIRE && this._rand() < this.fireChance) {
            tile.state = TS.FIRE;
            tile.age = 0;
          }
        }
      }

      // 2. Every tile decides its next state from the current grid, and all
      //    decisions are applied together at the end of the turn.
      const next = new Map();
      for (const [k, tile] of this.tiles) {
        const parts = k.split(",");
        const cell = [parseInt(parts[0], 10), parseInt(parts[1], 10)];
        next.set(k, this._nextTile(cell, tile));
      }
      this.tiles = next;
      this.turn += 1;

      if (this.counts()[TS.TREE] === 0) {
        this.ended = true;
        this.endReason = "The forest has no living trees left.";
      }
    }

    endManually() {
      this.ended = true;
      this.endReason = "Simulation ended by the user.";
    }

    // ---------------------------------------------------------------- //
    // Reporting
    // ---------------------------------------------------------------- //
    counts() {
      const tally = [0, 0, 0, 0, 0];
      for (const tile of this.tiles.values()) tally[tile.state] += 1;
      return tally;
    }

    get tileCount() {
      return this.cells.length;
    }
  }

  FL.Simulation = Simulation;
})();
