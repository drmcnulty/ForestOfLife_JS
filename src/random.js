/* Deterministic PRNGs used by the simulation and by the renderer's
 * per-tile decoration.  JavaScript has no seeded RNG in the standard library,
 * so we provide the well-known 32-bit "mulberry32" generator. */
(function () {
  "use strict";
  const FL = (window.FL = window.FL || {});

  /** Return a function that yields floats in [0, 1) from a 32-bit seed. */
  FL.mulberry32 = function (seed) {
    let a = seed >>> 0;
    return function () {
      a = (a + 0x6d2b79f5) | 0;
      let t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  };

  /** A fresh, time-based 32-bit seed so each run differs. */
  FL.randomSeed = function () {
    return (Date.now() ^ (Math.floor(Math.random() * 0xffffffff) >>> 0)) >>> 0;
  };
})();
