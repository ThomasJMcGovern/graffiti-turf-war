import { FANGS, SPOOKS } from './wall.mjs';

export const WIDTH = 180, HEIGHT = 84;

// Original 21-cell stamps. Dots are holes in the paint.
const cat = [
  '##.................##',
  '####.............####',
  '######.........######',
  '##..#############..##',
  '###..###########..###',
  '#####################',
  '#####################',
  '###..###########..###',
  '###....#######....###',
  '###......###......###',
  '.###.....###.....###.',
  '.###################.',
  '..#######...#######..',
  '...###.###.###.###...',
  '....###...#...###....',
  '......#########......',
  '.........###.........',
];
const ghost = [
  '.......#######.......',
  '.....###########.....',
  '....#############....',
  '...###############...',
  '..#################..',
  '..####..#####..####..',
  '..###....###....###..',
  '..###....###....###..',
  '.####....###....####.',
  '.#####..#####..#####.',
  '.###################.',
  '.########...########.',
  '########.....########',
  '#########...#########',
  '#####################',
  '####..#####..#####..#',
  '##......#......##....',
];

export function mural() {
  const paint = new Uint8Array(WIDTH * HEIGHT);
  const dot = (x, y, pigment) => {
    if (x >= 0 && y >= 0 && x < WIDTH && y < HEIGHT) paint[y * WIDTH + x] = pigment;
  };
  let seed = 193;
  function random() {
    seed = (seed * 16807) % 2147483647;
    return seed / 2147483647;
  }
  function dab(x, y, r, c) {
    for (let j = -r; j <= r; j++) {
      for (let i = -r; i <= r; i++) {
        if (i*i + j*j <= r*r) dot(x+i, y+j, c);
      }
    }
  }
  function line(x0, y0, x1, y1, r, c) {
    const steps = Math.max(1, Math.abs(x1-x0), Math.abs(y1-y0));
    for (let i = 0; i <= steps; i++) {
      dab(Math.round(x0+(x1-x0)*i/steps), Math.round(y0+(y1-y0)*i/steps), r, c);
    }
  }
  for (const team of [FANGS, SPOOKS]) {
    const mirror = x => team === FANGS ? x : WIDTH - 1 - x;
    const center = mirror(42);
    // Splatter, slashes, a ring and ragged drips.
    for (let n = 0; n < 210; n++) {
      const x = Math.floor(random() * 84), y = Math.floor(random() * HEIGHT);
      if (Math.hypot(x-42,y-41) > 29) dab(mirror(x),y,n%10 === 0 ? 1 : 0,team);
    }
    for (const [x,y,u,v,r] of [[-5,52,76,14,2],[-5,61,73,34,3],[8,69,82,47,2],[1,40,55,11,0],[18,74,67,62,1]]) {
      line(mirror(x),y,mirror(u),v,r,team);
    }
    dab(center,41,29,team);
    dab(center,41,27,0);
    for (const x of [9,18,26,37,47,53,68,73]) {
      const y = Math.round(x<18?60-x*.33:41+Math.sqrt(Math.max(0,29**2-(x-42)**2)));
      const tip = Math.min(HEIGHT-2, y+3+Math.floor(random()*10));
      line(mirror(x),y,mirror(x),tip,0,team);
      dab(mirror(x),tip,1,team);
    }
    const stamp = team === FANGS ? cat : ghost;
    stamp.forEach((row,y) => [...row].forEach((mark,x) => {
      if (mark !== '#') return;
      for (let i = 0; i < 2; i++) for (let j = 0; j < 2; j++) {
        dot(center - 21 + x*2+i, 24 + y*2+j,team);
      }
    }));
    for (const [x,y,r] of [[11,18,5],[64,10,3],[76,63,4],[6,73,2]]) {
      dab(mirror(x),y,r+1,0);
      line(mirror(x-r),y,mirror(x+r),y,0,team);
      line(mirror(x),y-r,mirror(x),y+r,0,team);
      dab(mirror(x),y,1,team);
    }
  }
  // The dividing bolt is deliberately easy to paint over.
  for (const [x,y,u,v,r,c] of [[97,18,84,42,2,FANGS],[84,42,96,40,2,FANGS],[96,40,82,65,2,SPOOKS]]) {
    line(x,y,u,v,r,c);
  }
  return paint;
}
