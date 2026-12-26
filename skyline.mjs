// Draw in whole pixels. The skyline meets the roof at its actual height, even
// on a narrow screen. A resize redraws only the scenery, never the paint.
export function skyline(canvas, roof) {
  const ctx = canvas.getContext('2d', { alpha: false });
  function draw() {
    const pixel = Math.max(1.7, Math.min(3.4, innerWidth / 435));
    const w = (canvas.width = Math.round(canvas.clientWidth / pixel));
    const h = (canvas.height = Math.round(canvas.clientHeight / pixel));
    const top = Math.round((roof.getBoundingClientRect().top - canvas.getBoundingClientRect().top) / pixel);
    let seed = 132;
    const rand = (n) => {
      seed = (seed * 16807) % 2147483647;
      return Math.floor((seed / 2147483647) * n);
    };
    function box(x, y, width, height, color) {
      ctx.fillStyle = color;
      ctx.fillRect(Math.round(x), Math.round(y), width, height);
    }
    function line(x, y, u, v, color) {
      const n = Math.max(1, Math.abs(x - u), Math.abs(y - v));
      for (let i = 0; i <= n; i++) box(x + ((u - x) * i) / n, y + ((v - y) * i) / n, 1, 1, color);
    }
    // A stepped dusk sky, a low sun and broken cloud banks.
    const sky = ctx.createLinearGradient(0, 0, 0, top * 1.18);
    for (const [at, color] of [
      [0, '#372054'],
      [0.26, '#80447d'],
      [0.53, '#df7191'],
      [0.78, '#ff9c74'],
      [1, '#ffc987'],
    ])
      sky.addColorStop(at, color);
    box(0, 0, w, h, sky);
    for (let n = 0; n < w * 0.18; n++) {
      const x = rand(w),
        y = rand(top * 0.48);
      box(x, y, 1, 1, '#ffe1be88');
      if (n % 12 === 0) {
        box(x, y - 1, 1, 3, '#ffe8c5');
        box(x - 1, y, 3, 1, '#ffd7be');
      }
    }
    const sunX = Math.round(w * (w < 300 ? 0.825 : 0.752));
    const sunY = Math.round(top * 0.68),
      rad = Math.max(13, Math.round(top * 0.185));
    const halo = ctx.createRadialGradient(sunX, sunY, rad, sunX, sunY, rad * 3);
    halo.addColorStop(0, '#ffbc56aa');
    halo.addColorStop(1, '#ff906000');
    box(0, 0, w, top * 2, halo);
    for (let y = -rad; y <= rad; y++) {
      const dx = Math.round(Math.sqrt(rad * rad - y * y));
      box(sunX - dx, sunY + y, 2 * dx + 1, 1, y > rad / 2 ? '#ffdd89' : '#fff2ac');
    }
    for (let i = 0; i < w / 16; i++) {
      const x = rand(w + 32) - 30,
        y = Math.floor(top * 0.25) + rand(top * 0.6);
      const base = y > top * 0.58 ? '#f18582' : '#ad5585';
      const light = y > top * 0.58 ? '#ffbb8a' : '#db7594';
      for (let j = 0; j < 5; j++) {
        const u = x + rand(25),
          height = 1 + rand(4);
        box(u, y - height, 4 + rand(18), height, base);
      }
      box(x - 2, y, 18 + rand(38), 1, light);
      box(x + rand(22), y + 2, 14 + rand(14), 1, light);
    }
    const ink = '#19122d',
      night = '#120f20';
    function tower(x, y, c) {
      box(x - 6, y - 12, 12, 10, c);
      box(x - 7, y - 13, 14, 1, c);
      for (let i = 0; i < 4; i++) box(x - 6 + i * 2, y - 14 - i, 13 - i * 4, 1, c);
      box(x - 5, y - 2, 1, 6, c);
      box(x + 4, y - 2, 1, 6, c);
      line(x - 5, y - 2, x + 4, y + 3, c);
      line(x + 4, y - 2, x - 5, y + 3, c);
      box(x - 5, y - 11, 1, 8, '#ffae903d');
    }
    const layers = [
      [0.81, '#ac5373', '#f79881', '#ffbd8f'],
      [0.92, '#763d68', '#a45477', '#ffb089'],
      [1.08, '#462955', '#774174', '#ffb490'],
      [1.29, '#291c40', '#422951', '#f894a6'],
      [1.75, ink, '#2e2044', '#90547b'],
    ];
    layers.forEach(([height, c, side, lit], i) => {
      let x = -6;
      while (x < w) {
        const width = 6 + rand(12 + i * 4) + i * 2;
        const y = Math.floor(top * height) + rand(18 + i * 6) - 11 - i * 2;
        box(x, y, width, h, c);
        box(x, y, width, 1, side);
        box(x + (x > w / 2 ? 0 : width - 3), y + 1, 3, h, side);
        if (rand(3)) box(x + 2, y - rand(6), Math.max(2, width - 7), 6, c);
        if (rand(4) === 0) {
          const a = x + Math.floor(width / 2),
            b = y - 9 - rand(9);
          box(a, b, 1, y - b, c);
          box(a - 2, b + 3, 5, 1, c);
          box(a, b, 1, 1, '#ffad80');
        }
        const pane = i < 2 ? 1 : 2;
        for (let u = 3; u < width - 4; u += pane + 2)
          for (let v = y + 4; v < h; v += pane + 3) {
            if (rand(5) === 0) box(x + u, v, pane, pane + 1, rand(5) ? lit : '#ffda96');
            else if (rand(4) === 0) box(x + u, v, pane, pane + 1, side);
          }
        if (i === 2 && width > 18 && rand(6) === 0) tower(x + 9, y - 3, c);
        x += width - 1;
      }
    });
    const near = w < 300 ? 5 : Math.ceil(w * 0.048);
    for (const left of [true, false]) {
      const s = left ? 1 : -1,
        x = left ? near : w - near;
      const y = Math.floor(top * (left ? 0.45 : 0.55));
      box(x - 1, y, 3, h, ink);
      box(x + s, y + 2, 1, h, '#44254b');
      for (const dy of [5, 9]) {
        box(x - 7, y + dy, 15, 2, ink);
        for (const a of [-6, -3, 3, 6]) box(x + a, y + dy - 2, 1, 2, ink);
      }
      for (const [span, dy, dip] of [
        [0.31, 6, 11],
        [0.31, 9, 15],
        [0.24, 6, 23],
      ]) {
        const n = Math.ceil(w * span);
        for (let j = 0; j <= n; j++) {
          const t = j / n;
          box(x + j * s, y + dy + dip * 4 * t * (1 - t) + (top * 0.83 - y) * t, 1, 1, ink);
        }
        for (let k = 0; k < near; k++) box(x - k * s, y + dy + 0.25 * k, 1, 1, ink);
      }
      if (left && w >= 300) {
        const a = Math.floor(w * 0.157);
        const b = Math.floor(top * 0.76);
        box(a - 12, b, 24, h, ink);
        box(a - 13, b, 26, 1, '#74406d');
        tower(a, b - 3, ink);
      }
      const ledge = Math.floor(top + (h - top) * 0.64);
      box(left ? 0 : w - 60, ledge, 60, h, night);
      box(left ? 0 : w - 60, ledge, 60, 2, '#543052');
      for (let i = 0; i < 12; i++) box(x + s * rand(48), ledge + rand(44), rand(14) + 2, 1, '#282039');
      for (let j = 0; j < 8; j++) box(x + j * s * 7, ledge - 8, 1, 8, ink);
      box(left ? 0 : x - 49, ledge - 8, near + 50, 1, ink);
    }
    const edge = ctx.createLinearGradient(0, h * 0.7, 0, h);
    edge.addColorStop(0, '#120f2000');
    edge.addColorStop(1, night);
    box(0, 0, w, h, edge);
  }
  new ResizeObserver(draw).observe(canvas);
  draw();
}
