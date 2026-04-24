import test from 'node:test';
import assert from 'node:assert/strict';

import {
  advanceTime,
  createGame,
  performAction,
  renderGameToText,
  resetGame,
  togglePause
} from '../src/game-core.js';

function actMany(state, action, count) {
  for (let i = 0; i < count; i += 1) {
    performAction(state, action);
  }
}

test('same seed and total elapsed time yield identical text snapshots', () => {
  const a = createGame(20260424);
  const b = createGame(20260424);

  resetGame(a, 20260424, true);
  resetGame(b, 20260424, true);

  actMany(a, 'left', 6);
  advanceTime(a, 1200);
  actMany(a, 'up', 2);
  advanceTime(a, 900);

  actMany(b, 'left', 6);
  advanceTime(b, 600);
  advanceTime(b, 600);
  actMany(b, 'up', 2);
  advanceTime(b, 300);
  advanceTime(b, 600);

  assert.equal(renderGameToText(a), renderGameToText(b));
});

test('wall collisions spend a turn but do not move the player', () => {
  const state = createGame();
  resetGame(state, state.seed, true);

  actMany(state, 'left', 8);

  assert.equal(state.player.x, 1);
  assert.equal(state.player.y, 8);
  assert.equal(state.turn, 8);
  assert.equal(state.collisions, 1);
});

test('mirror wing echoes the player movement', () => {
  const state = createGame(20260424);
  resetGame(state, 20260424, true);
  const before = state.enemies.map(({ x, y }) => ({ x, y }));

  actMany(state, 'right', 4);

  const after = state.enemies.map(({ x, y }) => ({ x, y }));
  assert.notDeepEqual(after, before);
  assert.ok(after.some((enemy, index) => enemy.x === before[index].x + 1));
});

test('collecting all three sigils unlocks the exit and winning works', () => {
  const state = createGame(20260424);
  resetGame(state, 20260424, true);

  actMany(state, 'left', 6);
  actMany(state, 'right', 6);
  actMany(state, 'up', 6);
  actMany(state, 'down', 6);
  actMany(state, 'right', 6);
  actMany(state, 'left', 5);
  actMany(state, 'down', 6);

  assert.equal(state.sigils.filter((sigil) => sigil.collected).length, 3);
  assert.equal(state.exit.unlocked, true);
  assert.equal(state.phase, 'won');
  assert.ok(state.score > 0);
});

test('pause blocks lantern countdown', () => {
  const state = createGame();
  resetGame(state, state.seed, true);
  const before = state.remainingMs;

  togglePause(state);
  advanceTime(state, 2400);
  assert.equal(state.remainingMs, before);

  togglePause(state);
  advanceTime(state, 2400);
  assert.equal(state.remainingMs, before - 2400);
});
