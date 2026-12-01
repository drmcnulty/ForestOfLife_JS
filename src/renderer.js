/* Draws the hexagonal forest on a 2D canvas: tiles, per-state icons, age
 * rings and hover picking.  Mirrors game/renderer.py. */
(function () {
  "use strict";
  const FL = (window.FL = window.FL || {});
  const TS = FL.TileState;

  function range(rng, lo, hi) {
    return lo + (hi - lo) * rng();
  }

  class HexRenderer {
    constructor() {
      this._decor = new Map();
      this._corners = new Map();
    }

    // Corner offsets for a hex of `size`, cached per size.
    _cornerOffsets(size) {
      const key = Math.round(size * 1000) / 1000;
      let cached = this._corners.get(key);
      if (cached === undefined) {
        cached = FL.hexCornerOffsets(key);
        this._corners.set(key, cached);
      }
      return cached;
    }

    _hexPoints(ctx, center, size) {
      const cx = center[0];
      const cy = center[1];
      ctx.beginPath();
      let first = true;
      for (const off of this._cornerOffsets(size)) {
        const x = Math.round(cx + off[0]);
        const y = Math.round(cy + off[1]);
        if (first) {
          ctx.moveTo(x, y);
          first = false;
        } else {
          ctx.lineTo(x, y);
        }
      }
      ctx.closePath();
    }

    // ---------------------------------------------------------------- //
    // Layout helpers
    // ---------------------------------------------------------------- //
    fitSize(radius, width, height, maxSize, minSize) {
      if (maxSize === undefined) maxSize = 90.0;
      if (minSize === undefined) minSize = 0.5;
      const w = width - 24;
      const h = height - 24;
      if (radius <= 0) {
        return Math.max(minSize, Math.min(maxSize, w / FL.SQRT3, h));
      }
      const size = Math.min(w / (FL.SQRT3 * (2 * radius + 1)), h / (3 * radius + 1));
      return Math.max(minSize, Math.min(size, maxSize));
    }

    cellAt(mouse, sim, size, origin) {
      const cell = FL.pixelToHex(mouse[0] - origin[0], mouse[1] - origin[1], size);
      return sim.tiles.has(FL.cellKey(cell)) ? cell : null;
    }

    // ---------------------------------------------------------------- //
    // Static decoration so tiles do not flicker.
    // ---------------------------------------------------------------- //
    _decoration(cell) {
      const ck = FL.cellKey(cell);
      let cached = this._decor.get(ck);
      if (cached !== undefined) return cached;
      const seed = (Math.imul(cell[0], 73856093) ^ Math.imul(cell[1], 19349663) ^ 0x5eed) >>> 0;
      const rng = FL.mulberry32(seed);
      const items = [];
      for (let i = 0; i < 4; i++) {
        items.push([
          range(rng, -0.55, 0.55),
          range(rng, -0.5, 0.5),
          range(rng, 0.12, 0.3),
          range(rng, 0.0, Math.PI),
        ]);
      }
      this._decor.set(ck, items);
      return items;
    }

    // ---------------------------------------------------------------- //
    // Drawing
    // ---------------------------------------------------------------- //
    drawGrid(ctx, sim, size, origin, opts) {
      opts = opts || {};
      const lifespan = opts.lifespan;
      const deadLifespan = opts.deadLifespan;
      const ashLifespan = opts.ashLifespan;
      for (const cell of sim.cells) {
        const off = FL.hexToPixel(cell, size);
        const center = [origin[0] + off[0], origin[1] + off[1]];
        this._drawTile(
          ctx,
          cell,
          center,
          size,
          sim.tiles.get(FL.cellKey(cell)),
          lifespan,
          deadLifespan,
          ashLifespan
        );
      }
    }

    drawHover(ctx, cell, size, origin) {
      const off = FL.hexToPixel(cell, size);
      const center = [origin[0] + off[0], origin[1] + off[1]];
      this._hexPoints(ctx, center, size * 0.98);
      ctx.strokeStyle = "#f5f5eb";
      ctx.lineWidth = Math.max(2, Math.round(size * 0.08));
      ctx.stroke();
    }

    _drawTile(ctx, cell, center, size, tile, lifespan, deadLifespan, ashLifespan) {
      const colors = FL.Palette.TILE[tile.state];
      this._hexPoints(ctx, center, size * 0.98);
      ctx.fillStyle = colors.fill;
      ctx.fill();
      if (size >= 3) {
        ctx.strokeStyle = colors.edge;
        ctx.lineWidth = Math.max(1, Math.round(size * 0.06));
        ctx.stroke();
      }
      if (size < 7) return;
      const cx = center[0];
      const cy = center[1];
      if (tile.state === TS.GRASS) {
        this._drawGrass(ctx, cell, cx, cy, size, colors.detail);
      } else if (tile.state === TS.TREE) {
        this._drawTree(ctx, cx, cy, size, colors.detail);
      } else if (tile.state === TS.DEAD_TREE) {
        this._drawDeadTree(ctx, cx, cy, size, colors.detail);
      } else if (tile.state === TS.FIRE) {
        this._drawFire(ctx, cx, cy, size, colors.detail);
      } else {
        this._drawAsh(ctx, cell, cx, cy, size, colors.detail);
      }
      if (tile.state === TS.TREE && lifespan) {
        this._drawAgeRing(ctx, cx, cy, size, tile.age, lifespan, "#0e2012");
      } else if (tile.state === TS.DEAD_TREE && deadLifespan) {
        this._drawAgeRing(ctx, cx, cy, size, tile.age, deadLifespan, "#c4b08e");
      } else if (tile.state === TS.ASH && ashLifespan) {
        this._drawAgeRing(ctx, cx, cy, size, tile.age, ashLifespan, "#b0b0b4");
      }
    }

    // Icon drawing methods are defined in renderer_icons.js on the prototype.
  }

  FL.HexRenderer = HexRenderer;
})();
