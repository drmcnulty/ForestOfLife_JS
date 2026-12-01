/* Application shell (part 1 of 2): shared namespace, setup screen, preview
 * rendering, and simulation start/navigation.  Mirrors game/app.py, but the UI
 * chrome lives in the DOM (index.html) and only the hex grid is drawn on
 * <canvas>.  The game loop, HUD and canvas rendering live in app2.js. */
(function () {
  "use strict";
  const FL = (window.FL = window.FL || {});
  const TS = FL.TileState;
  const $ = (id) => document.getElementById(id);

  const app = (FL.app = FL.app || {});
  app.renderer = new FL.HexRenderer();

  // Shared runtime state.
  app.state = {
    mode: "setup", // "setup" | "running" | "ended"
    sim: null,
    paused: false,
    turnClock: 0,
    lastFrame: 0,
    speed: FL.DEFAULT_TURNS_PER_SECOND,
    hoverCell: null,
    gridSize: 10,
    gridOrigin: [0, 0],
    lastTurn: -1,
  };

  // DOM references.
  app.dom = {
    setupView: $("setup-view"),
    simView: $("sim-view"),
    tileSlider: $("tile-slider"),
    treeSlider: $("tree-slider"),
    lifespanSlider: $("lifespan-slider"),
    deadSlider: $("dead-slider"),
    ashSlider: $("ash-slider"),
    fireSlider: $("fire-slider"),
    tileValue: $("tile-value"),
    treeValue: $("tree-value"),
    lifespanValue: $("lifespan-value"),
    deadValue: $("dead-value"),
    ashValue: $("ash-value"),
    fireValue: $("fire-value"),
    startButton: $("start-button"),
    speedSlider: $("speed-slider"),
    speedValue: $("speed-value"),
    pauseButton: $("pause-button"),
    endButton: $("end-button"),
    setupButton: $("setup-button"),
    againButton: $("again-button"),
    backButton: $("back-button"),
    hudTurn: $("hud-turn"),
    hudCounts: $("hud-counts"),
    statusLine: $("status-line"),
    pausedBadge: $("paused-badge"),
    endOverlay: $("end-overlay"),
    endReason: $("end-reason"),
    endSummary: $("end-summary"),
    endCounts: $("end-counts"),
    previewCanvas: $("preview-canvas"),
    simCanvas: $("sim-canvas"),
    canvasWrap: $("canvas-wrap"),
  };

  // Off-screen canvas for the grid; only rebuilt on turn change / resize.
  app.gridCanvas = document.createElement("canvas");
  app.gridDirty = true;

  // ------------------------------------------------------------------ //
  // Setup-screen helpers
  // ------------------------------------------------------------------ //
  app.ringsFromTileSlider = function () {
    return parseInt(app.dom.tileSlider.value, 10);
  };

  app.formatTileCount = function (rings) {
    const count = FL.hexagonCellCount(rings);
    const plural = rings === 1 ? "ring" : "rings";
    return count + " tiles  (" + rings + " " + plural + ")";
  };

  app.updateTreeRange = function () {
    const dom = app.dom;
    const tileCount = FL.hexagonCellCount(app.ringsFromTileSlider());
    dom.treeSlider.max = String(tileCount);
    if (parseInt(dom.treeSlider.value, 10) > tileCount || dom.treeSlider.value === "") {
      dom.treeSlider.value = String(Math.max(1, Math.floor(tileCount / 4)));
    }
    dom.treeValue.textContent = dom.treeSlider.value + " trees";
  };

  app.syncSetupOutputs = function () {
    const dom = app.dom;
    dom.tileValue.textContent = app.formatTileCount(app.ringsFromTileSlider());
    app.updateTreeRange();
    dom.lifespanValue.textContent = dom.lifespanSlider.value + " turns";
    dom.deadValue.textContent = dom.deadSlider.value + " turns";
    dom.ashValue.textContent = dom.ashSlider.value + " turns";
    dom.fireValue.textContent = (parseInt(dom.fireSlider.value, 10) / 100).toFixed(2) + " %";
  };

  app.refreshPreview = function () {
    const radius = app.ringsFromTileSlider();
    const previewSim = new FL.Simulation({
      radius: radius,
      treeCount: 0,
      lifespan: 999,
      deadLifespan: 999,
      fireChance: 0,
    });
    const dom = app.dom;
    const w = dom.previewCanvas.width;
    const h = dom.previewCanvas.height;
    const ctx = dom.previewCanvas.getContext("2d");
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.fillStyle = FL.Palette.PANEL;
    ctx.fillRect(0, 0, w, h);
    const size = app.renderer.fitSize(radius, w, h, 90, 0.2);
    app.renderer.drawGrid(ctx, previewSim, size, [Math.floor(w / 2), Math.floor(h / 2)], {});
  };

  app.buildRules = function () {
    const list = $("rules-list");
    list.innerHTML = "";
    for (const line of FL.RULES_TEXT) {
      const li = document.createElement("li");
      li.textContent = line;
      list.appendChild(li);
    }
  };

  // ------------------------------------------------------------------ //
  // Simulation start / navigation (uses loop functions from app2.js)
  // ------------------------------------------------------------------ //
  app.startSimulation = function () {
    const dom = app.dom;
    app.state.sim = new FL.Simulation({
      radius: app.ringsFromTileSlider(),
      treeCount: parseInt(dom.treeSlider.value, 10),
      lifespan: parseInt(dom.lifespanSlider.value, 10),
      deadLifespan: parseInt(dom.deadSlider.value, 10),
      fireChance: parseInt(dom.fireSlider.value, 10) / 100,
      ashLifespan: parseInt(dom.ashSlider.value, 10),
    });
    app.state.mode = "running";
    app.state.paused = false;
    app.state.turnClock = 0;
    app.state.hoverCell = null;
    app.state.lastTurn = -1;
    dom.endOverlay.classList.add("hidden");
    dom.pausedBadge.classList.add("hidden");
    dom.setupView.classList.add("hidden");
    dom.simView.classList.remove("hidden");
    app.buildCountBadges();
    app.resizeCanvases();
    app.gridDirty = true;
    app.updateButtons();
    app.updateHud();
  };

  app.toSetup = function () {
    const dom = app.dom;
    app.state.sim = null;
    app.state.mode = "setup";
    app.state.paused = false;
    app.state.hoverCell = null;
    dom.simView.classList.add("hidden");
    dom.endOverlay.classList.add("hidden");
    dom.pausedBadge.classList.add("hidden");
    dom.setupView.classList.remove("hidden");
    app.refreshPreview();
  };
})();
