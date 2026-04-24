export const GRID_WIDTH = 17;
export const GRID_HEIGHT = 17;
export const CELL_SIZE = 38;
export const BOARD_ORIGIN = { x: 42, y: 42 };
export const CANVAS_WIDTH = 980;
export const CANVAS_HEIGHT = 816;
export const RUN_DURATION_MS = 90000;
export const STEP_MS = 100;
export const ACTION_REPEAT_MS = 100;
export const STARTING_HP = 5;

export const ROOM_INFO = {
  hub: {
    label: 'Central Hub',
    shortLabel: 'Hub',
    color: '#3d2a1d',
    accent: '#d7af73',
    rule: 'Scout the three sigils, then escape south.'
  },
  corridor: {
    label: 'Stone Hallway',
    shortLabel: 'Hall',
    color: '#2b1c1c',
    accent: '#b89169',
    rule: 'These corridors stitch the rule wings together.'
  },
  vault: {
    label: 'Vault Wing',
    shortLabel: 'Vault',
    color: '#5d4316',
    accent: '#ffd264',
    rule: 'Treasure in this wing pays bonus score.'
  },
  trap: {
    label: 'Trap Hall',
    shortLabel: 'Trap',
    color: '#5c1e25',
    accent: '#ff8a73',
    rule: 'Spike tiles fire on odd turns. Wait to retime them.'
  },
  mirror: {
    label: 'Echo Gallery',
    shortLabel: 'Echo',
    color: '#163f45',
    accent: '#79ded2',
    rule: 'Echo sentries mirror every step you take here.'
  },
  sanctuary: {
    label: 'Sanctuary',
    shortLabel: 'Sanct',
    color: '#21492c',
    accent: '#96e5a1',
    rule: 'The fountain heals once; the stairs unlock after three sigils.'
  },
  void: {
    label: 'Stone',
    shortLabel: 'Stone',
    color: '#120d14',
    accent: '#635b61',
    rule: 'Solid dungeon stone.'
  }
};

const ROOM_BOUNDS = {
  trap: { x1: 6, y1: 1, x2: 10, y2: 4 },
  vault: { x1: 1, y1: 6, x2: 4, y2: 10 },
  hub: { x1: 6, y1: 6, x2: 10, y2: 10 },
  mirror: { x1: 12, y1: 6, x2: 15, y2: 10 },
  sanctuary: { x1: 6, y1: 12, x2: 10, y2: 15 }
};

const CORRIDOR_CELLS = new Set([
  '5,7', '5,8', '5,9',
  '7,5', '8,5', '9,5',
  '11,7', '11,8', '11,9',
  '7,11', '8,11', '9,11'
]);

export const START_TILE = { x: 8, y: 8 };
export const EXIT_TILE = { x: 9, y: 14 };
export const FOUNTAIN_TILE = { x: 7, y: 14 };

const SIGIL_LAYOUT = [
  { id: 'vault', label: 'Vault Sigil', room: 'vault', x: 2, y: 8, score: 45 },
  { id: 'trap', label: 'Trap Sigil', room: 'trap', x: 8, y: 2, score: 45 },
  { id: 'mirror', label: 'Mirror Sigil', room: 'mirror', x: 14, y: 8, score: 45 }
];

const TREASURE_CANDIDATES = [
  { x: 2, y: 6 },
  { x: 3, y: 7 },
  { x: 2, y: 9 },
  { x: 4, y: 8 }
];

const TRAP_PATTERNS = [
  [
    { x: 7, y: 2 },
    { x: 7, y: 3 },
    { x: 9, y: 3 }
  ],
  [
    { x: 9, y: 2 },
    { x: 7, y: 3 },
    { x: 9, y: 3 }
  ]
];

const ECHO_PATTERNS = [
  [
    { x: 13, y: 7 },
    { x: 13, y: 9 }
  ],
  [
    { x: 13, y: 7 },
    { x: 14, y: 9 }
  ],
  [
    { x: 14, y: 7 },
    { x: 13, y: 9 }
  ]
];

const ACTION_DELTAS = {
  up: { dx: 0, dy: -1 },
  down: { dx: 0, dy: 1 },
  left: { dx: -1, dy: 0 },
  right: { dx: 1, dy: 0 },
  wait: { dx: 0, dy: 0 }
};

function key(x, y) {
  return `${x},${y}`;
}

function inBounds(x, y, bounds) {
  return x >= bounds.x1 && x <= bounds.x2 && y >= bounds.y1 && y <= bounds.y2;
}

function lcg(seed) {
  let state = seed >>> 0;
  return () => {
    state = (1664525 * state + 1013904223) >>> 0;
    return state / 0x100000000;
  };
}

function shuffled(items, random) {
  const copy = items.map((item) => ({ ...item }));
  for (let i = copy.length - 1; i > 0; i -= 1) {
    const j = Math.floor(random() * (i + 1));
    const swap = copy[i];
    copy[i] = copy[j];
    copy[j] = swap;
  }
  return copy;
}

function createGrid() {
  const grid = Array.from({ length: GRID_HEIGHT }, () => Array.from({ length: GRID_WIDTH }, () => '#'));

  carveRect(grid, ROOM_BOUNDS.trap.x1, ROOM_BOUNDS.trap.y1, 5, 4);
  carveRect(grid, ROOM_BOUNDS.vault.x1, ROOM_BOUNDS.vault.y1, 4, 5);
  carveRect(grid, ROOM_BOUNDS.hub.x1, ROOM_BOUNDS.hub.y1, 5, 5);
  carveRect(grid, ROOM_BOUNDS.mirror.x1, ROOM_BOUNDS.mirror.y1, 4, 5);
  carveRect(grid, ROOM_BOUNDS.sanctuary.x1, ROOM_BOUNDS.sanctuary.y1, 5, 4);

  carveRect(grid, 5, 7, 1, 3);
  carveRect(grid, 7, 5, 3, 1);
  carveRect(grid, 11, 7, 1, 3);
  carveRect(grid, 7, 11, 3, 1);

  return grid;
}

function carveRect(grid, x1, y1, width, height) {
  for (let y = y1; y < y1 + height; y += 1) {
    for (let x = x1; x < x1 + width; x += 1) {
      grid[y][x] = '.';
    }
  }
}

function isWalkable(grid, x, y) {
  return y >= 0 && y < GRID_HEIGHT && x >= 0 && x < GRID_WIDTH && grid[y][x] === '.';
}

function addMessage(state, text) {
  state.messages.unshift(text);
  state.messages = state.messages.slice(0, 6);
}

function livingEnemies(state) {
  return state.enemies.filter((enemy) => enemy.alive);
}

function enemyAt(state, x, y, ignoreId = null) {
  return state.enemies.find((enemy) => enemy.alive && enemy.id !== ignoreId && enemy.x === x && enemy.y === y) ?? null;
}

function collectedSigils(state) {
  return state.sigils.filter((sigil) => sigil.collected).length;
}

function damagePlayer(state, amount, reason) {
  if (state.phase !== 'running') return;
  state.player.hp = Math.max(0, state.player.hp - amount);
  addMessage(state, reason);

  if (state.player.hp <= 0) {
    state.phase = 'lost';
    state.paused = false;
    addMessage(state, 'The dungeon claims you. Press R to retry or N for a fresh seed.');
  }
}

function directionWord(vector) {
  if (vector.dx < 0) return 'west';
  if (vector.dx > 0) return 'east';
  if (vector.dy < 0) return 'north';
  if (vector.dy > 0) return 'south';
  return 'still';
}

function unlockExitIfReady(state) {
  if (!state.exit.unlocked && collectedSigils(state) === state.sigils.length) {
    state.exit.unlocked = true;
    addMessage(state, 'All sigils claimed. The southern stairs unlock with a stone groan.');
  }
}

function collectFeatures(state) {
  let scoreDelta = 0;

  for (const treasure of state.treasures) {
    if (!treasure.collected && treasure.x === state.player.x && treasure.y === state.player.y) {
      treasure.collected = true;
      scoreDelta += treasure.value;
      addMessage(state, `Vault treasure recovered for +${treasure.value} score.`);
    }
  }

  for (const sigil of state.sigils) {
    if (!sigil.collected && sigil.x === state.player.x && sigil.y === state.player.y) {
      sigil.collected = true;
      scoreDelta += sigil.score;
      addMessage(state, `${sigil.label} secured for +${sigil.score} score.`);
    }
  }

  if (!state.fountain.used && state.player.x === state.fountain.x && state.player.y === state.fountain.y) {
    state.fountain.used = true;
    const recovered = Math.min(2, state.player.maxHp - state.player.hp);
    state.player.hp += recovered;
    scoreDelta += 15;
    addMessage(state, `Sanctuary fountain restores ${recovered} HP and grants +15 score.`);
  }

  state.score += scoreDelta;
  unlockExitIfReady(state);
  return scoreDelta;
}

function resolveMirrorRule(state, previousRoom, vector) {
  const currentRoom = roomForPosition(state.player.x, state.player.y);
  const mirrorActive = previousRoom === 'mirror' || currentRoom === 'mirror';
  if (!mirrorActive) return;
  if (vector.dx === 0 && vector.dy === 0) return;

  let moved = 0;

  for (const enemy of state.enemies) {
    if (!enemy.alive) continue;
    const targetX = enemy.x + vector.dx;
    const targetY = enemy.y + vector.dy;

    if (targetX === state.player.x && targetY === state.player.y) {
      damagePlayer(state, 1, `${enemy.kind} mirrors your move and crashes into you for 1 damage.`);
      continue;
    }

    if (!isWalkable(state.grid, targetX, targetY)) continue;
    if (enemyAt(state, targetX, targetY, enemy.id)) continue;

    enemy.x = targetX;
    enemy.y = targetY;
    moved += 1;
  }

  if (moved > 0) {
    addMessage(state, `The echoes slide ${directionWord(vector)} with your step.`);
  }
}

function resolveTrapRule(state) {
  if (!isTrapActive(state)) return;
  if (!isTrapTile(state, state.player.x, state.player.y)) return;
  damagePlayer(state, 1, 'Active spikes bite for 1 damage.');
}

function resolveExit(state) {
  if (state.player.x !== state.exit.x || state.player.y !== state.exit.y) return;

  if (!state.exit.unlocked) {
    addMessage(state, 'The southern stairs remain sealed until every sigil is claimed.');
    return;
  }

  if (state.phase !== 'running') return;

  const bonus = 100 + Math.floor(state.remainingMs / 1000) + state.player.hp * 15;
  state.score += bonus;
  state.phase = 'won';
  state.paused = false;
  addMessage(state, `You escape the dungeon with +${bonus} finish score.`);
}

function createFeatureSet(seed) {
  const random = lcg(seed);
  return {
    trapTiles: TRAP_PATTERNS[Math.floor(random() * TRAP_PATTERNS.length)].map((tile) => ({ ...tile })),
    treasures: shuffled(TREASURE_CANDIDATES, random).slice(0, 2).map((tile, index) => ({
      id: `vault-gold-${index + 1}`,
      room: 'vault',
      value: 30,
      collected: false,
      ...tile
    })),
    enemies: ECHO_PATTERNS[Math.floor(random() * ECHO_PATTERNS.length)].map((tile, index) => ({
      id: `echo-${index + 1}`,
      kind: 'echo sentry',
      room: 'mirror',
      alive: true,
      ...tile
    }))
  };
}

function makeState(seed = 20260424) {
  const grid = createGrid();
  const features = createFeatureSet(seed);

  return {
    seed,
    grid,
    player: {
      x: START_TILE.x,
      y: START_TILE.y,
      hp: STARTING_HP,
      maxHp: STARTING_HP
    },
    phase: 'title',
    paused: false,
    score: 0,
    turn: 0,
    elapsedMs: 0,
    remainingMs: RUN_DURATION_MS,
    collisions: 0,
    enemyDefeats: 0,
    twistLabel: 'Diverse dungeon rules',
    sigils: SIGIL_LAYOUT.map((sigil) => ({ ...sigil, collected: false })),
    treasures: features.treasures,
    trapTiles: features.trapTiles,
    enemies: features.enemies,
    fountain: {
      x: FOUNTAIN_TILE.x,
      y: FOUNTAIN_TILE.y,
      used: false
    },
    exit: {
      x: EXIT_TILE.x,
      y: EXIT_TILE.y,
      unlocked: false
    },
    messages: ['Press Enter to descend into the dungeon.']
  };
}

export function createGame(seed) {
  return makeState(seed);
}

export function roomForPosition(x, y) {
  if (inBounds(x, y, ROOM_BOUNDS.trap)) return 'trap';
  if (inBounds(x, y, ROOM_BOUNDS.vault)) return 'vault';
  if (inBounds(x, y, ROOM_BOUNDS.hub)) return 'hub';
  if (inBounds(x, y, ROOM_BOUNDS.mirror)) return 'mirror';
  if (inBounds(x, y, ROOM_BOUNDS.sanctuary)) return 'sanctuary';
  if (CORRIDOR_CELLS.has(key(x, y))) return 'corridor';
  return 'void';
}

export function getRoomInfo(name) {
  return ROOM_INFO[name] ?? ROOM_INFO.void;
}

export function currentRoomName(state) {
  return roomForPosition(state.player.x, state.player.y);
}

export function isTrapTile(state, x, y) {
  return state.trapTiles.some((tile) => tile.x === x && tile.y === y);
}

export function isTrapActive(state) {
  return state.turn % 2 === 1;
}

export function startGame(state) {
  if (state.phase !== 'title') return false;
  state.phase = 'running';
  state.paused = false;
  addMessage(state, 'The crawl begins. Gather three sigils and escape south.');
  return true;
}

export function resetGame(state, seed = state.seed, autoStart = true) {
  const fresh = makeState(seed);
  Object.assign(state, fresh);
  if (autoStart) {
    state.phase = 'running';
    state.messages = ['Run reset. Recover the three sigils and escape south.'];
  }
  return state;
}

export function newGame(state) {
  const nextSeed = state.seed + 1;
  resetGame(state, nextSeed, true);
  addMessage(state, `New seed ${state.seed}. The dungeon shifts but stays deterministic.`);
  return state;
}

export function togglePause(state) {
  if (state.phase !== 'running') return false;
  state.paused = !state.paused;
  addMessage(state, state.paused ? 'Lantern hooded. The crawl is paused.' : 'Lantern lifted. The crawl resumes.');
  return state.paused;
}

export function performAction(state, action) {
  if (state.phase !== 'running' || state.paused) {
    return { ok: false, reason: 'not_running' };
  }

  const vector = ACTION_DELTAS[action] ?? ACTION_DELTAS.wait;
  const previousRoom = currentRoomName(state);
  const result = {
    ok: true,
    action,
    moved: false,
    attacked: false,
    scoreDelta: 0
  };

  state.turn += 1;

  if (vector.dx !== 0 || vector.dy !== 0) {
    const targetX = state.player.x + vector.dx;
    const targetY = state.player.y + vector.dy;

    if (!isWalkable(state.grid, targetX, targetY)) {
      state.collisions += 1;
      result.ok = false;
      addMessage(state, 'Stone wall. The bump still costs a turn.');
    } else {
      const enemy = enemyAt(state, targetX, targetY);

      if (enemy) {
        enemy.alive = false;
        state.enemyDefeats += 1;
        state.player.x = targetX;
        state.player.y = targetY;
        state.score += 20;
        result.moved = true;
        result.attacked = true;
        result.scoreDelta += 20;
        addMessage(state, `You cut down an ${enemy.kind} for +20 score.`);
      } else {
        state.player.x = targetX;
        state.player.y = targetY;
        result.moved = true;
      }
    }
  } else {
    addMessage(state, 'You wait and listen to the dungeon change around you.');
  }

  result.scoreDelta += collectFeatures(state);
  resolveMirrorRule(state, previousRoom, vector);
  resolveTrapRule(state);
  resolveExit(state);

  return result;
}

export function advanceTime(state, ms) {
  if (state.phase !== 'running' || state.paused) return;

  let remaining = ms;
  while (remaining > 0 && state.phase === 'running') {
    const step = Math.min(STEP_MS, remaining);
    state.elapsedMs += step;
    state.remainingMs = Math.max(0, state.remainingMs - step);
    remaining -= step;

    if (state.remainingMs <= 0) {
      state.phase = 'lost';
      state.paused = false;
      addMessage(state, 'Your lantern burns out. Press R to retry or N for a fresh seed.');
      break;
    }
  }
}

export function renderGameToText(state) {
  const roomName = currentRoomName(state);
  const room = getRoomInfo(roomName);
  const payload = {
    coordinateSystem: 'origin=(0,0) top-left; +x right; +y down',
    phase: state.phase,
    paused: state.paused,
    seed: state.seed,
    twist: state.twistLabel,
    turn: state.turn,
    remainingMs: state.remainingMs,
    score: state.score,
    player: {
      x: state.player.x,
      y: state.player.y,
      hp: state.player.hp,
      maxHp: state.player.maxHp
    },
    currentRoom: room.label,
    currentRule: room.rule,
    trapActive: isTrapActive(state),
    exit: {
      x: state.exit.x,
      y: state.exit.y,
      unlocked: state.exit.unlocked
    },
    fountain: {
      x: state.fountain.x,
      y: state.fountain.y,
      used: state.fountain.used
    },
    sigils: state.sigils.map((sigil) => ({
      id: sigil.id,
      label: sigil.label,
      x: sigil.x,
      y: sigil.y,
      collected: sigil.collected
    })),
    treasures: state.treasures
      .filter((treasure) => !treasure.collected)
      .map((treasure) => ({
        id: treasure.id,
        x: treasure.x,
        y: treasure.y,
        value: treasure.value
      })),
    enemies: livingEnemies(state).map((enemy) => ({
      id: enemy.id,
      kind: enemy.kind,
      x: enemy.x,
      y: enemy.y
    })),
    objectivesRemaining: state.sigils.filter((sigil) => !sigil.collected).map((sigil) => sigil.label),
    messages: state.messages.slice(0, 3)
  };

  return JSON.stringify(payload, null, 2);
}
