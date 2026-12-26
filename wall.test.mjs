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
  assert.deepEqual([...wall.pixels], [1, 1, 2, 2, 2]);
  assert.equal(wall.undo(FANGS, 3), true);
  assert.deepEqual([...wall.pixels], [0, 0, 2, 2, 2]);
  assert.equal(wall.undo(SPOOKS, 4), true);
  assert.deepEqual([...wall.pixels], [0, 0, 0, 0, 0]);
});

test('upper undo reveals the lower stroke even after it dried', () => {
  const wall = new Wall(3, 1);
  line(wall, FANGS, 0, 1, 0);
  line(wall, SPOOKS, 1, 2, 1000);
  const before = wall.pixels.slice();
  assert.equal(wall.undo(FANGS, WET_MS), false);
  assert.deepEqual(wall.pixels, before);
  assert.equal(wall.undo(SPOOKS, WET_MS), true);
  assert.deepEqual([...wall.pixels], [1, 1, 0]);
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
  assert.deepEqual([...wall.pixels], [1, 2, 2, 2, 0]);
  wall.undo(FANGS, 400);
  assert.deepEqual([...wall.pixels], [0, 2, 2, 2, 0]);
  assert.deepEqual(wall.score(), [2, 0, 3]);
});

test('round brush clips at edges, revisiting the same cells counts once', () => {
  const wall = new Wall(6, 3);
  wall.begin(SPOOKS, 1, 0, 0);
  wall.move(0, 0);
  wall.end(0);
  assert.equal(wall.wet[0].cells.size, 3);
  assert.deepEqual(wall.score(), [15, 0, 3]);
  assert.equal(wall.pixels[5], 0);
});

test('fast diagonal strokes are continuous and an active stroke cannot be undone mid-drag', () => {
  const wall = new Wall(8, 8);
  line(wall, FANGS, 0, 7, 0);
  wall.begin(FANGS, 0, 7, 7);
  wall.move(0, 0);
  assert.equal(wall.undo(FANGS, 1), false);
  wall.end(1);
  for (let i = 0; i < 8; i++) assert.equal(wall.pixels[9 * i], FANGS);
  assert.deepEqual(wall.score(), [49, 15, 0]);
});

for (const height of [HEIGHT, 160]) {
  test('the opening tags are playable on a ' + WIDTH + ' × ' + height + ' rooftop', () => {
    const { owners, colors, bricks } = mural(height);
    assert.equal(owners.length, WIDTH * height);
    assert.equal(colors.length, owners.length);
    assert.equal(bricks.length, owners.length);
    assert.deepEqual(mural(height).colors, colors);
    const first = new Wall(WIDTH, height);
    const originalScore = first.score(owners);
    assert.ok(originalScore[FANGS] > 0);
    assert.equal(originalScore[FANGS], originalScore[SPOOKS]);
    assert.equal(
      originalScore.reduce((sum, value) => sum + value),
      WIDTH * height
    );
    assert.deepEqual(first.score(), [WIDTH * height, 0, 0]);
    const y = height / 2;
    first.begin(FANGS, 7, 80, y + 31);
    first.move(160, y - 31);
    first.end(900);
    first.begin(SPOOKS, 7, 80, y - 31);
    first.move(160, y + 31);
    first.end(2800);
    const center = WIDTH * y + 120;
    assert.equal(first.pixels[center], SPOOKS);
    const blue = first.score(owners)[SPOOKS];
    assert.equal(first.undo(FANGS, 3800), true);
    assert.equal(first.pixels[center], SPOOKS);
    assert.ok(first.score(owners)[SPOOKS] >= blue);
    first.undo(SPOOKS, 3900);
    assert.deepEqual(first.score(owners), originalScore);
    assert.deepEqual(first.pixels, new Uint8Array(owners.length));
  });
}

test('painting over a tag counts the visible top color, undo reveals the tag', () => {
  const wall = new Wall(3, 1);
  const undercoat = Uint8Array.of(FANGS, SPOOKS, 0);
  line(wall, FANGS, 0, 2, 1);
  assert.deepEqual(wall.score(undercoat), [0, 3, 0]);
  wall.undo(FANGS, 2);
  assert.deepEqual(wall.score(undercoat), [1, 1, 1]);
  assert.deepEqual([...undercoat], [FANGS, SPOOKS, 0]);
});
