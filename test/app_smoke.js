/* Headless smoke test: runs the full app (including the canvas renderer and
 * the requestAnimationFrame game loop) against a minimal DOM + 2D-context
 * stub, to catch integration errors without a browser.
 * Run with:  node test/app_smoke.js */
"use strict";
const fs = require("fs");
const path = require("path");
const vm = require("vm");

// ---- minimal 2D context stub ----
function makeCtx() {
  const noop = () => {};
  return {
    fillStyle: "", strokeStyle: "", lineWidth: 0, lineCap: "", font: "",
    setTransform: noop, fillRect: noop, clearRect: noop, drawImage: noop,
    beginPath: noop, moveTo: noop, lineTo: noop, closePath: noop, fill: noop,
    stroke: noop, arc: noop, save: noop, restore: noop, translate: noop,
    fillText: noop, measureText: () => ({ width: 0 }),
  };
}

// ---- minimal element stub ----
const listeners = {};
function makeEl(id) {
  const el = {
    id, value: "", textContent: "", innerHTML: "", width: 336, height: 262,
    className: "", max: "", min: "", dataset: {},
    _classes: new Set(),
    classList: {
      add: (c) => el._classes.add(c),
      remove: (c) => el._classes.delete(c),
      contains: (c) => el._classes.has(c),
      toggle: (c, force) => { if (force) el._classes.add(c); else el._classes.delete(c); },
    },
    style: {},
    children: [],
    appendChild(c) { el.children.push(c); return c; },
    querySelectorAll() { return []; },
    addEventListener(type, fn) { (listeners[id + ":" + type] = listeners[id + ":" + type] || []).push(fn); },
    getBoundingClientRect() { return { left: 0, top: 0, width: 800, height: 600 }; },
    getContext() { return makeCtx(); },
  };
  return el;
}

const elements = {};
// Defaults matching index.html inputs we care about.
const defaults = {
  "tile-slider": "25", "tree-slider": "101", "lifespan-slider": "12",
  "dead-slider": "8", "ash-slider": "3", "fire-slider": "2", "speed-slider": "23",
};

global.window = {
  devicePixelRatio: 1,
  addEventListener() {},
  requestAnimationFrame(cb) { global.__raf = cb; },
};
global.window.FL = global.window.FL || {};
// The app calls bare requestAnimationFrame (a browser global) - expose it too.
global.requestAnimationFrame = global.window.requestAnimationFrame;
global.document = {
  getElementById(id) {
    if (!elements[id]) {
      elements[id] = makeEl(id);
      if (defaults[id] !== undefined) elements[id].value = defaults[id];
    }
    return elements[id];
  },
  createElement() { return makeEl("created-" + Math.random()); },
};

// ---- load the app exactly as index.html does ----
const SRC = path.join(__dirname, "..", "src");
for (const f of [
  "config.js", "random.js", "hexgrid.js", "simulation.js",
  "renderer.js", "renderer_icons.js",
  "app.js", "app2.js", "app3.js", "app4.js",
]) {
  vm.runInThisContext(fs.readFileSync(path.join(SRC, f), "utf8"), { filename: f });
}

const FL = global.window.FL;
const TS = FL.TileState;
const app = FL.app;

let errors = [];
function tryIt(name, fn) {
  try { fn(); } catch (e) { errors.push(name + ": " + e.message + "\n" + (e.stack || "")); }
}

// Boot happened during load (buildRules/syncSetup/preview). Now exercise:
tryIt("startSimulation", () => app.startSimulation());

// Verify the configured defaults are applied: 25 rings (1951 tiles),
// exactly 101 initial trees, and a 0.02% fire chance.
tryIt("defaults applied", () => {
  const s = app.state.sim;
  if (!s) throw new Error("no simulation started");
  if (s.radius !== 25) throw new Error("expected radius 25, got " + s.radius);
  if (s.tileCount !== 1951) throw new Error("expected 1951 tiles, got " + s.tileCount);
  if (s.counts()[TS.TREE] !== 101) throw new Error("expected 101 trees, got " + s.counts()[TS.TREE]);
  if (Math.abs(s.fireChance - 0.02) > 1e-9) throw new Error("expected fireChance 0.02, got " + s.fireChance);
});

tryIt("speed readout", () => app.updateSpeedReadout());

// Pump a handful of frames through the real loop (advance turns).
tryIt("game loop frames", () => {
  let t = 0;
  for (let i = 0; i < 200; i++) {
    t += 50; // 50 ms per frame, speed 0.2 turns/s at slider 0 -> slow.
    // Force faster stepping for the test: bump speed.
    app.state.speed = 50;
    const cb = global.__raf;
    if (!cb) throw new Error("no rAF callback captured");
    cb(t);
  }
});

tryIt("hover update", () => {
  app.state.hoverCell = [0, 0];
  app.updateStatus();
});
tryIt("toggle pause", () => app.togglePause());
tryIt("end manual", () => app.endManual());
tryIt("to setup", () => app.toSetup());

if (errors.length) {
  console.error("SMOKE TEST FAILED:\n" + errors.join("\n\n"));
  process.exit(1);
}
console.log("SMOKE TEST PASSED: full app booted, ran loop frames, hovered, paused, ended and returned to setup with no runtime errors.");
