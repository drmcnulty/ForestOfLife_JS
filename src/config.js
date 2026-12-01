/* Shared constants: tile states, state names/order, UI ranges and colours.
 * Mirrors game/config.py from the original pygame project. */
(function () {
  "use strict";
  const FL = (window.FL = window.FL || {});

  /** The five possible states of a hexagonal tile. */
  FL.TileState = {
    GRASS: 0,
    TREE: 1,
    DEAD_TREE: 2,
    FIRE: 3,
    ASH: 4,
  };

  FL.STATE_ORDER = [
    FL.TileState.GRASS,
    FL.TileState.TREE,
    FL.TileState.DEAD_TREE,
    FL.TileState.FIRE,
    FL.TileState.ASH,
  ];

  FL.STATE_NAMES = {
    0: "Grass",
    1: "Tree",
    2: "Dead tree",
    3: "Fire",
    4: "Ash",
  };

  // ------------------------------------------------------------------ //
  // Window / layout
  // ------------------------------------------------------------------ //
  /** Largest hexagon radius offered by the tile-count slider (120 601 tiles). */
  FL.MAX_RADIUS = 200;

  /** Simulation speed range, expressed in turns per second. */
  FL.MIN_TURNS_PER_SECOND = 1 / 5; // one turn every 5 seconds
  FL.MAX_TURNS_PER_SECOND = 10;
  FL.DEFAULT_TURNS_PER_SECOND = 0.5; // one turn every 2 seconds

  /** Range offered by the tree-lifespan slider (in turns). */
  FL.MIN_LIFESPAN = 2;
  FL.MAX_LIFESPAN = 60;
  FL.DEFAULT_LIFESPAN = 12;

  /** Range offered by the dead-tree-lifespan slider (in turns). */
  FL.MIN_DEAD_LIFESPAN = 2;
  FL.MAX_DEAD_LIFESPAN = 60;
  FL.DEFAULT_DEAD_LIFESPAN = 8;

  /** Range offered by the ash-lifespan slider (in turns). */
  FL.MIN_ASH_LIFESPAN = 1;
  FL.MAX_ASH_LIFESPAN = 60;
  FL.DEFAULT_ASH_LIFESPAN = 3;

  /** Selectable fire chances, in percent per tile per turn (0.01 % .. 1 %). */
  FL.FIRE_CHANCE_VALUES = [];
  for (let step = 1; step <= 100; step++) {
    FL.FIRE_CHANCE_VALUES.push(Math.round(0.01 * step * 100) / 100);
  }
  FL.DEFAULT_FIRE_CHANCE = 0.5;

  /** How many burning neighbours grass needs before it catches fire itself. */
  FL.GRASS_FIRE_NEIGHBOURS = 2;
  /** How many burning neighbours a tree needs before it catches fire. */
  FL.TREE_FIRE_NEIGHBOURS = 3;
  /** How many tree neighbours grass needs before a new tree grows. */
  FL.TREE_GROWTH_NEIGHBOURS = 2;

  FL.RULES_TEXT = [
    "Grass  ->  Tree   if 2+ neighbours are trees",
    "Grass  ->  Fire   if 2+ neighbours are on fire",
    "Tree   ->  Dead   at the end of its lifespan",
    "Tree   ->  Fire   if 3+ neighbours are on fire",
    "Dead   ->  Fire   if 1+ neighbour is on fire",
    "Dead   ->  Grass  at the end of its lifespan",
    "Fire   ->  Ash    at the end of its lifespan",
    "Ash    ->  Grass  at the end of its lifespan",
    "Any tile may also catch fire spontaneously.",
  ];

  /** Colour scheme used by the canvas renderer and swatches (hex strings). */
  FL.Palette = {
    BACKGROUND: "#161a18",
    PANEL: "#222824",
    PANEL_LIGHT: "#2e3630",
    BORDER: "#46524a",
    TEXT: "#e2e8de",
    TEXT_DIM: "#96a094",
    ACCENT: "#6cbe74",
    ACCENT_DARK: "#3a7a42",
    DANGER: "#d66026",

    // fill / edge / detail colour for each tile state.
    TILE: {
      0: { fill: "#62964c", edge: "#487038", detail: "#7cb062" }, // GRASS
      1: { fill: "#285c34", edge: "#1a3e24", detail: "#4e9254" }, // TREE
      2: { fill: "#7a6852", edge: "#584a3a", detail: "#a68e6e" }, // DEAD_TREE
      3: { fill: "#d45c24", edge: "#943a16", detail: "#fac660" }, // FIRE
      4: { fill: "#7e7e80", edge: "#5e5e60", detail: "#a0a0a2" }, // ASH
    },
  };
})();
