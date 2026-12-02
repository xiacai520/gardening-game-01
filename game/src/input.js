// Bloom & Grow — mouse and keyboard input.
// One clear job: turn clicks and keys into world actions.
import { CROPS, TOOLS } from './config.js';
import {
  SCREEN_TITLE, SCREEN_PLAY, SCREEN_SCORE,
  plantSeed, waterPlot, harvestPlot, clearWeed, sprayPest, shovelPlot,
  fertilizePlot, refillWater, buySprinkler, buyFertilizer, sellAll, endDay, isReady,
} from './world.js';
import { hitAt } from './render.js';

function doPlotAction(world, index, audio) {
  const plot = world.plots[index];
  if (!plot) return;
  if (plot.weed) { clearWeed(world, index, audio); return; }
  if (plot.pest && world.selected.kind === 'spray') { sprayPest(world, index, audio); return; }
  if (plot.pest && world.selected.kind !== 'spray') { sprayPest(world, index, audio); return; }
  if (plot.dead) { shovelPlot(world, index, audio); return; }
  if (isReady(plot)) { harvestPlot(world, index, audio); return; }
  if (!plot.crop) {
    if (world.selected.kind === 'seed') plantSeed(world, index, audio);
    return;
  }
  if (world.selected.kind === 'can') waterPlot(world, index, audio);
  else if (world.selected.kind === 'fertilizer') fertilizePlot(world, index, audio);
  else if (world.selected.kind === 'shovel') shovelPlot(world, index, audio);
  else if (world.selected.kind === 'seed') waterPlot(world, index, audio);
}

export function handleAction(world, action, audio) {
  if (action === 'start') {
    world.screen = SCREEN_PLAY;
    if (audio) { audio.unlock(); audio.startMusic(); audio.click(); }
    return true;
  }
  if (action === 'restart') {
    return 'restart';
  }
  if (action === 'resume') { world.paused = false; return true; }
  if (action === 'endday') { endDay(world, audio); return true; }
  if (action === 'pause') { world.paused = !world.paused; return true; }
  if (action === 'mute') { if (audio) audio.toggleMute(); return true; }
  if (action === 'sellall') { sellAll(world, audio); return true; }
  if (action === 'sprinkler') { buySprinkler(world, audio); return true; }
  if (action === 'buyfert') { buyFertilizer(world, audio); return true; }
  if (action === 'well') { refillWater(world, audio); return true; }
  if (action.startsWith('seed:')) {
    world.selected = { kind: 'seed', id: action.slice(5) };
    if (audio) audio.click();
    return true;
  }
  if (action.startsWith('tool:')) {
    world.selected = { kind: action.slice(5) };
    if (audio) audio.click();
    return true;
  }
  if (action.startsWith('plot:')) {
    doPlotAction(world, Number(action.slice(5)), audio);
    return true;
  }
  return false;
}

export function attachInput(canvas, world, audio, onRestart) {
  function scalePoint(event) {
    const rect = canvas.getBoundingClientRect();
    return {
      x: (event.clientX - rect.left) * (canvas.width / rect.width),
      y: (event.clientY - rect.top) * (canvas.height / rect.height),
    };
  }
  canvas.addEventListener('mousemove', (event) => {
    const p = scalePoint(event);
    world.mouse.x = p.x;
    world.mouse.y = p.y;
    world.mouse.inside = true;
  });
  canvas.addEventListener('mouseleave', () => { world.mouse.inside = false; });
  canvas.addEventListener('click', (event) => {
    const p = scalePoint(event);
    const action = hitAt(world, p.x, p.y);
    if (!action) return;
    const result = handleAction(world, action, audio);
    if (result === 'restart') onRestart();
  });
  window.addEventListener('keydown', (event) => {
    if (event.repeat) return;
    const key = event.key.toLowerCase();
    if (world.screen === SCREEN_TITLE && (key === 'enter' || key === ' ')) {
      handleAction(world, 'start', audio);
      return;
    }
    if (world.screen === SCREEN_SCORE && key === 'r') { onRestart(); return; }
    if (world.screen !== SCREEN_PLAY) return;
    if (key === 'p' || key === 'escape') { world.paused = !world.paused; return; }
    if (key === 'm') { if (audio) audio.toggleMute(); return; }
    if (world.paused) return;
    if (key === 'n' || key === ' ') { endDay(world, audio); return; }
    if (key === 's') { sellAll(world, audio); return; }
    if (key === 'f') {
      if (world.selected.kind === 'fertilizer' || world.fertilizer > 0) world.selected = { kind: 'fertilizer' };
      else refillWater(world, audio);
      return;
    }
    const seedIndex = ['1', '2', '3', '4', '5'].indexOf(key);
    if (seedIndex >= 0) {
      world.selected = { kind: 'seed', id: CROPS[seedIndex].id };
      if (audio) audio.click();
      return;
    }
    const tool = TOOLS.find((t) => t.key.toLowerCase() === key);
    if (tool) {
      if (tool.id === 'fertilizer' && world.fertilizer <= 0) { buyFertilizer(world, audio); return; }
      world.selected = { kind: tool.id };
      if (audio) audio.click();
    }
  });
}
