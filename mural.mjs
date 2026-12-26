import { FANGS, SPOOKS } from './wall.mjs';

export const WIDTH = 240,
  HEIGHT = 112;
const asphalt = 0x24172f;
const teams = [
  null,
  [0xff659f, 0xff97b3, 0xff4e8c, 0xde316f, 0x9d245c, 0xffdaed],
  [0x4cddff, 0x9af5fb, 0x37d1f1, 0x2497dd, 0x3350b1, 0xe0ffff],
];

// The seed, masonry, two original hand-lettered tags and splashes all live
// here. Rebuilding the wall is deterministic. No background image is needed.
export function mural(height = HEIGHT) {
  let inset = 0;
  const colors = new Uint32Array(WIDTH * height);
  const owners = new Uint8Array(colors.length);
  let seed = 577;
  const random = (n) => {
    seed = (seed * 16807) % 2147483647;
    return Math.floor((seed / 2147483647) * n);
  };
  function dot(x, y, c, team = 0) {
    y += inset;
    if (x < 0 || y < 0 || x >= WIDTH || y >= height) return;
    const i = y * WIDTH + x;
    colors[i] = c;
    owners[i] = team;
  }
  function dab(x, y, r, c, team) {
    for (let j = -r; j <= r; j++)
      for (let i = -r; i <= r; i++) if (i * i + j * j <= r * r + 0.5 * r) dot(x + i, y + j, c, team);
  }
  function stroke(points, r, c, team) {
    let [x, y] = points;
    for (let i = 2; i < points.length; i += 2) {
      const a = points[i],
        b = points[i + 1],
        steps = Math.max(1, Math.abs(a - x), Math.abs(b - y));
      for (let n = 0; n <= steps; n++)
        dab(Math.round(x + ((a - x) * n) / steps), Math.round(y + ((b - y) * n) / steps), r, c, team);
      x = a;
      y = b;
    }
  }
  function star(x, y, size, c) {
    for (let n = -size; n <= size; n++) {
      const span = Math.max(0, Math.round(size * 0.47 - Math.sqrt(Math.abs(n)) * 1.4));
      stroke([x - span, y + n, x + span, y + n], 0, c);
      stroke([x + n, y - span, x + n, y + span], 0, c);
    }
  }

  const brick = [0x704159, 0x794459, 0x6c3e53, 0x60394f, 0x683d57, 0x774458, 0x7d465a];
  colors.fill(0x3d273d);
  for (let row = 0; row < height / 8; row++) {
    for (let x = -12 * (row % 2); x < WIDTH; x += 24) {
      const c = brick[random(brick.length)],
        y = row * 8;
      for (let n = 0; n < 7; n++)
        for (let i = 0; i < 23; i++) {
          if ((n === 0 || n === 6) && (i === 0 || i === 22)) continue;
          let tint = n === 0 ? 0x150b08 : n === 6 || i === 22 ? -0x180d0c : 0;
          if (random(20) === 0) tint -= 0x0d080a;
          dot(x + i, y + n, c + tint);
        }
      if (random(3) === 0) stroke([x + 3, y + 5, x + 6 + random(11), y + 5], 0, c - 0x0f0908);
      if (random(4) === 0) stroke([x + 3, y + 1, x + 4 + random(6), y + 1], 0, c + 0x140b07);
    }
  }
  const bricks = colors.slice();
  inset = Math.floor((height - HEIGHT) / 2);

  // Centerlines in wall coordinates, with a separate underline per crew.
  const tags = [
    [
      [16, 80, 21, 44, 38, 40],
      [18, 60, 32, 56],
      [34, 72, 44, 42, 49, 40, 51, 71],
      [40, 61, 50, 60],
      [60, 70, 64, 39, 73, 63, 77, 36],
      [94, 40, 90, 37, 84, 42, 80, 56, 81, 66, 88, 67, 94, 62, 95, 53, 90, 54],
      [113, 34, 107, 35, 101, 42, 102, 48, 111, 53, 110, 61, 100, 67],
      [33, 82, 68, 76, 96, 74, 82, 79],
    ],
    [
      [144, 39, 136, 37, 130, 42, 129, 49, 140, 57, 139, 64, 134, 68, 126, 67],
      [148, 77, 151, 42, 159, 41, 163, 47, 162, 54, 157, 58, 150, 58],
      [177, 43, 172, 44, 168, 53, 167, 65, 170, 70, 175, 70, 181, 60, 182, 49, 177, 43],
      [196, 43, 190, 46, 187, 56, 187, 67, 191, 71, 196, 69, 201, 56, 201, 46, 196, 43],
      [210, 40, 206, 72],
      [223, 41, 209, 56, 219, 73],
      [239, 45, 235, 44, 228, 51, 231, 58, 237, 64, 236, 72, 228, 76],
      [158, 80, 192, 78, 223, 84, 208, 85],
    ],
  ];
  for (const team of [FANGS, SPOOKS]) {
    const palette = teams[team];
    const side = (x) => (team === FANGS ? x : WIDTH - 1 - x);

    const lines = tags[team - 1].map((path) =>
      path.map((v, i) => {
        if (team === FANGS) return v;
        return i % 2 ? v - 1 : Math.round(125 + (v - 125) * 0.905);
      })
    );
    // Dry overspray and the long slashes behind each piece.
    for (let n = 0; n < 620; n++) {
      const x = side(random(116)),
        y = 10 + random(89);
      if (random(46) < Math.abs(y - 54)) continue;
      dab(x, y, n % 57 === 0 ? 2 : n % 18 === 0 ? 1 : 0, palette[random(2) ? 3 : 4], team);
    }
    for (const [x, y, u, v, r] of [
      [-10, 40, 80, 26, 1],
      [-3, 78, 99, 32, 3],
      [-5, 84, 78, 56, 1],
      [3, 93, 109, 65, 0],
      [30, 29, 78, 25, 0],
      [56, 29, 87, 18, 0],
    ]) {
      stroke([side(x), y, side(u), v], r, palette[team === FANGS ? 3 : 4], team);
    }
    for (const x of [13, 23, 40, 58, 75, 80, 101, 107]) {
      const y = 75 + random(24);
      stroke([side(x), 57, side(x), y], 0, palette[3], team);
      dab(side(x), y, 1, palette[2], team);
    }

    // Build an outlined shadow first, then shade the top and lower edges
    // from the silhouette so strokes join cleanly at every corner.
    const pass = (r, dy, c, owner) =>
      lines.forEach((path, n) => {
        stroke(
          path.map((v, i) => (i % 2 ? v + dy : v)),
          n === lines.length - 1 ? r - 2 : r,
          c,
          owner
        );
      });
    pass(9, 3, palette[1], team);
    pass(8, 3, asphalt);
    pass(7, 0, asphalt);
    // Ink a separate keyline around each letter, including where they
    // overlap. Keep the underline behind the word.
    const glyphs = team === FANGS ? [[0, 1], [4], [2, 3], [5], [6]] : [[0], [1], [2], [3], [6], [4, 5]];
    const mask = new Uint8Array(colors.length);
    const fillMarker = 0x010101;
    const last = lines[lines.length - 1];
    stroke(last, 2, fillMarker, team);
    for (const group of glyphs) {
      for (const i of group) stroke(lines[i], 6, asphalt);
      for (const i of group) stroke(lines[i], team === SPOOKS && i === 5 ? 3 : 4, fillMarker, team);
    }
    for (let k = 0; k < mask.length; k++) if (colors[k] === fillMarker) mask[k] = 1;
    for (let k = 0; k < mask.length; k++) {
      if (!mask[k]) continue;
      const x = k % WIDTH,
        y = Math.floor(k / WIDTH) - inset;
      const band = y + Math.floor(x / 6) * (team === FANGS ? 1 : -0.35);
      const edge = team === FANGS ? 63 : 45;
      let fill = band < edge - 7 ? 1 : band < edge + 6 ? 0 : 2;
      if (!mask[k + WIDTH * 2 + 1]) fill = 3;
      if (!mask[k + WIDTH]) fill = 4;
      if (!mask[k - WIDTH - 1] && mask[k + WIDTH * 3]) fill = 5;
      if (fill === 0 && random(30) === 0) fill = 1;
      colors[k] = palette[fill];
    }
    for (const [x, y] of [
      [7, 28],
      [25, 91],
      [74, 18],
      [91, 86],
      [110, 22],
      [6, 69],
    ]) {
      star(side(x), y + random(6), random(4) + 2, random(2) ? palette[1] : 0xffedcd);
    }
  }
  // The crown above Fangs and a little halo above Spooks.
  stroke([20, 33, 14, 21, 24, 25, 26, 15, 32, 23, 40, 15, 37, 28, 20, 33], 2, asphalt);
  stroke([20, 33, 14, 21, 24, 25, 26, 15, 32, 23, 40, 15, 37, 28, 20, 33], 1, 0xffcf50);
  stroke([175, 27, 182, 24, 197, 23, 206, 25, 208, 28, 201, 30, 188, 31, 177, 30, 175, 27], 2, asphalt);
  stroke([175, 27, 182, 24, 197, 23, 206, 25, 208, 28, 201, 30, 188, 31, 177, 30, 175, 27], 1, 0xffda6e);
  star(203, 22, 4, 0xfff7d0);
  star(13, 20, 3, 0xfff7d0);
  // A few flecks of fresh paint running off the lower outlines.
  for (const [u, v, len] of [
    [14, 82, 9],
    [40, 82, 15],
    [43, 84, 9],
    [66, 80, 7],
    [87, 80, 11],
    [105, 69, 8],
    [134, 73, 9],
    [146, 79, 12],
    [177, 81, 7],
    [194, 81, 16],
    [197, 84, 9],
    [218, 82, 11],
  ]) {
    const t = u < WIDTH / 2 ? FANGS : SPOOKS;
    stroke([u, v, u, v + len], 0, teams[t][2], t);
    dab(u, v + len, 1, teams[t][2], t);
  }
  // Equal opening territory. Give the smaller tag enough extra overspray
  // to start both crews on exactly the same number of painted cells.
  const lead = owners.reduce((diff, cell) => diff + (cell === FANGS ? 1 : cell === SPOOKS ? -1 : 0), 0);
  const side = lead > 0 ? SPOOKS : FANGS;
  const stray = [];
  for (let y = 23; y < 92; y++) {
    for (let d = 2; d < WIDTH / 2 - 4; d++) {
      const x = side === FANGS ? d : WIDTH - 1 - d;
      const index = (y + inset) * WIDTH + x;
      if (colors[index] === bricks[index]) stray.push(index);
    }
  }
  for (let i = 0; i < Math.abs(lead) && stray.length; i++) {
    const j = random(stray.length);
    const index = stray[j];
    stray[j] = stray[stray.length - 1];
    stray.pop();
    colors[index] = teams[side][random(4) === 0 ? 3 : 4];
    owners[index] = side;
  }
  return { colors, owners, bricks };
}
