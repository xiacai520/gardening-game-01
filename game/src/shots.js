// Bloom & Grow — deterministic screenshot scenes and the scripted play test.
// One clear job: stage real game states for ?shot= and drive ?test= playthroughs.
// Every scene plays the real rules forward from a fresh world with a fixed seed,
// so the same seed always gives the same frame.
import { createWorld, endDay, plantSeed, waterPlot, harvestPlot, sellAll, refillWater, SCREEN_PLAY, SCREEN_SCORE } from './world.js';
import { CROPS, CROP_BY_ID } from './config.js';
import { shuffle } from './random.js';

function plantScattered(world) {
  const order = ['carrot', 'sunflower', 'tomato', 'strawberry', 'pumpkin'];
  const scattered = shuffle(world.rng, world.plots.map((_, i) => i));
  for (const i of scattered) {
    const plot = world.plots[i];
    if (!plot.crop && !plot.weed && !plot.dead) {
      let crop = CROP_BY_ID[order[(i + world.day) % order.length]];
      if (world.coins < crop.cost) {
        // Fall back to the cheapest crop we can afford, so beds fill up.
        crop = CROPS.find((c) => world.coins >= c.cost) || null;
      }
      if (!crop) continue;
      world.selected = { kind: 'seed', id: crop.id };
      plantSeed(world, i, null);
    }
  }
}

function waterAll(world) {
  // Water in a rotating order so no bed is always left thirsty.
  const scattered = shuffle(world.rng, world.plots.map((_, i) => i));
  for (const i of scattered) {
    const plot = world.plots[i];
    if (plot.crop && !plot.watered) {
      if (world.water <= 0) break;
      waterPlot(world, i, null);
    }
  }
}

function harvestAll(world) {
  for (let i = 0; i < world.plots.length; i += 1) {
    if (world.plots[i].crop) harvestPlot(world, i, null);
  }
}

function autopilotDay(world, { harvest = true } = {}) {
  // Refill at the well, plant a rotating mix on empty beds in a scattered
  // order (so the garden fills evenly), water, harvest, sell what we have.
  refillWater(world, null);
  plantScattered(world);
  waterAll(world);
  if (harvest) {
    harvestAll(world);
    if (CROPS.some((c) => world.inventory[c.id] > 0)) sellAll(world, null);
  }
  world.toasts = [];
}

function runDays(world, n) {
  for (let d = 0; d < n; d += 1) {
    autopilotDay(world);
    endDay(world, null);
    if (world.screen === SCREEN_SCORE) break;
  }
}

/** Water everything, let one night pass, then plant and water again — without
 * harvesting, so ripe crops stay on the beds for the screenshot. */
function ripenOneDay(world) {
  refillWater(world, null);
  waterAll(world);
  endDay(world, null);
  if (world.screen === SCREEN_SCORE) return;
  refillWater(world, null);
  plantScattered(world);
  waterAll(world);
}

/**
 * Stage `world` for a named screenshot scene and return the screen to draw.
 * start: day 4 garden, mixed growth stages, watering can in hand.
 * water: day 6 garden, can selected, freshly watered beds.
 * harvest: day 11 garden, basket full, ready crops glowing.
 * end: the year-over score screen after a full 28-day year.
 */
export function stageShot(name, world) {
  world.screen = SCREEN_PLAY;
  world.paused = false;
  world.toasts = [];
  if (name === 'water') {
    runDays(world, 5);
    autopilotDay(world, { harvest: false });
    ripenOneDay(world);
    world.selected = { kind: 'can' };
    world.mouse = { x: 700, y: 320, inside: true };
    world.toasts = [];
    return { screen: SCREEN_PLAY };
  }
  if (name === 'harvest') {
    runDays(world, 10);
    // Two ripening days without harvesting: plant, water, let the fast crops
    // ripen, then pick a few into the basket and leave the rest glowing READY.
    refillWater(world, null);
    plantScattered(world);
    for (let d = 0; d < 2; d += 1) {
      refillWater(world, null);
      waterAll(world);
      endDay(world, null);
      if (world.screen === SCREEN_SCORE) break;
    }
    let picked = 0;
    for (let i = 0; i < world.plots.length && picked < 4; i += 1) {
      if (harvestPlot(world, i, null)) picked += 1;
    }
    world.selected = { kind: 'seed', id: 'pumpkin' };
    world.toasts = [];
    return { screen: SCREEN_PLAY };
  }
  if (name === 'end') {
    runDays(world, 28);
    if (world.screen !== SCREEN_SCORE) {
      // A stingy autopilot can stall the year; force the score screen.
      world.day = 29;
      world.over = true;
      world.finalScore = world.earned + world.harvests * 15 + (world.level - 1) * 50;
      world.screen = SCREEN_SCORE;
    }
    world.toasts = [];
    return { screen: SCREEN_SCORE };
  }
  // Default: start / cover. Leave the ripe crops on the beds (no harvest)
  // so the cover shows beds at every stage of growth.
  runDays(world, 4);
  autopilotDay(world, { harvest: false });
  ripenOneDay(world);
  world.selected = { kind: 'can' };
  world.mouse = { x: 620, y: 300, inside: true };
  world.timeOfDay = 0.25;
  world.toasts = [];
  return { screen: SCREEN_PLAY };
}

/** Scripted playthrough for ?test=1: plants, waters, advances days, harvests, sells. */
export function runTest(world) {
  const log = [];
  world.screen = SCREEN_PLAY;
  world.selected = { kind: 'seed', id: 'carrot' };
  let planted = 0;
  for (let i = 0; i < 6; i += 1) if (plantSeed(world, i, null)) planted += 1;
  log.push(`planted=${planted}`);
  let watered = 0;
  for (let i = 0; i < 6; i += 1) if (waterPlot(world, i, null)) watered += 1;
  log.push(`watered=${watered}`);
  const coinsAfterPlant = world.coins;
  for (let d = 0; d < 3; d += 1) {
    for (let i = 0; i < world.plots.length; i += 1) {
      if (world.plots[i].crop && !world.plots[i].watered && world.water > 0) waterPlot(world, i, null);
    }
    endDay(world, null);
  }
  let harvested = 0;
  for (let i = 0; i < world.plots.length; i += 1) if (harvestPlot(world, i, null)) harvested += 1;
  const sold = sellAll(world, null);
  log.push(`day=${world.day}`);
  log.push(`harvested=${harvested}`);
  log.push(`sold=${sold}`);
  log.push(`coins=${world.coins}`);
  log.push(`coinsAfterPlant=${coinsAfterPlant}`);
  log.push(`earned=${world.earned}`);
  log.push(`score=${world.earned + world.harvests * 15}`);
  log.push(`inventoryEmpty=${CROPS.every((c) => world.inventory[c.id] === 0)}`);
  return log.join(' ');
}
