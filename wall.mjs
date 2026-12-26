// A stroke stays reversible for 12 seconds after the brush lifts.
export const WET_MS = 12_000;
export const FANGS = 1,
  SPOOKS = 2;

export class Wall {
  constructor(width, height, mural = new Uint8Array(width * height)) {
    this.width = width;
    this.height = height;
    this.base = mural.slice();
    this.pixels = mural.slice();
    this.wet = [];
    this.open = null;
  }

  // The oldest strokes dry first. Folding them into the base changes
  // what a future undo reveals, never what is visible right now.
  dry(now) {
    while (this.wet.length && this.wet[0].expires <= now) {
      this.apply(this.wet.shift(), this.base);
    }
  }

  apply(stroke, surface) {
    for (const i of stroke.cells) surface[i] = stroke.crew;
  }

  begin(crew, radius, x, y) {
    if (this.open) throw new Error('Finish the current stroke first.');
    this.open = { crew, radius, cells: new Set(), x, y };
    this.move(x, y);
  }

  // Interpolate to prevent gaps between sparse touch or pointer samples.
  move(x, y) {
    const stroke = this.open;
    if (!stroke) return;
    const { x: x0, y: y0, radius, crew } = stroke;
    const steps = Math.max(1, Math.abs(x - x0), Math.abs(y - y0));
    for (let i = 1; i <= steps; i++) {
      const cx = Math.round(x0 + ((x - x0) * i) / steps);
      const cy = Math.round(y0 + ((y - y0) * i) / steps);
      for (let dy = -radius; dy <= radius; dy++) {
        for (let dx = -radius; dx <= radius; dx++) {
          if (dx * dx + dy * dy > radius * radius) continue;
          const u = cx + dx,
            v = cy + dy;
          if (u < 0 || v < 0 || u >= this.width || v >= this.height) continue;
          const idx = v * this.width + u;
          stroke.cells.add(idx);
          this.pixels[idx] = crew;
        }
      }
    }
    stroke.x = x;
    stroke.y = y;
  }

  end(now) {
    this.dry(now);
    if (this.open?.cells.size) this.wet.push({ ...this.open, expires: now + WET_MS });
    this.open = null;
  }

  latest(crew, now) {
    this.dry(now);
    return this.wet.findLast((s) => s.crew === crew);
  }

  undo(crew, now) {
    if (this.open) return false;
    const last = this.latest(crew, now);
    if (!last) return false;
    // Rebuild from the dry layer instead of restoring a snapshot. An older
    // mark can disappear underneath a newer one without disturbing it.
    this.wet.splice(this.wet.indexOf(last), 1);
    this.pixels.set(this.base);
    for (const stroke of this.wet) this.apply(stroke, this.pixels);
    return true;
  }

  score(undercoat) {
    const totals = [0, 0, 0];
    for (let i = 0; i < this.pixels.length; i++) totals[this.pixels[i] || undercoat?.[i] || 0]++;
    return totals;
  }
}
