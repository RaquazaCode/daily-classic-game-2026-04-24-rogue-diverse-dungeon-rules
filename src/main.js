import {
  ACTION_REPEAT_MS,
  BOARD_ORIGIN,
  CANVAS_HEIGHT,
  CANVAS_WIDTH,
  CELL_SIZE,
  GRID_HEIGHT,
  GRID_WIDTH,
  ROOM_INFO,
  advanceTime,
  createGame,
  currentRoomName,
  getRoomInfo,
  isTrapActive,
  isTrapTile,
  newGame,
  performAction,
  renderGameToText,
  resetGame,
  roomForPosition,
  startGame,
  togglePause
} from './game-core.js';

const canvas = document.querySelector('#game');
const ctx = canvas.getContext('2d');

const params = new URLSearchParams(window.location.search);
const manualMode = params.get('manual') === '1';
const autoStart = params.get('autostart') === '1';

const state = createGame();
if (autoStart) startGame(state);

const held = {
  up: false,
  down: false,
  left: false,
  right: false,
  wait: false
};

let activeAction = null;
let heldMs = 0;
let lastTimestamp = performance.now();

function actionFromEvent(event) {
  switch (event.code) {
    case 'ArrowUp':
    case 'KeyW':
      return 'up';
    case 'ArrowDown':
    case 'KeyS':
      return 'down';
    case 'ArrowLeft':
    case 'KeyA':
      return 'left';
    case 'ArrowRight':
    case 'KeyD':
      return 'right';
    case 'Space':
      return 'wait';
    default:
      return null;
  }
}

function currentHeldAction() {
  if (held.up) return 'up';
  if (held.down) return 'down';
  if (held.left) return 'left';
  if (held.right) return 'right';
  if (held.wait) return 'wait';
  return null;
}

function wrapText(text, x, y, width, lineHeight, color) {
  ctx.fillStyle = color;
  const words = text.split(/\s+/g);
  let line = '';
  let cursorY = y;

  for (const word of words) {
    const candidate = line ? `${line} ${word}` : word;
    if (ctx.measureText(candidate).width > width && line) {
      ctx.fillText(line, x, cursorY);
      line = word;
      cursorY += lineHeight;
    } else {
      line = candidate;
    }
  }

  if (line) ctx.fillText(line, x, cursorY);
  return cursorY;
}

function drawBoardBackground() {
  const boardWidth = GRID_WIDTH * CELL_SIZE;
  const boardHeight = GRID_HEIGHT * CELL_SIZE;
  const gradient = ctx.createLinearGradient(BOARD_ORIGIN.x, BOARD_ORIGIN.y, BOARD_ORIGIN.x, BOARD_ORIGIN.y + boardHeight);
  gradient.addColorStop(0, '#120f13');
  gradient.addColorStop(1, '#1f1620');

  ctx.fillStyle = gradient;
  ctx.fillRect(BOARD_ORIGIN.x - 18, BOARD_ORIGIN.y - 18, boardWidth + 36, boardHeight + 36);
}

function drawTiles() {
  const pulse = 0.5 + 0.5 * Math.sin(state.elapsedMs / 220);

  for (let y = 0; y < GRID_HEIGHT; y += 1) {
    for (let x = 0; x < GRID_WIDTH; x += 1) {
      const screenX = BOARD_ORIGIN.x + x * CELL_SIZE;
      const screenY = BOARD_ORIGIN.y + y * CELL_SIZE;
      const room = getRoomInfo(roomForPosition(x, y));
      const tile = state.grid[y][x];

      if (tile === '#') {
        ctx.fillStyle = '#24171d';
        ctx.fillRect(screenX, screenY, CELL_SIZE, CELL_SIZE);
        ctx.fillStyle = '#332129';
        ctx.fillRect(screenX + 2, screenY + 2, CELL_SIZE - 4, CELL_SIZE - 4);
      } else {
        ctx.fillStyle = room.color;
        ctx.fillRect(screenX, screenY, CELL_SIZE, CELL_SIZE);
        ctx.fillStyle = 'rgba(255, 246, 225, 0.035)';
        ctx.fillRect(screenX + 2, screenY + 2, CELL_SIZE - 4, CELL_SIZE - 4);
      }

      ctx.strokeStyle = 'rgba(255, 248, 233, 0.05)';
      ctx.strokeRect(screenX + 0.5, screenY + 0.5, CELL_SIZE - 1, CELL_SIZE - 1);

      if (state.exit.x === x && state.exit.y === y) {
        ctx.fillStyle = state.exit.unlocked ? '#dce08c' : '#554b36';
        for (let i = 0; i < 4; i += 1) {
          ctx.fillRect(screenX + 8, screenY + 9 + i * 6, 20, 2);
        }
        ctx.fillStyle = state.exit.unlocked ? '#faf7d0' : '#8f7850';
        ctx.fillRect(screenX + 10, screenY + 6, 2, 24);
        ctx.fillRect(screenX + 26, screenY + 6, 2, 24);
      }

      if (state.fountain.x === x && state.fountain.y === y) {
        ctx.fillStyle = state.fountain.used ? '#4f6f83' : '#8be6ff';
        ctx.beginPath();
        ctx.arc(screenX + CELL_SIZE / 2, screenY + CELL_SIZE / 2, 10 + pulse * 2, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = state.fountain.used ? '#12222c' : '#ffffff';
        ctx.beginPath();
        ctx.arc(screenX + CELL_SIZE / 2, screenY + CELL_SIZE / 2, 4, 0, Math.PI * 2);
        ctx.fill();
      }

      if (isTrapTile(state, x, y)) {
        const active = isTrapActive(state);
        ctx.fillStyle = active ? '#ff8663' : '#7d4a48';
        ctx.beginPath();
        ctx.moveTo(screenX + 8, screenY + CELL_SIZE - 7);
        ctx.lineTo(screenX + 14, screenY + 8);
        ctx.lineTo(screenX + 20, screenY + CELL_SIZE - 7);
        ctx.closePath();
        ctx.fill();
        ctx.beginPath();
        ctx.moveTo(screenX + 18, screenY + CELL_SIZE - 7);
        ctx.lineTo(screenX + 24, screenY + 11);
        ctx.lineTo(screenX + 30, screenY + CELL_SIZE - 7);
        ctx.closePath();
        ctx.fill();
      }
    }
  }

  for (const treasure of state.treasures) {
    if (treasure.collected) continue;
    const screenX = BOARD_ORIGIN.x + treasure.x * CELL_SIZE;
    const screenY = BOARD_ORIGIN.y + treasure.y * CELL_SIZE;
    ctx.fillStyle = '#ffcd58';
    ctx.fillRect(screenX + 9, screenY + 11, 20, 14);
    ctx.fillStyle = '#fff4bd';
    ctx.fillRect(screenX + 12, screenY + 14, 14, 4);
  }

  for (const sigil of state.sigils) {
    if (sigil.collected) continue;
    const screenX = BOARD_ORIGIN.x + sigil.x * CELL_SIZE;
    const screenY = BOARD_ORIGIN.y + sigil.y * CELL_SIZE;
    const room = ROOM_INFO[sigil.room];
    ctx.fillStyle = room.accent;
    ctx.beginPath();
    ctx.moveTo(screenX + CELL_SIZE / 2, screenY + 6);
    ctx.lineTo(screenX + CELL_SIZE - 8, screenY + CELL_SIZE / 2);
    ctx.lineTo(screenX + CELL_SIZE / 2, screenY + CELL_SIZE - 6);
    ctx.lineTo(screenX + 8, screenY + CELL_SIZE / 2);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#201715';
    ctx.fillRect(screenX + 17, screenY + 17, 4, 4);
  }

  for (const enemy of state.enemies) {
    if (!enemy.alive) continue;
    const screenX = BOARD_ORIGIN.x + enemy.x * CELL_SIZE;
    const screenY = BOARD_ORIGIN.y + enemy.y * CELL_SIZE;
    ctx.fillStyle = '#7ce0d7';
    ctx.fillRect(screenX + 8, screenY + 8, 22, 22);
    ctx.fillStyle = '#10181a';
    ctx.fillRect(screenX + 12, screenY + 16, 5, 5);
    ctx.fillRect(screenX + 21, screenY + 16, 5, 5);
  }

  const playerX = BOARD_ORIGIN.x + state.player.x * CELL_SIZE;
  const playerY = BOARD_ORIGIN.y + state.player.y * CELL_SIZE;
  ctx.fillStyle = '#f8e3a1';
  ctx.beginPath();
  ctx.arc(playerX + CELL_SIZE / 2, playerY + CELL_SIZE / 2, 11, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#573a18';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(playerX + 28, playerY + 12);
  ctx.lineTo(playerX + 32, playerY + 6);
  ctx.stroke();
}

function drawSidebar() {
  const sidebarX = BOARD_ORIGIN.x + GRID_WIDTH * CELL_SIZE + 34;
  const sidebarWidth = CANVAS_WIDTH - sidebarX - 36;
  const currentRoom = getRoomInfo(currentRoomName(state));
  const sigilLines = state.sigils.map((sigil) => `${sigil.collected ? 'Collected' : 'Missing'} - ${sigil.label}`);
  const remainingSeconds = (state.remainingMs / 1000).toFixed(1);

  ctx.fillStyle = 'rgba(18, 13, 20, 0.92)';
  ctx.fillRect(sidebarX, BOARD_ORIGIN.y - 8, sidebarWidth, GRID_HEIGHT * CELL_SIZE + 16);
  ctx.strokeStyle = 'rgba(255, 235, 199, 0.12)';
  ctx.strokeRect(sidebarX + 0.5, BOARD_ORIGIN.y - 7.5, sidebarWidth - 1, GRID_HEIGHT * CELL_SIZE + 15);

  let y = BOARD_ORIGIN.y + 28;
  ctx.fillStyle = '#f6ead7';
  ctx.font = '600 24px "Avenir Next", "Trebuchet MS", sans-serif';
  ctx.fillText('Dungeon Ledger', sidebarX + 20, y);

  y += 30;
  ctx.fillStyle = currentRoom.accent;
  ctx.font = '600 14px "Avenir Next", "Trebuchet MS", sans-serif';
  ctx.fillText(`Current room: ${currentRoom.label}`, sidebarX + 20, y);

  y += 24;
  ctx.fillStyle = '#ccb69c';
  ctx.font = '14px "Avenir Next", "Trebuchet MS", sans-serif';
  y = wrapText(currentRoom.rule, sidebarX + 20, y, sidebarWidth - 40, 18, '#ccb69c') + 14;

  ctx.fillStyle = '#f8df97';
  ctx.font = '600 17px "Avenir Next", "Trebuchet MS", sans-serif';
  ctx.fillText(`Score ${state.score}`, sidebarX + 20, y);
  y += 24;
  ctx.fillStyle = '#f2d6bf';
  ctx.fillText(`Lantern ${remainingSeconds}s`, sidebarX + 20, y);
  y += 24;
  ctx.fillText(`Turns ${state.turn}`, sidebarX + 20, y);
  y += 24;
  ctx.fillText(`Seed ${state.seed}`, sidebarX + 20, y);

  y += 34;
  ctx.fillStyle = '#f6ead7';
  ctx.font = '600 16px "Avenir Next", "Trebuchet MS", sans-serif';
  ctx.fillText('Health', sidebarX + 20, y);

  y += 12;
  for (let i = 0; i < state.player.maxHp; i += 1) {
    ctx.fillStyle = i < state.player.hp ? '#ff8d73' : '#473137';
    ctx.fillRect(sidebarX + 20 + i * 24, y, 18, 14);
  }

  y += 40;
  ctx.fillStyle = '#f6ead7';
  ctx.fillText('Sigils', sidebarX + 20, y);
  ctx.font = '14px "Avenir Next", "Trebuchet MS", sans-serif';
  y += 22;
  for (const line of sigilLines) {
    ctx.fillStyle = line.startsWith('Collected') ? '#9ae6a8' : '#f5d8bd';
    ctx.fillText(line, sidebarX + 20, y);
    y += 18;
  }

  y += 22;
  ctx.fillStyle = '#f6ead7';
  ctx.font = '600 16px "Avenir Next", "Trebuchet MS", sans-serif';
  ctx.fillText('Controls', sidebarX + 20, y);
  ctx.font = '14px "Avenir Next", "Trebuchet MS", sans-serif';
  y += 22;
  for (const control of [
    'Move: arrows / WASD',
    'Wait: Space',
    'Pause: P',
    'Reset seed: R',
    'Fresh seed: N'
  ]) {
    ctx.fillStyle = '#f5d8bd';
    ctx.fillText(control, sidebarX + 20, y);
    y += 18;
  }

  y += 22;
  ctx.fillStyle = '#f6ead7';
  ctx.font = '600 16px "Avenir Next", "Trebuchet MS", sans-serif';
  ctx.fillText('Recent events', sidebarX + 20, y);
  ctx.font = '14px "Avenir Next", "Trebuchet MS", sans-serif';
  y += 20;
  for (const message of state.messages.slice(0, 3)) {
    y = wrapText(message, sidebarX + 20, y, sidebarWidth - 40, 18, '#ccb69c') + 12;
  }
}

function drawOverlay(title, lines, accent) {
  ctx.fillStyle = 'rgba(11, 9, 13, 0.82)';
  ctx.fillRect(90, 116, CANVAS_WIDTH - 180, CANVAS_HEIGHT - 232);
  ctx.strokeStyle = accent;
  ctx.lineWidth = 2;
  ctx.strokeRect(90, 116, CANVAS_WIDTH - 180, CANVAS_HEIGHT - 232);

  ctx.fillStyle = '#f7ead5';
  ctx.font = '700 36px "Avenir Next", "Trebuchet MS", sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText(title, CANVAS_WIDTH / 2, 190);

  ctx.textAlign = 'left';
  ctx.font = '17px "Avenir Next", "Trebuchet MS", sans-serif';
  let y = 242;
  for (const line of lines) {
    ctx.fillStyle = '#ead8bc';
    y = wrapText(line, 160, y, CANVAS_WIDTH - 320, 26, '#ead8bc') + 18;
  }

  ctx.textAlign = 'left';
}

function render() {
  ctx.clearRect(0, 0, CANVAS_WIDTH, CANVAS_HEIGHT);

  const bg = ctx.createLinearGradient(0, 0, 0, CANVAS_HEIGHT);
  bg.addColorStop(0, '#0f0c10');
  bg.addColorStop(1, '#1d1216');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, CANVAS_WIDTH, CANVAS_HEIGHT);

  drawBoardBackground();
  drawTiles();
  drawSidebar();

  if (state.phase === 'title') {
    drawOverlay('Descend the Rulebound Dungeon', [
      'Each wing changes the crawl in a different deterministic way.',
      'Collect the vault, trap, and mirror sigils, then unlock the southern stairs.',
      'Press Enter to start. Use Space to wait and retime hazards.'
    ], '#d7af73');
  } else if (state.paused) {
    drawOverlay('Paused', [
      'The lantern is hooded and the dungeon is holding still.',
      'Press P to resume, R to retry this seed, or N for a fresh seed.'
    ], '#79ded2');
  } else if (state.phase === 'won') {
    drawOverlay('Escaped', [
      `Final score: ${state.score}.`,
      'All three sigils were claimed and the southern stairs opened.',
      'Press Enter or R to retry this seed, or N for a fresh dungeon shuffle.'
    ], '#96e5a1');
  } else if (state.phase === 'lost') {
    drawOverlay('Run Lost', [
      'Your health or lantern gave out before the escape.',
      'Press R to retry this seed or N for a fresh deterministic layout.'
    ], '#ff8a73');
  }
}

function stepSimulation(ms) {
  let remaining = Math.max(0, Number(ms) || 0);

  while (remaining > 0) {
    const chunk = Math.min(1000 / 60, remaining);
    const action = currentHeldAction();

    if (action !== activeAction) {
      activeAction = action;
      heldMs = 0;
    }

    if (state.phase === 'running' && !state.paused && action) {
      heldMs += chunk;
      while (heldMs >= ACTION_REPEAT_MS) {
        performAction(state, action);
        heldMs -= ACTION_REPEAT_MS;
        if (state.phase !== 'running' || state.paused) {
          heldMs = 0;
          break;
        }
      }
    } else {
      heldMs = 0;
    }

    advanceTime(state, chunk);
    remaining -= chunk;
  }

  render();
}

window.addEventListener('keydown', (event) => {
  const action = actionFromEvent(event);
  if (action) {
    event.preventDefault();
    held[action] = true;
    return;
  }

  if (event.code === 'Enter') {
    if (state.phase === 'title') {
      startGame(state);
    } else {
      resetGame(state, state.seed, true);
    }
    render();
    return;
  }

  if (event.code === 'KeyP') {
    togglePause(state);
    render();
    return;
  }

  if (event.code === 'KeyR') {
    resetGame(state, state.seed, true);
    render();
    return;
  }

  if (event.code === 'KeyN') {
    newGame(state);
    render();
  }
});

window.addEventListener('keyup', (event) => {
  const action = actionFromEvent(event);
  if (!action) return;
  event.preventDefault();
  held[action] = false;
  if (activeAction === action) {
    activeAction = null;
    heldMs = 0;
  }
});

canvas.addEventListener('click', () => {
  if (state.phase === 'title') {
    startGame(state);
  } else if (state.phase === 'won' || state.phase === 'lost') {
    resetGame(state, state.seed, true);
  } else if (state.phase === 'running' && state.paused) {
    togglePause(state);
  }
  render();
});

window.advanceTime = (ms) => {
  stepSimulation(ms);
  return renderGameToText(state);
};

window.render_game_to_text = () => renderGameToText(state);

function animationFrame(timestamp) {
  const delta = Math.min(48, timestamp - lastTimestamp || 16.67);
  lastTimestamp = timestamp;
  stepSimulation(delta);
  window.requestAnimationFrame(animationFrame);
}

render();

if (!manualMode) {
  window.requestAnimationFrame(animationFrame);
}
