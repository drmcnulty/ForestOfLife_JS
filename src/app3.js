/* Application shell (part 3 of 4): hover inspection, pause/end, end overlay
 * and the requestAnimationFrame game loop.  Event wiring + boot: app4.js. */
(function () {
  "use strict";
  const FL = (window.FL = window.FL || {});
  const TS = FL.TileState;
  const app = FL.app;
  const state = app.state;
  const dom = app.dom;

  const HINT = "Hover a tile for details.   Space = pause/resume,   Esc = back to setup.";

  // ------------------------------------------------------------------ //
  // Hover inspection
  // ------------------------------------------------------------------ //
  app.updateStatus = function () {
    if (!state.sim) return;
    if (state.hoverCell === null) {
      dom.statusLine.textContent = HINT;
      return;
    }
    const sim = state.sim;
    const cell = state.hoverCell;
    const tile = sim.tiles.get(FL.cellKey(cell));
    if (!tile) {
      dom.statusLine.textContent = HINT;
      return;
    }
    let detail = "";
    if (tile.state === TS.TREE) {
      detail = "   age " + tile.age + "/" + sim.lifespan;
    } else if (tile.state === TS.DEAD_TREE) {
      detail = "   decays in " + Math.max(0, sim.deadLifespan - tile.age) + " turns";
    } else if (tile.state === TS.ASH) {
      detail = "   clears in " + Math.max(0, sim.ashLifespan - tile.age) + " turns";
    }
    let live = 0;
    for (const n of FL.neighbours(cell)) if (sim.tiles.has(FL.cellKey(n))) live += 1;
    dom.statusLine.textContent =
      "Tile (q=" + cell[0] + ", r=" + cell[1] + ")   state: " +
      FL.STATE_NAMES[tile.state] + detail + "   on-grid neighbours: " + live;
  };

  // ------------------------------------------------------------------ //
  // Pause / end
  // ------------------------------------------------------------------ //
  app.togglePause = function () {
    if (!state.sim || state.sim.ended) return;
    state.paused = !state.paused;
    dom.pausedBadge.classList.toggle("hidden", !state.paused);
    app.updateButtons();
  };

  app.showEnd = function () {
    if (!state.sim) return;
    const sim = state.sim;
    const counts = sim.counts();
    dom.endReason.textContent = sim.endReason;
    dom.endSummary.textContent =
      "Turns simulated: " + sim.turn + "      Tiles: " + sim.tileCount;
    dom.endCounts.innerHTML = "";
    FL.STATE_ORDER.forEach((st) => {
      const li = document.createElement("li");
      const sw = document.createElement("span");
      sw.className = "swatch";
      sw.style.background = FL.Palette.TILE[st].fill;
      const label = document.createElement("span");
      label.textContent = FL.STATE_NAMES[st] + ": " + counts[st];
      li.appendChild(sw);
      li.appendChild(label);
      dom.endCounts.appendChild(li);
    });
    dom.pausedBadge.classList.add("hidden");
    dom.endOverlay.classList.remove("hidden");
  };

  app.endManual = function () {
    if (!state.sim || state.sim.ended) return;
    state.sim.endManually();
    state.mode = "ended";
    app.showEnd();
    app.updateButtons();
  };

  // ------------------------------------------------------------------ //
  // Main loop
  // ------------------------------------------------------------------ //
  app.loop = function (ts) {
    if (state.lastFrame === 0) state.lastFrame = ts;
    let delta = (ts - state.lastFrame) / 1000;
    state.lastFrame = ts;
    if (delta > 0.5) delta = 0.5;

    if (state.mode === "running" && state.sim && !state.paused) {
      const interval = 1 / state.speed;
      state.turnClock += delta;
      let steps = 0;
      while (state.turnClock >= interval && steps < 20) {
        state.sim.step();
        state.turnClock -= interval;
        steps += 1;
        if (state.sim.ended) {
          state.mode = "ended";
          state.turnClock = 0;
          app.showEnd();
          app.updateButtons();
          break;
        }
      }
    }

    if (state.sim) {
      if (state.sim.turn !== state.lastTurn) {
        state.lastTurn = state.sim.turn;
        app.gridDirty = true;
        app.updateHud();
      }
      if (app.gridDirty) app.renderGrid();
      app.composite();
    }
    requestAnimationFrame(app.loop);
  };
})();
