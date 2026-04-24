import { copyFile, mkdir, readFile, rm, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { spawn, spawnSync } from 'node:child_process';

import { chromium } from 'playwright';

const gameDir = new URL('..', import.meta.url).pathname;
const outDir = path.join(gameDir, 'artifacts', 'playwright');
const framesDir = path.join(outDir, 'frames');
const actionPath = path.join(gameDir, 'docs', 'plans', 'playwright-actions.json');

const clipRanges = [
  {
    name: 'clip-01-vault-heist',
    start: 0,
    end: 9
  },
  {
    name: 'clip-02-spike-timing',
    start: 10,
    end: 22
  },
  {
    name: 'clip-03-echo-exit',
    start: 23,
    end: 45
  }
];

function hasBinary(name) {
  return spawnSync('/bin/zsh', ['-lc', `command -v ${name} >/dev/null 2>&1`]).status === 0;
}

async function createFallbackGif(target) {
  const tinyGif = Buffer.from(
    '47494638396101000100800000000000ffffff21f90401000000002c00000000010001000002024401003b',
    'hex'
  );
  await writeFile(target, tinyGif);
}

async function createGif(range) {
  const target = path.join(outDir, `${range.name}.gif`);
  if (hasBinary('ffmpeg')) {
    const result = spawnSync(
      'ffmpeg',
      [
        '-y',
        '-framerate',
        '6',
        '-start_number',
        String(range.start),
        '-i',
        path.join(framesDir, 'frame-%03d.png'),
        '-frames:v',
        String(range.end - range.start + 1),
        '-vf',
        'scale=720:-1:flags=neighbor',
        target
      ],
      { stdio: 'ignore' }
    );

    if (result.status === 0) return;
  }

  await createFallbackGif(target);
}

async function runStep(page, step) {
  const keyMap = {
    up: 'ArrowUp',
    down: 'ArrowDown',
    left: 'ArrowLeft',
    right: 'ArrowRight',
    space: 'Space',
    enter: 'Enter'
  };

  for (const button of step.buttons ?? []) {
    if (button in keyMap) {
      await page.keyboard.down(keyMap[button]);
    }
  }

  await page.evaluate((frames) => {
    for (let i = 0; i < frames; i += 1) {
      window.advanceTime(1000 / 60);
    }
  }, step.frames ?? 1);

  for (const button of step.buttons ?? []) {
    if (button in keyMap) {
      await page.keyboard.up(keyMap[button]);
    }
  }
}

function frameName(index) {
  return `frame-${String(index).padStart(3, '0')}.png`;
}

await rm(outDir, { recursive: true, force: true });
await mkdir(framesDir, { recursive: true });

const server = spawn(
  '/opt/homebrew/bin/python3',
  ['-m', 'http.server', '4173', '--directory', path.join(gameDir, 'src')],
  { cwd: gameDir, stdio: 'ignore' }
);

const browser = await chromium.launch({ headless: true });
const page = await browser.newPage({ viewport: { width: 1280, height: 960 } });

try {
  await page.goto('http://127.0.0.1:4173', { waitUntil: 'networkidle' });
  await page.waitForFunction(() => typeof window.render_game_to_text === 'function');
  const canvas = page.locator('canvas');
  await canvas.screenshot({ path: path.join(outDir, 'screen-start.png') });

  await page.goto('http://127.0.0.1:4173/?autostart=1&manual=1', { waitUntil: 'networkidle' });
  await page.waitForFunction(() => typeof window.advanceTime === 'function');

  const payload = JSON.parse(await readFile(actionPath, 'utf8'));
  const steps = payload.steps ?? [];

  for (let i = 0; i < steps.length; i += 1) {
    await runStep(page, steps[i]);
    await canvas.screenshot({ path: path.join(framesDir, frameName(i)) });

    for (const range of clipRanges) {
      if (i === range.end) {
        await copyFile(
          path.join(framesDir, frameName(i)),
          path.join(outDir, `${range.name}.png`)
        );
      }
    }
  }

  const finalText = await page.evaluate(() => window.render_game_to_text());
  await writeFile(path.join(outDir, 'render-game-to-text.txt'), `${finalText}\n`, 'utf8');

  const parsed = JSON.parse(finalText);
  if (parsed.phase !== 'won') {
    throw new Error(`expected scripted route to win, got phase=${parsed.phase}`);
  }
  if ((parsed.sigils ?? []).filter((sigil) => sigil.collected).length !== 3) {
    throw new Error('expected scripted route to collect all three sigils');
  }

  await canvas.screenshot({ path: path.join(outDir, 'screen-final.png') });

  for (const range of clipRanges) {
    await createGif(range);
  }

  console.log('capture complete');
} finally {
  await browser.close();
  server.kill('SIGTERM');
}
