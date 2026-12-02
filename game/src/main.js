// Bloom & Grow — game loop and boot.
// One clear job: own the canvas, the frame loop and the ?shot= / ?test= modes.
import { VIEW } from './config.js';
import { createWorld, tick, SCREEN_TITLE } from './world.js';
import { createAudio } from './audio.js';
import { drawGame } from './render.js';
import { attachInput } from './input.js';
import { stageShot, runTest } from './shots.js';

const canvas = document.getElementById('game');
const statusEl = document.getElementById('status');
const params = new URLSearchParams(window.location.search);
const seed = Number(params.get('seed') || '1') || 1;
const shot = params.get('shot');
const isTest = params.get('test') === '1';

const ctx = canvas.getContext('2d');
const dpr = Math.min(2, window.devicePixelRatio || 1);
canvas.width = VIEW.width * dpr;
canvas.height = VIEW.height * dpr;
ctx.scale(dpr, dpr);

const audio = createAudio();
let world = createWorld(seed);

function restart() {
  world = createWorld(seed);
  world.screen = 'play';
}

attachInput(canvas, world, audio, restart);

if (shot) {
  stageShot(shot, world);
  drawGame(ctx, world);
  document.title = `Bloom & Grow — shot ${shot}`;
} else if (isTest) {
  const result = runTest(world);
  const errors = window.__errors || [];
  const resources = performance.getEntriesByType('resource')
    .map((e) => e.name)
    .filter((n) => !n.startsWith('http://localhost') && !n.startsWith('http://127.0.0.1'));
  const report = `TEST ${result} errors=${errors.length} external=${resources.length}`;
  const div = document.createElement('div');
  div.id = 'test-result';
  div.textContent = report;
  document.body.appendChild(div);
  document.title = report;
  drawGame(ctx, world);
} else {
  world.screen = SCREEN_TITLE;
  let last = performance.now();
  function frame(now) {
    const dt = Math.min(0.1, (now - last) / 1000);
    last = now;
    tick(world, dt, audio);
    drawGame(ctx, world);
    statusEl.textContent = `Day ${world.day}, ${world.coins} coins, score ${world.earned + world.harvests * 15}.`;
    requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);
}
