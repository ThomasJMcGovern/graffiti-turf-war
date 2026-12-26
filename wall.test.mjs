import test from 'node:test';
import assert from 'node:assert/strict';
import { Wall, FANGS, SPOOKS, WET_MS } from './wall.mjs';
import { WIDTH, HEIGHT, mural } from './mural.mjs';

function line(wall, crew, x, to, at, y = 0) {
  wall.begin(crew, 0, x, y);
  wall.move(to, y);
  wall.end(at);
}

test('undoing the lower stroke does not erase the crossing or resurrect on the next undo', () => {
  const wall = new Wall(5, 1);
  line(wall, FANGS, 0, 3, 1);
  line(wall, SPOOKS, 2, 4, 2);
  assert.deepEqual([...wall.pixels], [1,1,2,2,2]);
  assert.equal(wall.undo(FANGS, 3), true);
  assert.deepEqual([...wall.pixels], [0,0,2,2,2]);
  assert.equal(wall.undo(SPOOKS, 4), true);
  assert.deepEqual([...wall.pixels], [0,0,0,0,0]);
});

test('upper undo reveals the lower stroke even after it dried', () => {
  const wall = new Wall(3, 1);
  line(wall, FANGS, 0, 1, 0);
  line(wall, SPOOKS, 1, 2, 1000);
  const before = wall.pixels.slice();
  assert.equal(wall.undo(FANGS, WET_MS), false);
  assert.deepEqual(wall.pixels, before);
  assert.equal(wall.undo(SPOOKS, WET_MS), true);
  assert.deepEqual([...wall.pixels], [1,1,0]);
  assert.equal(wall.wet.length, 0);
});

test('the timer starts on lift and excludes the exact deadline', () => {
  const wall = new Wall(1, 1);
  wall.begin(SPOOKS, 0, 0, 0);
  wall.dry(2 * WET_MS);
  wall.end(3 * WET_MS);
  assert.ok(wall.latest(SPOOKS, 4 * WET_MS - 1));
  assert.equal(wall.undo(SPOOKS, 4 * WET_MS), false);
  assert.equal(wall.pixels[0], SPOOKS);
});

test('undo removes just the latest mark for one crew at a time', () => {
  const wall = new Wall(5, 1);
  line(wall, FANGS, 0, 2, 0);
  line(wall, SPOOKS, 1, 3, 100);
  line(wall, FANGS, 2, 4, 200);
  wall.undo(FANGS, 300);
  assert.deepEqual([...wall.pixels], [1,2,2,2,0]);
  wall.undo(FANGS, 400);
  assert.deepEqual([...wall.pixels], [0,2,2,2,0]);
  assert.deepEqual(wall.score(), [2, 0, 3]);
});

test('round brush clips at edges, revisiting the same cells counts once', () => {
  const wall = new Wall(6, 3);
  wall.begin(SPOOKS, 1, 0, 0);
  wall.move(0, 0);
  wall.end(0);
  assert.equal(wall.wet[0].cells.size, 3);
  assert.deepEqual(wall.score(), [15,0,3]);
  assert.equal(wall.pixels[5], 0);
});

test('fast diagonal strokes are continuous and an active stroke cannot be undone mid-drag', () => {
  const wall = new Wall(8,8);
  line(wall, FANGS, 0, 7, 0);
  wall.begin(FANGS, 0, 7, 7);
  wall.move(0,0);
  assert.equal(wall.undo(FANGS, 1), false);
  wall.end(1);
  for (let i = 0; i < 8; i++) assert.equal(wall.pixels[9*i], FANGS);
  assert.deepEqual(wall.score(), [49,15,0]);
});

test('the handoff at the center of the opening mural can be replayed without changing the original', () => {
  const original = mural();
  const first = new Wall(WIDTH, HEIGHT, original);
  const second = new Wall(WIDTH, HEIGHT, original);
  first.begin(FANGS,5,58,65);
  first.move(121,18);
  first.end(900);
  first.begin(SPOOKS,5,58,18);
  first.move(121,65);
  first.end(2800);
  const center = WIDTH * 42 + 90;
  assert.equal(first.pixels[center], SPOOKS);
  assert.equal(first.undo(FANGS,3800), true);
  assert.equal(first.pixels[center], SPOOKS);
  assert.equal(first.pixels[WIDTH * 65 + 58], original[WIDTH * 65 + 58]);
  assert.deepEqual(second.pixels, mural());
  first.undo(SPOOKS,3900);
  assert.deepEqual(first.pixels, original);
});
