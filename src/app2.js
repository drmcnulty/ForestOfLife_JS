/* Application shell (part 2 of 2): the requestAnimationFrame loop, the
 * simulation-screen HUD and canvas rendering, and all event wiring. */
(function () {
  "use strict";
  const FL = (window.FL = window.FL || {});
  const TS = FL.TileState;
  const app = FL.app;
  const state = app.state;
  const dom = app.dom;

  app.cssW = 0;
  app.cssH = 0;
  app.dpr = 1;

  // ------------------------------------------------------------------ //
  // HUD
  // ------------------------------------------------------------------ //
  app.buildCountBadges = function () {
    const box = dom.hudCounts;
    box.innerHTML = "";
    FL.STATE_ORDER.forEach((st) => {
      const wrap = document.createElement("span");
      wrap.className = "count-badge";
      const sw = document.createElement("span");
      sw.className = "swatch";
      sw.style.background = FL.Palette.TILE[st].fill;
      const label = document.createElement("span");
      label.textContent = FL.STATE_NAMES[st] + " ";
      const num = document.createElement("span");
      num.dataset.state = String(st);
      num.textContent = "0";
      wrap.appendChild(sw);
      wrap.appendChild(label);
      wrap.appendChild(num);
      box.appendChild(wrap);
    });
  };

  app.updateHud = function () {
    if (!state.sim) return;
    dom.hudTurn.textContent = String(state.sim.turn);
    const counts = state.sim.counts();
    dom.hudCounts.querySelectorAll("[data-state]").forEach((el) => {
      el.textContent = String(counts[parseInt(el.dataset.state, 10)]);
    });
  };

  app.updateButtons = function () {
    const running = state.sim !== null && !state.sim.ended;
    dom.endButton.disabled = !running;
    dom.pauseButton.disabled = !running;
    dom.pauseButton.textContent = state.paused ? "Resume" : "Pause";
  };

  // ------------------------------------------------------------------ //
  // Simulation speed (logarithmic slider -> turns per second)
  // ------------------------------------------------------------------ //
  app.speedFromSlider = function () {
    const t = parseInt(dom.speedSlider.value, 10) / 100;
    const min = FL.MIN_TURNS_PER_SECOND;
    const max = FL.MAX_TURNS_PER_SECOND;
    return min * Math.pow(max / min, t);
  };

  app.updateSpeedReadout = function () {
    state.speed = app.speedFromSlider();
    dom.speedValue.textContent =
      state.speed.toFixed(2) + " turns/s  (" + (1 / state.speed).toFixed(2) + " s per turn)";
  };

  // ------------------------------------------------------------------ //
  // Canvas sizing / rendering
  // ------------------------------------------------------------------ //
  app.resizeCanvases = function () {
    if (!state.sim) return;
    const rect = dom.canvasWrap.getBoundingClientRect();
    app.cssW = Math.max(1, Math.floor(rect.width));
    app.cssH = Math.max(1, Math.floor(rect.height));
    app.dpr = Math.max(1, window.devicePixelRatio || 1);

    for (const c of [dom.simCanvas, app.gridCanvas]) {
      c.width = Math.floor(app.cssW * app.dpr);
      c.height = Math.floor(app.cssH * app.dpr);
    }
    state.gridSize = app.renderer.fitSize(state.sim.radius, app.cssW, app.cssH, 90, 0.5);
    state.gridOrigin = [app.cssW / 2, app.cssH / 2];
    app.gridDirty = true;
  };

  app.renderGrid = function () {
    if (!state.sim) return;
    const ctx = app.gridCanvas.getContext("2d");
    ctx.setTransform(app.dpr, 0, 0, app.dpr, 0, 0);
    ctx.fillStyle = FL.Palette.BACKGROUND;
    ctx.fillRect(0, 0, app.cssW, app.cssH);
    app.renderer.drawGrid(ctx, state.sim, state.gridSize, state.gridOrigin, {
      lifespan: state.sim.lifespan,
      deadLifespan: state.sim.deadLifespan,
      ashLifespan: state.sim.ashLifespan,
    });
    app.gridDirty = false;
  };

  app.composite = function () {
    if (!state.sim) return;
    const ctx = dom.simCanvas.getContext("2d");
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.clearRect(0, 0, dom.simCanvas.width, dom.simCanvas.height);
    ctx.drawImage(app.gridCanvas, 0, 0);
    if (state.hoverCell !== null && state.sim.tiles.has(FL.cellKey(state.hoverCell))) {
      ctx.setTransform(app.dpr, 0, 0, app.dpr, 0, 0);
      app.renderer.drawHover(ctx, state.hoverCell, state.gridSize, state.gridOrigin);
    }
  };

  // Loop, event wiring and boot live in app3.js.
})();
