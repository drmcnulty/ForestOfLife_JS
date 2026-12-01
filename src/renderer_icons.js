/* Per-state icon and age-ring drawing, attached to HexRenderer.prototype.
 * Split out of renderer.js to keep each source file small. */
(function () {
  "use strict";
  const FL = (window.FL = window.FL || {});
  const HexRenderer = FL.HexRenderer;

  const proto = HexRenderer.prototype;

  proto._polygon = function (ctx, pts, color) {
    ctx.beginPath();
    ctx.moveTo(pts[0][0], pts[0][1]);
    for (let i = 1; i < pts.length; i++) ctx.lineTo(pts[i][0], pts[i][1]);
    ctx.closePath();
    ctx.fillStyle = color;
    ctx.fill();
  };

  proto._line = function (ctx, a, b, color, width) {
    ctx.beginPath();
    ctx.moveTo(a[0], a[1]);
    ctx.lineTo(b[0], b[1]);
    ctx.strokeStyle = color;
    ctx.lineWidth = width;
    ctx.lineCap = "round";
    ctx.stroke();
  };

  proto._circle = function (ctx, x, y, r, color) {
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fillStyle = color;
    ctx.fill();
  };

  proto._drawGrass = function (ctx, cell, cx, cy, size, color) {
    const width = Math.max(1, Math.round(size * 0.07));
    for (const d of this._decoration(cell).slice(0, 3)) {
      const dx = d[0], dy = d[1], length = d[2], angle = d[3];
      const baseX = cx + dx * size;
      const baseY = cy + dy * size;
      const tipX = baseX + Math.cos(angle - Math.PI / 2) * length * size;
      const tipY = baseY - length * size;
      this._line(ctx, [baseX, baseY], [tipX, tipY], color, width);
    }
  };

  proto._drawTree = function (ctx, cx, cy, size, color) {
    this._polygon(ctx, [
      [cx, cy - 0.62 * size],
      [cx - 0.4 * size, cy + 0.18 * size],
      [cx + 0.4 * size, cy + 0.18 * size],
    ], color);
    this._polygon(ctx, [
      [cx, cy - 0.3 * size],
      [cx - 0.3 * size, cy + 0.46 * size],
      [cx + 0.3 * size, cy + 0.46 * size],
    ], color);
    ctx.fillStyle = "#3a2c1e";
    ctx.fillRect(
      Math.round(cx - size * 0.07),
      Math.round(cy + 0.4 * size),
      Math.round(size * 0.14),
      Math.round(size * 0.22)
    );
  };

  proto._drawDeadTree = function (ctx, cx, cy, size, color) {
    const width = Math.max(1, Math.round(size * 0.1));
    this._line(ctx, [cx, cy + 0.55 * size], [cx, cy - 0.55 * size], color, width);
    this._line(ctx, [cx, cy - 0.05 * size], [cx - 0.38 * size, cy - 0.42 * size], color, width);
    this._line(ctx, [cx, cy - 0.18 * size], [cx + 0.36 * size, cy - 0.52 * size], color, width);
    this._line(ctx, [cx, cy + 0.22 * size], [cx - 0.32 * size, cy + 0.02 * size], color, width);
  };

  proto._drawFire = function (ctx, cx, cy, size, color) {
    this._polygon(ctx, [
      [cx, cy - 0.62 * size],
      [cx + 0.26 * size, cy - 0.16 * size],
      [cx + 0.16 * size, cy + 0.1 * size],
      [cx + 0.34 * size, cy + 0.42 * size],
      [cx - 0.3 * size, cy + 0.42 * size],
      [cx - 0.14 * size, cy - 0.06 * size],
      [cx - 0.26 * size, cy - 0.22 * size],
    ], color);
    this._circle(ctx, cx, cy + 0.16 * size, Math.max(1, Math.round(size * 0.16)), "#ffeeaa");
  };

  proto._drawAsh = function (ctx, cell, cx, cy, size, color) {
    const radius = Math.max(1, Math.round(size * 0.08));
    for (const d of this._decoration(cell)) {
      this._circle(ctx, cx + d[0] * size, cy + d[1] * size, radius, color);
    }
  };

  proto._drawAgeRing = function (ctx, cx, cy, size, age, lifespan, ringColour) {
    const fraction = Math.min(1.0, Math.max(0.0, age / Math.max(1, lifespan)));
    if (fraction <= 0.0) return;
    const radius = Math.round(size * 0.82);
    const start = 1.5 * Math.PI - 2.0 * Math.PI * fraction;
    const end = 1.5 * Math.PI;
    ctx.beginPath();
    ctx.arc(cx, cy, radius, start, end, false);
    ctx.strokeStyle = ringColour;
    ctx.lineWidth = Math.max(1, Math.round(size * 0.1));
    ctx.stroke();
  };
})();
