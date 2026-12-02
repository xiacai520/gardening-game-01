// Bloom & Grow — the garden simulation: plots, days, seasons, pests, economy.
// One clear job: the rules. No drawing, no input, no sound here.
import {
  COLS, ROWS, DAY_SECONDS, YEAR_DAYS, START_COINS, WATER_MAX,
  SPRINKLER_COST, FERTILIZER_COST, FERTILIZER_BONUS, CROPS, CROP_BY_ID,
  seasonOf, growthRate, sellPrice, plotCenterX, plotCenterY,
} from './config.js';
import { createRng, shuffle } from './random.js';

export const SCREEN_TITLE = 'title';
export const SCREEN_PLAY = 'play';
export const SCREEN_SCORE = 'score';

export const STAGE_SEED = 0;
export const STAGE_SPROUT = 1;
export const STAGE_GROWING = 2;
export const STAGE_MATURE = 3;
export const STAGE_READY = 4;

export function newPlot() {
  return { crop: null, progress: 0, watered: false, health: 3, wilted: false, dead: false, pest: false, weed: false };
}

export function createWorld(seed = 1) {
  const plots = [];
  for (let i = 0; i < COLS * ROWS; i += 1) plots.push(newPlot());
  return {
    seed,
    rng: createRng(seed),
    screen: SCREEN_TITLE,
    paused: false,
    day: 1,
    timeOfDay: 0, // 0..1 within the current day
    coins: START_COINS,
    earned: 0,
    harvests: 0,
    planted: 0,
    wateredCount: 0,
    sold: 0,
    level: 1,
    water: WATER_MAX,
    sprinkler: false,
    fertilizer: 0,
    inventory: Object.fromEntries(CROPS.map((c) => [c.id, 0])),
    plots,
    particles: [],
    toasts: [],
    selected: { kind: 'seed', id: 'carrot' },
    mouse: { x: -1, y: -1, inside: false },
    stats: { bestCombo: 0 },
    over: false,
    finalScore: 0,
  };
}

export function stageOf(plot) {
  if (!plot.crop) return -1;
  const crop = CROP_BY_ID[plot.crop];
  if (plot.progress >= crop.growDays) return STAGE_READY;
  return Math.min(STAGE_MATURE, Math.floor((plot.progress / crop.growDays) * 4));
}

export function isReady(plot) {
  return plot.crop !== null && stageOf(plot) === STAGE_READY;
}

export function scoreOf(world) {
  return world.earned + world.harvests * 15 + (world.level - 1) * 50;
}

export function toast(world, text, color = '#fff8e1') {
  world.toasts.push({ text, color, life: 2.6 });
  if (world.toasts.length > 4) world.toasts.shift();
}

export function burst(world, x, y, color, n = 14) {
  for (let i = 0; i < n; i += 1) {
    const a = world.rng() * Math.PI * 2;
    const sp = 40 + world.rng() * 120;
    world.particles.push({ x, y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp - 60, life: 0.7 + world.rng() * 0.4, max: 1, color, r: 2 + world.rng() * 3 });
  }
}

function levelCheck(world, audio) {
  const want = 1 + Math.floor(world.harvests / 5);
  if (want > world.level) {
    world.level = want;
    toast(world, `Level ${world.level}! Your garden is famous now.`, '#ffe082');
    if (audio) audio.levelUp();
  }
}

// --- player actions; each returns true when it did something ---

export function plantSeed(world, index, audio) {
  const plot = world.plots[index];
  const sel = world.selected;
  if (sel.kind !== 'seed' || !plot || plot.crop || plot.weed || plot.dead) return false;
  const crop = CROP_BY_ID[sel.id];
  if (world.coins < crop.cost) {
    toast(world, `Not enough coins for ${crop.name} seeds (${crop.cost}).`, '#ffab91');
    if (audio) audio.error();
    return false;
  }
  world.coins -= crop.cost;
  plot.crop = crop.id;
  plot.progress = 0;
  plot.health = 3;
  plot.wilted = false;
  plot.watered = false;
  world.planted += 1;
  burst(world, plotCenterX(index), plotCenterY(index), '#aed581', 8);
  if (audio) audio.plant();
  return true;
}

export function waterPlot(world, index, audio) {
  const plot = world.plots[index];
  if (!plot || !plot.crop || plot.dead) return false;
  if (plot.watered) return false;
  if (world.water <= 0) {
    toast(world, 'The can is empty — refill at the well!', '#ffab91');
    if (audio) audio.error();
    return false;
  }
  world.water -= 1;
  plot.watered = true;
  if (plot.wilted) { plot.wilted = false; plot.health = 1; }
  world.wateredCount += 1;
  burst(world, plotCenterX(index), plotCenterY(index) - 10, '#4fc3f7', 10);
  if (audio) audio.water();
  return true;
}

export function harvestPlot(world, index, audio) {
  const plot = world.plots[index];
  if (!plot || !isReady(plot)) return false;
  const crop = CROP_BY_ID[plot.crop];
  world.inventory[crop.id] += 1;
  world.harvests += 1;
  burst(world, plotCenterX(index), plotCenterY(index) - 16, crop.fruit, 18);
  world.plots[index] = newPlot();
  if (world.plots[index]) world.plots[index].weed = false;
  levelCheck(world, audio);
  if (audio) audio.harvest();
  return true;
}

export function clearWeed(world, index, audio) {
  const plot = world.plots[index];
  if (!plot || !plot.weed) return false;
  plot.weed = false;
  burst(world, plotCenterX(index), plotCenterY(index), '#81c784', 8);
  if (audio) audio.clear();
  return true;
}

export function sprayPest(world, index, audio) {
  const plot = world.plots[index];
  if (!plot || !plot.pest) return false;
  plot.pest = false;
  burst(world, plotCenterX(index), plotCenterY(index) - 8, '#ce93d8', 10);
  if (audio) audio.clear();
  return true;
}

export function shovelPlot(world, index, audio) {
  const plot = world.plots[index];
  if (!plot) return false;
  if (plot.weed) return clearWeed(world, index, audio);
  if (!plot.crop) return false;
  world.plots[index] = newPlot();
  burst(world, plotCenterX(index), plotCenterY(index), '#bcaaa4', 8);
  if (audio) audio.clear();
  return true;
}

export function fertilizePlot(world, index, audio) {
  const plot = world.plots[index];
  if (!plot || !plot.crop || plot.dead || world.fertilizer <= 0) return false;
  if (isReady(plot)) return false;
  world.fertilizer -= 1;
  const crop = CROP_BY_ID[plot.crop];
  plot.progress = Math.min(crop.growDays, plot.progress + FERTILIZER_BONUS);
  burst(world, plotCenterX(index), plotCenterY(index) - 12, '#fff176', 12);
  if (audio) audio.plant();
  return true;
}

export function refillWater(world, audio) {
  if (world.water >= WATER_MAX) return false;
  world.water = WATER_MAX;
  toast(world, 'Watering can refilled at the well.', '#b3e5fc');
  if (audio) audio.water();
  return true;
}

export function buySprinkler(world, audio) {
  if (world.sprinkler || world.coins < SPRINKLER_COST) {
    if (audio) audio.error();
    return false;
  }
  world.coins -= SPRINKLER_COST;
  world.sprinkler = true;
  toast(world, 'Sprinkler installed! It waters every bed each morning.', '#ffe082');
  if (audio) audio.coin();
  return true;
}

export function buyFertilizer(world, audio) {
  if (world.coins < FERTILIZER_COST) {
    if (audio) audio.error();
    return false;
  }
  world.coins -= FERTILIZER_COST;
  world.fertilizer += 1;
  toast(world, 'Bought a bag of fertilizer.', '#fff176');
  if (audio) audio.coin();
  return true;
}

export function sellAll(world, audio) {
  let gain = 0;
  let count = 0;
  for (const crop of CROPS) {
    const n = world.inventory[crop.id];
    if (n > 0) {
      gain += n * sellPrice(crop, world.day);
      count += n;
      world.inventory[crop.id] = 0;
    }
  }
  if (count === 0) {
    toast(world, 'Nothing to sell yet — harvest something first!', '#ffab91');
    if (audio) audio.error();
    return false;
  }
  world.coins += gain;
  world.earned += gain;
  world.sold += count;
  toast(world, `Sold ${count} crops for ${gain} coins!`, '#ffe082');
  if (audio) audio.coin();
  return true;
}

// --- the day cycle ---

export function endDay(world, audio) {
  const season = seasonOf(world.day);
  for (const plot of world.plots) {
    if (!plot.crop || plot.dead) continue;
    const crop = CROP_BY_ID[plot.crop];
    if (plot.pest) {
      plot.health -= 1;
      plot.progress = Math.max(0, plot.progress - 0.25);
    }
    if (plot.watered) {
      plot.progress += growthRate(crop, world.day);
      plot.health = Math.min(3, plot.health + 1);
      plot.wilted = false;
    } else {
      plot.health -= 1;
      if (plot.health <= 0) plot.wilted = true;
    }
    if (plot.wilted && plot.health <= -1) {
      plot.dead = true;
      plot.crop = null;
      plot.progress = 0;
    }
    plot.watered = false;
  }
  // Overnight visitors: weeds on empty beds, aphids on planted ones.
  const empties = world.plots.map((p, i) => ({ p, i })).filter(({ p }) => !p.crop && !p.weed);
  const planted = world.plots.map((p, i) => ({ p, i })).filter(({ p }) => p.crop && !p.pest && !p.dead);
  const weedCount = Math.floor(world.rng() * 3);
  for (const { p } of shuffle(world.rng, empties).slice(0, weedCount)) p.weed = true;
  const pestCount = world.day >= 3 ? Math.floor(world.rng() * 3) : 0;
  for (const { p } of shuffle(world.rng, planted).slice(0, pestCount)) p.pest = true;

  world.day += 1;
  world.timeOfDay = 0;
  if (world.sprinkler) {
    for (const plot of world.plots) if (plot.crop && !plot.dead) plot.watered = true;
    toast(world, 'The sprinkler watered every bed this morning.', '#b3e5fc');
  }
  const newSeason = seasonOf(world.day);
  if (world.day > YEAR_DAYS) {
    world.over = true;
    world.finalScore = scoreOf(world);
    world.screen = SCREEN_SCORE;
    if (audio) audio.dayEnd();
    return;
  }
  if (newSeason.name !== season.name) {
    toast(world, `${newSeason.name} arrives! ${newSeason.bonus ? `${CROP_BY_ID[newSeason.bonus].name} grows faster now.` : ''}`, '#ffe082');
  } else {
    toast(world, `Day ${world.day} — ${newSeason.name}. Time to tend the garden!`, '#fff8e1');
  }
  if (audio) audio.dayEnd();
}

export function tick(world, dt, audio) {
  if (world.screen !== SCREEN_PLAY || world.paused || world.over) return;
  world.timeOfDay += dt / DAY_SECONDS;
  if (world.timeOfDay >= 1) endDay(world, audio);
  for (const p of world.particles) {
    p.life -= dt;
    p.x += p.vx * dt;
    p.y += p.vy * dt;
    p.vy += 260 * dt;
  }
  world.particles = world.particles.filter((p) => p.life > 0);
  for (const t of world.toasts) t.life -= dt;
  world.toasts = world.toasts.filter((t) => t.life > 0);
}
