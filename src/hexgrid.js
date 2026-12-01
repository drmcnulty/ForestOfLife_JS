/* Axial-coordinate helpers for a hexagon-shaped grid of pointy-top hexes.
 * Mirrors game/hexgrid.py.  Coordinates are axial (q, r) with the implicit
 * cube coordinate s = -q - r. */
(function () {
  "use strict";
  const FL = (window.FL = window.FL || {});

  /** The six axial neighbour offsets of a pointy-top hex. */
  FL.AXIAL_DIRECTIONS = [
    [1, 0],
    [1, -1],
    [0, -1],
    [-1, 0],
    [-1, 1],
    [0, 1],
  ];

  const SQRT3 = Math.sqrt(3.0);
  FL.SQRT3 = SQRT3;

  /** Number of cells in a hexagon of `radius` rings. */
  FL.hexagonCellCount = function (radius) {
    if (radius < 0) throw new Error("radius must be non-negative");
    return 3 * radius * (radius + 1) + 1;
  };

  /** Every cell whose hex distance from the origin is at most `radius`. */
  FL.hexagonCells = function (radius) {
    if (radius < 0) throw new Error("radius must be non-negative");
    const cells = [];
    for (let q = -radius; q <= radius; q++) {
      const rStart = Math.max(-radius, -q - radius);
      const rEnd = Math.min(radius, -q + radius);
      for (let r = rStart; r <= rEnd; r++) {
        cells.push([q, r]);
      }
    }
    return cells;
  };

  /** The six cells adjacent to `[q, r]` (may lie outside the grid). */
  FL.neighbours = function (cell) {
    const q = cell[0];
    const r = cell[1];
    const out = [];
    for (const d of FL.AXIAL_DIRECTIONS) out.push([q + d[0], r + d[1]]);
    return out;
  };

  /** Offset of `cell`'s centre from the grid centre, in pixels. */
  FL.hexToPixel = function (cell, size) {
    const q = cell[0];
    const r = cell[1];
    return [size * SQRT3 * (q + r / 2.0), size * 1.5 * r];
  };

  /** The cell containing the pixel offset `(x, y)` (rounded to the nearest). */
  FL.pixelToHex = function (x, y, size) {
    const q = ((SQRT3 / 3.0) * x - y / 3.0) / size;
    const r = (2.0 / 3.0) * y / size;
    return _cubeRound(q, r);
  };

  function _cubeRound(q, r) {
    const s = -q - r;
    let rq = Math.round(q);
    let rr = Math.round(r);
    const rs = Math.round(s);
    const dq = Math.abs(rq - q);
    const dr = Math.abs(rr - r);
    const ds = Math.abs(rs - s);
    if (dq > dr && dq > ds) {
      rq = -rr - rs;
    } else if (dr > ds) {
      rr = -rq - rs;
    }
    return [Math.trunc(rq), Math.trunc(rr)];
  }

  /** The six corner offsets of a pointy-top hex of `size`. */
  FL.hexCornerOffsets = function (size) {
    const corners = [];
    for (let i = 0; i < 6; i++) {
      const angle = ((60 * i - 30) * Math.PI) / 180;
      corners.push([
        Math.round(size * Math.cos(angle)),
        Math.round(size * Math.sin(angle)),
      ]);
    }
    return corners;
  };
})();
