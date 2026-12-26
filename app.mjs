import { Wall, FANGS, SPOOKS, WET_MS } from './wall.mjs';
import { mural, WIDTH, HEIGHT } from './mural.mjs';

const byId = id => document.getElementById(id);
const canvas = byId('wall');
const ctx = canvas.getContext('2d', { alpha: false });
const frame = ctx.createImageData(WIDTH, HEIGHT);
const crews = [null, 'Fangs', 'Spooks'];
const brushes = [...document.querySelectorAll('[data-radius]')];
const cursor = byId('cursor');
const status = message => { byId('status').textContent = message; };
const clock = () => performance.now();

let wall = new Wall(WIDTH, HEIGHT, mural());
let crew = FANGS, radius = 2, demo = null, pointer = null, keyHeld = false;
let x = WIDTH / 2, y = HEIGHT / 2;

// Precompute the masonry and two ink colors. Every visible cell has exactly
// one owner, independent of the shade used to render that cell.
const colors = [[60, 57, 82], [255, 108, 175], [61, 217, 239]];
const textures = colors.map(([r,g,b], pigment) => {
  const pixels = new Uint8ClampedArray(frame.data.length);
  for (let j = 0; j < HEIGHT; j++) {
    for (let i = 0; i < WIDTH; i++) {
      const k = j * WIDTH + i;
      const joint = j % 8 === 0 || (i + (Math.floor(j/8) % 2) * 9) % 18 === 0;
      const grain = Math.sin(k * 21.761 + Math.cos(j * 7)) * 6;
      const tint = grain - (joint ? (pigment ? 6 : 14) : 0);
      pixels.set([r+tint, g+tint, b+tint, 255], k*4);
    }
  }
  return pixels;
});

function render() {
  const board = demo?.wall ?? wall;
  for (let i = 0; i < board.pixels.length; i++) {
    const k = i * 4;
    const palette = textures[board.pixels[i]];
    frame.data[k] = palette[k];
    frame.data[k+1] = palette[k+1];
    frame.data[k+2] = palette[k+2];
    frame.data[k+3] = 255;
  }
  ctx.putImageData(frame, 0, 0);
  const scores = board.score().map(n => 100 * n / board.pixels.length);
  for (const [team, display, bar] of [[FANGS,'pink','left'],[SPOOKS,'blue','right']]) {
    const score = scores[team];
    const text = score.toFixed(1) + '%';
    if (byId(display).textContent !== text) byId(display).textContent = text;
    byId(bar).style.width = score + '%';
  }
}

function updateUndo() {
  const now = clock();
  const latest = wall.latest(crew, now);
  const undo = byId('undo');
  if (!demo && !wall.open && !latest && !undo.disabled) {
    status('The paint is dry. Add a new stroke to claim more of the wall.');
  }
  undo.disabled = !!(demo || wall.open || !latest);
  const seconds = latest ? Math.ceil((latest.expires - now) / 1000) : 0;
  const label = seconds ? 'Undo ' + seconds + 's' : 'Undo';
  if (undo.lastElementChild.textContent !== label) undo.lastElementChild.textContent = label;
}

function showBrush() {
  cursor.style.left = 100 * (x + .5) / WIDTH + '%';
  cursor.style.top = 100 * (y + .5) / HEIGHT + '%';
  cursor.style.width = 100 * (radius * 2 + 1) / WIDTH + '%';
  cursor.hidden = false;
}

function lift() {
  if (!wall.open) return;
  wall.end(clock());
  pointer = null;
  keyHeld = false;
  updateUndo();
  status(crews[crew] + ' just painted. You have ' + WET_MS / 1000 + ' seconds to undo.');
}

function select(team) {
  if (demo) return;
  lift();
  crew = team;
  document.documentElement.style.setProperty('--crew', crew === FANGS ? 'var(--pink)' : 'var(--blue)');
  byId('fangs').setAttribute('aria-pressed', String(crew === FANGS));
  byId('spooks').setAttribute('aria-pressed', String(crew === SPOOKS));
  updateUndo();
  status(crews[crew] + ' are up. Paint anywhere on the wall.');
}

function undo() {
  if (demo || wall.open) return;
  const changed = wall.undo(crew, clock());
  render();
  updateUndo();
  status(changed ? crews[crew] + ' took back one stroke. The other crew’s marks stayed put.'
                 : 'No wet strokes left for ' + crews[crew] + '.');
}

function locate(event) {
  const rect = canvas.getBoundingClientRect();
  x = Math.max(0, Math.min(WIDTH - 1, Math.floor((event.clientX-rect.left) / rect.width * WIDTH)));
  y = Math.max(0, Math.min(HEIGHT - 1, Math.floor((event.clientY-rect.top) / rect.height * HEIGHT)));
}

canvas.addEventListener('pointerdown', event => {
  if (demo || wall.open || event.button !== 0 || !event.isPrimary) return;
  pointer = event.pointerId;
  canvas.setPointerCapture(pointer);
  locate(event);
  cursor.hidden = true;
  wall.begin(crew, radius, x, y);
  updateUndo();
  render();
});
canvas.addEventListener('pointermove', event => {
  if (demo || keyHeld) return;
  if (pointer === null && event.pointerType === 'mouse') {
    locate(event);
    showBrush();
  } else if (event.pointerId === pointer) {
    locate(event);
    wall.move(x, y);
    render();
  }
});
canvas.addEventListener('pointerleave', () => { if (!keyHeld) cursor.hidden = true; });
for (const type of ['pointerup', 'pointercancel', 'lostpointercapture']) {
  canvas.addEventListener(type, event => {
    if (pointer !== event.pointerId) return;
    if (type === 'pointerup') {
      locate(event);
      wall.move(x, y);
      render();
    }
    lift();
  });
}
canvas.addEventListener('focus', showBrush);
canvas.addEventListener('blur', () => { lift(); cursor.hidden = true; });
window.addEventListener('blur', lift);
const directions = new Map([
  ['ArrowLeft',[-1,0]],['ArrowRight',[1,0]],['ArrowUp',[0,-1]],['ArrowDown',[0,1]]
]);
canvas.addEventListener('keydown', event => {
  if (demo || pointer !== null || event.ctrlKey || event.metaKey || event.altKey) return;
  if (directions.has(event.key)) {
    event.preventDefault();
    const [dx, dy] = directions.get(event.key);
    x = Math.max(0, Math.min(WIDTH-1, x + dx));
    y = Math.max(0, Math.min(HEIGHT-1, y + dy));
    if (keyHeld) { wall.move(x, y); render(); }
    showBrush();
  } else if (event.code === 'Space') {
    event.preventDefault();
    if (keyHeld) return;
    keyHeld = true;
    wall.begin(crew, radius, x, y);
    render();
    updateUndo();
    showBrush();
  } else if (event.key === '1' || event.key === '2') {
    select(Number(event.key));
  } else if (event.key.toLowerCase() === 'z' && !event.repeat) {
    undo();
  }
});
canvas.addEventListener('keyup', event => { if (event.code === 'Space' && keyHeld) lift(); });

byId('fangs').onclick = () => select(FANGS);
byId('spooks').onclick = () => select(SPOOKS);
byId('undo').onclick = undo;
for (const brush of brushes) brush.onclick = () => {
  if (wall.open || demo) return;
  radius = Number(brush.dataset.radius);
  for (const item of brushes) item.setAttribute('aria-pressed', String(item === brush));
};

function reset(blank) {
  if (demo) return;
  lift();
  wall = new Wall(WIDTH, HEIGHT, blank ? undefined : mural());
  render();
  updateUndo();
  status(blank ? 'Blank wall. First mark goes to ' + crews[crew] + '.' : 'Opening mural restored.');
}
byId('fresh').onclick = () => reset(true);
byId('restore').onclick = () => reset(false);

// The replay runs in a separate board. It uses a virtual clock so switching
// browser tabs midway through a demonstration cannot change its outcome.
function replay() {
  if (demo) cancelAnimationFrame(demo.frame);
  lift();
  const scene = new Wall(WIDTH, HEIGHT, mural());
  demo = { wall: scene };
  cursor.hidden = true;
  for (const id of ['fangs','spooks','restore']) byId(id).disabled = true;
  canvas.tabIndex = -1;
  canvas.setAttribute('aria-disabled', 'true');
  byId('editor').hidden = true;
  byId('playback').hidden = false;
  byId('demo').lastElementChild.textContent = 'Back to wall';
  status('Sample replay. Your own wall stays intact while its paint dries.');

  const instant = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const start = clock();
  let stage = -1;
  function tick(now) {
    const elapsed = Math.max(0, now-start);
    const current = Math.min(2, Math.floor(elapsed/1900));
    while (stage < current) {
      if (stage >= 0) {
        scene.move(121, stage === 0 ? 18 : 65);
        scene.end(stage*1900 + 900);
      }
      stage++;
      if (stage === 2) {
        scene.undo(FANGS, 3800);
        byId('step').textContent = 'Pink undid its stroke. Blue kept the crossing.';
      } else {
        scene.begin(stage === 0 ? FANGS : SPOOKS, 5, 58, stage === 0 ? 65 : 18);
        byId('step').textContent = stage === 0 ? 'Fangs paint a pink stripe.' : 'Spooks paint blue across it.';
      }
    }
    if (stage < 2) {
      const t = instant ? 1 : Math.min(1, (elapsed-stage*1900)/850);
      scene.move(58+Math.round(63*t), stage === 0 ? 65-Math.round(47*t) : 18+Math.round(47*t));
      demo.frame = requestAnimationFrame(tick);
    }
    render();
  }
  tick(start);
}

function returnToWall() {
  cancelAnimationFrame(demo.frame);
  demo = null;
  for (const id of ['fangs','spooks','restore']) byId(id).disabled = false;
  canvas.tabIndex = 0;
  canvas.removeAttribute('aria-disabled');
  byId('editor').hidden = false;
  byId('playback').hidden = true;
  byId('demo').lastElementChild.textContent = 'Watch undo';
  select(crew);
  render();
}

byId('demo').onclick = () => demo ? returnToWall() : replay();
byId('replay').onclick = replay;
render();
updateUndo();
setInterval(() => { if (wall.wet.length) updateUndo(); }, 200);
