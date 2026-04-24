import {
  advanceTime,
  createGame,
  performAction,
  renderGameToText,
  resetGame
} from '../src/game-core.js';

function actMany(state, action, count) {
  for (let i = 0; i < count; i += 1) {
    performAction(state, action);
  }
}

const state = createGame(20260424);
resetGame(state, 20260424, true);

actMany(state, 'left', 6);
actMany(state, 'right', 6);
actMany(state, 'up', 6);
advanceTime(state, 1500);

const payload = JSON.parse(renderGameToText(state));

if (payload.phase !== 'running') {
  throw new Error(`self-check failed: expected running phase, got ${payload.phase}`);
}

if (!Array.isArray(payload.sigils) || payload.sigils.filter((sigil) => sigil.collected).length !== 2) {
  throw new Error('self-check failed: expected two collected sigils after scripted route');
}

if (!payload.currentRoom || typeof payload.currentRule !== 'string') {
  throw new Error('self-check failed: room metadata missing from text snapshot');
}

if (typeof payload.remainingMs !== 'number' || payload.remainingMs >= 90000) {
  throw new Error('self-check failed: lantern clock did not advance');
}

console.log('self-check complete');
