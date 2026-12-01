/* Application shell (part 4 of 4): DOM event wiring and boot. */
(function () {
  "use strict";
  const FL = (window.FL = window.FL || {});
  const app = FL.app;
  const state = app.state;
  const dom = app.dom;

  // ------------------------------------------------------------------ //
  // Event wiring
  // ------------------------------------------------------------------ //
  function wireEvents() {
    [dom.lifespanSlider, dom.deadSlider, dom.ashSlider, dom.fireSlider].forEach((s) =>
      s.addEventListener("input", app.syncSetupOutputs)
    );
    dom.treeSlider.addEventListener("input", () => {
      dom.treeValue.textContent = dom.treeSlider.value + " trees";
    });
    dom.tileSlider.addEventListener("input", () => {
      app.syncSetupOutputs();
      app.refreshPreview();
    });
    dom.startButton.addEventListener("click", app.startSimulation);
    dom.setupButton.addEventListener("click", app.toSetup);
    dom.backButton.addEventListener("click", app.toSetup);
    dom.againButton.addEventListener("click", app.startSimulation);
    dom.pauseButton.addEventListener("click", app.togglePause);
    dom.endButton.addEventListener("click", app.endManual);
    dom.speedSlider.addEventListener("input", app.updateSpeedReadout);

    dom.simCanvas.addEventListener("mousemove", (e) => {
      if (!state.sim) return;
      const rect = dom.simCanvas.getBoundingClientRect();
      const mx = e.clientX - rect.left;
      const my = e.clientY - rect.top;
      state.hoverCell = app.renderer.cellAt([mx, my], state.sim, state.gridSize, state.gridOrigin);
      app.updateStatus();
    });
    dom.simCanvas.addEventListener("mouseleave", () => {
      state.hoverCell = null;
      app.updateStatus();
    });

    window.addEventListener("keydown", (e) => {
      if (e.code === "Space" && state.mode === "running") {
        e.preventDefault();
        app.togglePause();
      } else if (e.key === "Escape" && state.mode !== "setup") {
        app.toSetup();
      }
    });

    const onResize = () => {
      if (state.mode !== "setup") app.resizeCanvases();
    };
    if (typeof ResizeObserver !== "undefined") {
      new ResizeObserver(onResize).observe(dom.canvasWrap);
    }
    window.addEventListener("resize", onResize);
  }

  // ------------------------------------------------------------------ //
  // Boot
  // ------------------------------------------------------------------ //
  function boot() {
    app.buildRules();
    app.syncSetupOutputs();
    app.updateSpeedReadout();
    app.refreshPreview();
    requestAnimationFrame(app.loop);
  }

  wireEvents();
  boot();
})();
