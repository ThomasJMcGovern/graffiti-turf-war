import { Wall, FANGS, SPOOKS, WET_MS } from './wall.mjs';
import { mural, WIDTH, HEIGHT as STANDARD_HEIGHT } from './mural.mjs';

import { skyline } from './skyline.mjs';
import { paintLettering } from './lettering.mjs';

const byId = (id) => document.getElementById(id);
const canvas = byId('wall');
// Give fingers more room above and below the tags. Keep the pixel grid
// fixed across rotation so existing strokes and their timers survive.
const tall = matchMedia('(max-width: 620px) and (orientation: portrait)').matches;
const HEIGHT = tall ? 160 : STANDARD_HEIGHT;
if (tall) document.querySelector('main').classList.add('tall');
canvas.height = HEIGHT;
const ctx = canvas.getContext('2d', { alpha: false });
const frame = ctx.createImageData(WIDTH, HEIGHT);
const crews = [null, 'Fangs', 'Spooks'];
const brushes = [...document.querySelectorAll('[data-radius]')];
const cursor = byId('cursor');
const status = (message) => {
  byId('status').textContent = message;
};
const clock = () => performance.now();

const art = mural(HEIGHT);
let wall = new Wall(WIDTH, HEIGHT),
  blank = false;
let crew = FANGS,
  radius = 3,
  demo = null,
  pointer = null,
  keyHeld = false;
let x = WIDTH / 2,
  y = HEIGHT / 2;

function render() {
  const board = demo?.wall ?? wall;
  const hasMural = !!demo || !blank;
  const backdrop = hasMural ? art.colors : art.bricks;
  for (let i = 0; i < board.pixels.length; i++) {
    const k = i * 4;
    const pigment = board.pixels[i];
    const color = pigment === FANGS ? 0xff659f : pigment === SPOOKS ? 0x4cddff : backdrop[i];
    const row = Math.floor(i / WIDTH);
    const joint = row % 8 === 7 || (i + Math.floor(row / 8) * 12) % 24 === 23;
    const shadow = row < 3 ? 28 : row > HEIGHT - 5 ? 16 : 0;
    const grain = (((i * 79) ^ ((i >> 3) * 117)) % 11) - 5;
    const tint = grain - shadow - (joint && (pigment || (hasMural && art.owners[i])) ? 10 : 0);
    frame.data[k] = (color >> 16) + tint;
    frame.data[k + 1] = ((color >> 8) & 255) + tint;
    frame.data[k + 2] = (color & 255) + tint;
    frame.data[k + 3] = 255;
  }
  ctx.putImageData(frame, 0, 0);
  const scores = board.score(hasMural ? art.owners : undefined).map((n) => (100 * n) / board.pixels.length);
  for (const [team, display, bar] of [
    [FANGS, 'pink', 'left'],
    [SPOOKS, 'blue', 'right'],
  ]) {
    const score = scores[team];
    const text = score.toFixed(1) + '%';
    if (byId(display).textContent !== text) byId(display).textContent = text;
    byId(bar).style.width = score + '%';
  }
}

let expiry = 0;
function updateUndo() {
  clearTimeout(expiry);
  const now = clock();
  const undo = byId('undo');
  const latest = wall.latest(crew, now);
  if (!demo && !wall.open && !latest && !undo.disabled) status('Paint dried. Drag to start another tag.');
  undo.disabled = !!(demo || wall.open || !latest);
  const seconds = latest ? Math.ceil((latest.expires - now) / 1000) : 0;
  const label = seconds ? 'Undo ' + seconds + 's' : 'Undo';
  if (undo.lastElementChild.textContent !== label) {
    undo.lastElementChild.textContent = label;
  }
  undo.setAttribute(
    'aria-label',
    'Undo latest wet stroke for ' + crews[crew] + (seconds ? ', ' + seconds + ' seconds left' : '')
  );
  for (const team of [FANGS, SPOOKS]) {
    const stroke = wall.latest(team, now);
    const bar = byId(team === FANGS ? 'wet-fangs' : 'wet-spooks');
    bar.hidden = !stroke || !!demo;
    if (!bar.hidden) bar.style.width = (76 * (stroke.expires - now)) / WET_MS + '%';
  }
  if (wall.wet.length && !demo) expiry = setTimeout(updateUndo, 120);
}

function showBrush() {
  if (demo) return;
  cursor.style.left = (100 * (x + 0.5)) / WIDTH + '%';
  cursor.style.top = (100 * (y + 0.5)) / HEIGHT + '%';
  cursor.style.width = (100 * (radius * 2 + 1)) / WIDTH + '%';
  cursor.hidden = false;
}

function lift() {
  if (!wall.open) return;
  wall.end(clock());
  pointer = null;
  keyHeld = false;
  updateUndo();
  status(crews[crew] + ' painted. Switch sides or undo.');
}

function highlight(team) {
  byId('fangs').setAttribute('aria-pressed', String(team === FANGS));
  byId('spooks').setAttribute('aria-pressed', String(team === SPOOKS));
}

function select(team) {
  if (demo) return;
  lift();
  crew = team;
  document.documentElement.style.setProperty('--crew', crew === FANGS ? 'var(--pink)' : 'var(--blue)');
  highlight(crew);
  updateUndo();
  status(crews[crew] + ' are up. Paint anywhere on the wall.');
}

function undo() {
  if (demo || wall.open) return;
  const changed = wall.undo(crew, clock());
  render();
  updateUndo();
  status(
    changed
      ? crews[crew] + ' undid a stroke. The other crew’s paint stayed.'
      : 'No wet strokes left for ' + crews[crew] + '.'
  );
}

function locate(event) {
  const rect = canvas.getBoundingClientRect();
  x = Math.max(0, Math.min(WIDTH - 1, Math.floor(((event.clientX - rect.left) / rect.width) * WIDTH)));
  y = Math.max(0, Math.min(HEIGHT - 1, Math.floor(((event.clientY - rect.top) / rect.height) * HEIGHT)));
}

canvas.addEventListener('pointerdown', (event) => {
  if (demo || wall.open || event.button !== 0 || !event.isPrimary) return;
  pointer = event.pointerId;
  canvas.setPointerCapture(pointer);
  locate(event);
  showBrush();
  wall.begin(crew, radius, x, y);
  updateUndo();
  render();
});
canvas.addEventListener('pointermove', (event) => {
  if (demo || keyHeld) return;
  if (pointer === null && event.pointerType !== 'touch') {
    locate(event);
    showBrush();
  } else if (event.pointerId === pointer) {
    locate(event);
    showBrush();
    wall.move(x, y);
    render();
  }
});
canvas.addEventListener('pointerleave', () => {
  if (!keyHeld) cursor.hidden = true;
});
for (const type of ['pointerup', 'pointercancel', 'lostpointercapture']) {
  canvas.addEventListener(type, (event) => {
    if (pointer !== event.pointerId) return;
    if (type === 'pointerup') {
      locate(event);
      wall.move(x, y);
      render();
    }
    lift();
    if (event.pointerType === 'touch' || type !== 'pointerup' || !canvas.matches(':hover'))
      cursor.hidden = true;
    else showBrush();
  });
}
canvas.addEventListener('focus', () => {
  if (canvas.matches(':focus-visible')) showBrush();
});
canvas.addEventListener('blur', () => {
  lift();
  cursor.hidden = true;
});
window.addEventListener('blur', lift);
const directions = new Map([
  ['ArrowLeft', [-1, 0]],
  ['ArrowRight', [1, 0]],
  ['ArrowUp', [0, -1]],
  ['ArrowDown', [0, 1]],
]);
canvas.addEventListener('keydown', (event) => {
  if (demo || pointer !== null || event.ctrlKey || event.metaKey || event.altKey) return;
  if (directions.has(event.key)) {
    event.preventDefault();
    const [dx, dy] = directions.get(event.key);
    x = Math.max(0, Math.min(WIDTH - 1, x + dx));
    y = Math.max(0, Math.min(HEIGHT - 1, y + dy));
    if (keyHeld) {
      wall.move(x, y);
      render();
    }
    showBrush();
  } else if (event.code === 'Space') {
    event.preventDefault();
    if (keyHeld) return;
    keyHeld = true;
    wall.begin(crew, radius, x, y);
    render();
    updateUndo();
    showBrush();
  }
});
document.addEventListener('keydown', (event) => {
  if (
    event.defaultPrevented ||
    demo ||
    pointer !== null ||
    keyHeld ||
    event.repeat ||
    event.altKey ||
    event.shiftKey ||
    document.querySelector('dialog[open]') ||
    event.target.closest('input,textarea,select,[contenteditable]')
  )
    return;
  if (event.key.toLowerCase() === 'z') {
    event.preventDefault();
    undo();
  } else if (!event.ctrlKey && !event.metaKey && (event.key === '1' || event.key === '2'))
    select(Number(event.key));
});
canvas.addEventListener('keyup', (event) => {
  if (event.code === 'Space' && keyHeld) lift();
});

byId('fangs').onclick = () => select(FANGS);
byId('spooks').onclick = () => select(SPOOKS);
byId('undo').onclick = undo;
for (const brush of brushes)
  brush.onclick = () => {
    if (wall.open || demo) return;
    radius = Number(brush.dataset.radius);
    for (const item of brushes) item.setAttribute('aria-pressed', String(item === brush));
  };

function reset(empty) {
  if (demo) return;
  lift();
  blank = empty;
  wall = new Wall(WIDTH, HEIGHT);
  render();
  updateUndo();
  status(blank ? 'Blank wall. First mark goes to ' + crews[crew] + '.' : 'Opening mural restored.');
}
function openDialog(id) {
  const dialog = byId(id);
  dialog.returnValue = '';
  dialog.showModal();
}
byId('fresh').onclick = () => openDialog('confirm');
byId('confirm').onclose = () => {
  const choice = byId('confirm').returnValue;
  if (choice === 'restore' || choice === 'blank') reset(choice === 'blank');
};
byId('help').onclick = () => openDialog('instructions');
byId('instructions').onclose = () => {
  if (byId('instructions').returnValue === 'replay') {
    byId('demo').focus({ preventScroll: true });
    replay();
  }
};

// The replay runs in a separate board. It uses a virtual clock so switching
// browser tabs midway through a demonstration cannot change its outcome.
function replay() {
  if (demo) cancelAnimationFrame(demo.frame);
  lift();
  const scene = new Wall(WIDTH, HEIGHT);
  const low = HEIGHT / 2 + 31,
    high = HEIGHT / 2 - 31;
  demo = { wall: scene };
  cursor.hidden = true;
  for (const id of ['fangs', 'spooks', 'learn']) byId(id).disabled = true;
  canvas.tabIndex = -1;
  canvas.setAttribute('aria-disabled', 'true');
  byId('editor').hidden = true;
  byId('playback').hidden = false;
  byId('demo').lastElementChild.textContent = 'Back to wall';
  byId('mode').textContent = 'Replay';
  byId('demo').setAttribute('aria-pressed', 'true');
  updateUndo();
  status('Your wall stays put while the paint dries.');

  const instant = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const start = clock();
  let stage = -1;
  let previous = -1;
  function tick(now) {
    const elapsed = Math.max(0, now - start);
    const current = Math.min(2, Math.floor(elapsed / 1900));
    const run = instant ? 1 : Math.min(1, (elapsed - current * 1900) / 850);
    if (current === stage && previous === run) {
      demo.frame = requestAnimationFrame(tick);
      return;
    }
    previous = run;
    while (stage < current) {
      if (stage >= 0) {
        scene.move(160, stage === 0 ? high : low);
        scene.end(stage * 1900 + 900);
      }
      stage++;
      highlight(stage === 1 ? SPOOKS : FANGS);
      if (stage === 2) {
        scene.undo(FANGS, 3800);
        byId('step').textContent = 'Pink undid its stroke. Blue kept the crossing.';
      } else {
        scene.begin(stage === 0 ? FANGS : SPOOKS, 7, 80, stage === 0 ? low : high);
        byId('step').textContent =
          stage === 0 ? 'Fangs paint a pink stripe.' : 'Spooks paint blue across it.';
      }
    }
    if (stage < 2) {
      scene.move(
        80 + Math.round(80 * run),
        stage === 0 ? low - Math.round(62 * run) : high + Math.round(62 * run)
      );
      demo.frame = requestAnimationFrame(tick);
    }
    render();
  }
  tick(start);
}

function returnToWall() {
  cancelAnimationFrame(demo.frame);
  demo = null;
  for (const id of ['fangs', 'spooks', 'learn']) byId(id).disabled = false;
  canvas.tabIndex = 0;
  canvas.removeAttribute('aria-disabled');
  byId('editor').hidden = false;
  byId('playback').hidden = true;
  byId('demo').lastElementChild.textContent = 'Watch undo';
  byId('mode').textContent = 'Practice wall';
  byId('demo').setAttribute('aria-pressed', 'false');
  select(crew);
  render();
}

byId('demo').onclick = () => (demo ? returnToWall() : replay());
byId('replay').onclick = replay;
render();
updateUndo();
paintLettering();
skyline(byId('sky'), byId('rooftop'));
