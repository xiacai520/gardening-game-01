// Bloom & Grow — all canvas drawing: beds, plants, HUD, calendar, overlays.
// One clear job: turn the world state into a picture. No rules live here.
import {
  VIEW, TOP_H, SIDE_W, GARDEN, COLS, ROWS, WATER_MAX,
  CROPS, CROP_BY_ID, TOOLS, SEASONS, seasonOf, dayInSeason, sellPrice, plotRect,
} from './config.js';
import { stageOf, isReady, scoreOf, SCREEN_TITLE, SCREEN_PLAY, SCREEN_SCORE } from './world.js';

// Sidebar panels (shared with input.js hit-testing).
export const LAYOUT = {
  seeds: { x: 8, y: 72, w: SIDE_W - 16, h: 258, rowH: 44 },
  tools: { x: 8, y: 338, w: SIDE_W - 16, h: 250, rowH: 36 },
  basket: { x: 8, y: 596, w: SIDE_W - 16, h: 118 },
  well: { x: 8, y: 722, w: SIDE_W - 16, h: 52 },
  endDay: { x: 972, y: 10, w: 118, h: 44 },
  pause: { x: 1098, y: 10, w: 72, h: 44 },
  mute: { x: 1178, y: 10, w: 84, h: 44 },
};

function rr(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function text(ctx, s, x, y, size, color, align = 'left', weight = '600') {
  ctx.fillStyle = color;
  ctx.font = `${weight} ${size}px system-ui, sans-serif`;
  ctx.textAlign = align;
  ctx.textBaseline = 'middle';
  ctx.fillText(s, x, y);
}

function leaf(ctx, x, y, len, angle, color) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(angle);
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.ellipse(0, -len / 2, len * 0.32, len / 2, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

function drawPlant(ctx, crop, stage, cx, baseY, scale, wilted, dead) {
  const s = scale;
  if (dead) {
    ctx.strokeStyle = '#6d4c41';
    ctx.lineWidth = 3 * s;
    ctx.beginPath();
    ctx.moveTo(cx - 10 * s, baseY - 18 * s); ctx.lineTo(cx + 10 * s, baseY);
    ctx.moveTo(cx + 10 * s, baseY - 18 * s); ctx.lineTo(cx - 10 * s, baseY);
    ctx.stroke();
    return;
  }
  const col = wilted ? '#8d6e63' : crop.leaf;
  if (stage === 0) {
    ctx.fillStyle = wilted ? '#8d6e63' : '#d7ccc8';
    for (const dx of [-8, 0, 8]) {
      ctx.beginPath(); ctx.arc(cx + dx * s, baseY - 4 * s, 3 * s, 0, Math.PI * 2); ctx.fill();
    }
    return;
  }
  // Stem
  ctx.strokeStyle = col;
  ctx.lineWidth = 4 * s;
  ctx.beginPath();
  ctx.moveTo(cx, baseY);
  const topY = baseY - (stage === 1 ? 12 : stage === 2 ? 22 : 30) * s;
  ctx.lineTo(cx, topY);
  ctx.stroke();
  if (stage === 1) {
    leaf(ctx, cx, baseY - 8 * s, 10 * s, -0.7, col);
    leaf(ctx, cx, baseY - 8 * s, 10 * s, 0.7, col);
    return;
  }
  leaf(ctx, cx, baseY - 12 * s, 16 * s, -0.9, col);
  leaf(ctx, cx, baseY - 12 * s, 16 * s, 0.9, col);
  if (stage >= 3) {
    leaf(ctx, cx, baseY - 20 * s, 15 * s, -0.5, col);
    leaf(ctx, cx, baseY - 20 * s, 15 * s, 0.5, col);
  }
  if (crop.id === 'sunflower') {
    const fy = baseY - 40 * s;
    ctx.fillStyle = wilted ? '#a1887f' : crop.fruit;
    for (let i = 0; i < 8; i += 1) {
      const a = (i / 8) * Math.PI * 2;
      ctx.beginPath();
      ctx.ellipse(cx + Math.cos(a) * 13 * s, fy + Math.sin(a) * 13 * s, 7 * s, 4 * s, a, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.fillStyle = '#5d4037';
    ctx.beginPath(); ctx.arc(cx, fy, 9 * s, 0, Math.PI * 2); ctx.fill();
    return;
  }
  if (stage === 3) {
    ctx.fillStyle = crop.fruit;
    ctx.globalAlpha = 0.9;
    ctx.beginPath(); ctx.arc(cx, baseY - 26 * s, 5 * s, 0, Math.PI * 2); ctx.fill();
    ctx.globalAlpha = 1;
    return;
  }
  if (stage === 4) {
    const fruit = crop.fruit;
    ctx.fillStyle = fruit;
    if (crop.id === 'pumpkin') {
      ctx.beginPath(); ctx.ellipse(cx, baseY - 14 * s, 20 * s, 15 * s, 0, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = 'rgba(0,0,0,0.25)';
      ctx.lineWidth = 2 * s;
      for (const dx of [-8, 0, 8]) {
        ctx.beginPath(); ctx.ellipse(cx + dx * s, baseY - 14 * s, 5 * s, 14 * s, 0, 0, Math.PI * 2); ctx.stroke();
      }
    } else if (crop.id === 'carrot') {
      ctx.beginPath();
      ctx.moveTo(cx - 8 * s, baseY - 18 * s);
      ctx.lineTo(cx + 8 * s, baseY - 18 * s);
      ctx.lineTo(cx, baseY - 2 * s);
      ctx.closePath(); ctx.fill();
    } else {
      for (const [dx, dy, r] of [[-10, -24, 7], [8, -28, 7], [0, -18, 8]]) {
        ctx.beginPath(); ctx.arc(cx + dx * s, baseY + dy * s, r * s, 0, Math.PI * 2); ctx.fill();
      }
    }
    // Ready sparkle ring.
    ctx.strokeStyle = 'rgba(255, 235, 59, 0.9)';
    ctx.lineWidth = 2.5;
    ctx.beginPath(); ctx.arc(cx, baseY - 18 * s, 30 * s, 0, Math.PI * 2); ctx.stroke();
  }
}

function drawPlot(ctx, world, index) {
  const plot = world.plots[index];
  const r = plotRect(index);
  const season = seasonOf(world.day);
  ctx.fillStyle = plot.watered ? '#4e3421' : season.soil;
  rr(ctx, r.x, r.y, r.w, r.h, 10);
  ctx.fill();
  ctx.strokeStyle = 'rgba(0,0,0,0.18)';
  ctx.lineWidth = 2;
  for (let i = 1; i <= 2; i += 1) {
    ctx.beginPath();
    ctx.moveTo(r.x + 8, r.y + (r.h / 3) * i);
    ctx.lineTo(r.x + r.w - 8, r.y + (r.h / 3) * i);
    ctx.stroke();
  }
  ctx.strokeStyle = 'rgba(255,255,255,0.14)';
  ctx.strokeRect(r.x + 1, r.y + 1, r.w - 2, r.h - 2);
  const cx = r.x + r.w / 2;
  const baseY = r.y + r.h - 12;
  if (plot.weed) {
    ctx.strokeStyle = '#558b2f';
    ctx.lineWidth = 3;
    for (const dx of [-14, -5, 4, 13]) {
      ctx.beginPath();
      ctx.moveTo(cx + dx, baseY);
      ctx.quadraticCurveTo(cx + dx + 4, baseY - 22, cx + dx - 2, baseY - 30);
      ctx.stroke();
    }
    text(ctx, 'weed — click to pull', cx, r.y + 12, 11, '#dcedc8', 'center');
  }
  if (plot.crop) {
    const crop = CROP_BY_ID[plot.crop];
    const stage = stageOf(plot);
    drawPlant(ctx, crop, stage, cx, baseY, 1.45, plot.wilted, plot.dead);
    if (plot.wilted && !plot.dead) text(ctx, 'thirsty!', cx, r.y + 12, 11, '#ffcc80', 'center');
    if (plot.pest) {
      ctx.fillStyle = '#4a148c';
      for (const [dx, dy] of [[-12, -26], [4, -30], [12, -20]]) {
        ctx.beginPath(); ctx.arc(cx + dx, baseY + dy, 4, 0, Math.PI * 2); ctx.fill();
      }
      text(ctx, 'aphids!', cx, r.y + 12, 11, '#ce93d8', 'center');
    }
    if (plot.watered) {
      ctx.fillStyle = 'rgba(79,195,247,0.85)';
      for (const [dx, dy] of [[-24, -8], [24, -6], [0, -2]]) {
        ctx.beginPath(); ctx.arc(cx + dx, baseY + dy, 3, 0, Math.PI * 2); ctx.fill();
      }
    }
    if (isReady(plot)) text(ctx, '★ READY ★', cx, r.y + 12, 12, '#fff176', 'center', '800');
  }
  if (plot.dead) text(ctx, 'dead — shovel it out', cx, r.y + 12, 11, '#bcaaa4', 'center');
}

function drawWateringCan(ctx, x, y, scale = 1) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(scale, scale);
  ctx.fillStyle = '#29b6f6';
  rr(ctx, -16, -12, 30, 22, 6); ctx.fill();
  ctx.fillStyle = '#0288d1';
  ctx.beginPath(); ctx.moveTo(12, -6); ctx.lineTo(26, 2); ctx.lineTo(26, 8); ctx.lineTo(12, 2); ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#4fc3f7';
  ctx.beginPath(); ctx.arc(28, 8, 4, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = '#0288d1';
  ctx.lineWidth = 4;
  ctx.beginPath(); ctx.arc(-16, -1, 9, Math.PI * 0.6, Math.PI * 1.5); ctx.stroke();
  ctx.fillStyle = '#b3e5fc';
  ctx.fillRect(-10, -16, 18, 5);
  ctx.restore();
}

function drawTopBar(ctx, world) {
  ctx.fillStyle = 'rgba(46, 64, 32, 0.92)';
  ctx.fillRect(0, 0, VIEW.width, TOP_H);
  text(ctx, '🌱 Bloom & Grow', 16, 34, 24, '#f1f8e9', 'left', '800');
  const season = seasonOf(world.day);
  text(ctx, `🪙 ${world.coins}`, 252, 34, 22, '#ffe082', 'left', '800');
  text(ctx, `Day ${world.day} · ${season.name}`, 400, 26, 18, '#ffffff');
  // Season calendar: 7 dots for the days of this season, filled so far.
  for (let i = 0; i < 7; i += 1) {
    ctx.fillStyle = i < dayInSeason(world.day) ? season.color : 'rgba(255,255,255,0.25)';
    ctx.beginPath(); ctx.arc(410 + i * 18, 48, 5.5, 0, Math.PI * 2); ctx.fill();
  }
  // Water tank.
  text(ctx, '💧 Water', 610, 26, 14, '#b3e5fc');
  ctx.fillStyle = 'rgba(255,255,255,0.2)';
  rr(ctx, 610, 36, 130, 14, 7); ctx.fill();
  ctx.fillStyle = '#4fc3f7';
  rr(ctx, 610, 36, (130 * world.water) / WATER_MAX, 14, 7); ctx.fill();
  text(ctx, `${world.water}/${WATER_MAX}`, 746, 43, 13, '#e1f5fe');
  text(ctx, `Score ${scoreOf(world)}`, 795, 26, 16, '#ffffff', 'left', '700');
  text(ctx, `Lv ${world.level} · ${world.harvests} 🌾`, 795, 48, 13, 'rgba(255,255,255,0.75)');
  // Buttons.
  for (const [key, label] of [['endDay', '☀️ End Day (N)'], ['pause', world.paused ? '▶️ Resume' : '⏸️ Pause'], ['mute', '🔊 Sound']]) {
    const b = LAYOUT[key];
    ctx.fillStyle = key === 'endDay' ? '#ffb300' : 'rgba(255,255,255,0.16)';
    rr(ctx, b.x, b.y, b.w, b.h, 10); ctx.fill();
    text(ctx, label, b.x + b.w / 2, b.y + b.h / 2 + 1, 15, key === 'endDay' ? '#3e2723' : '#ffffff', 'center', '700');
  }
}

function drawSidebar(ctx, world) {
  const season = seasonOf(world.day);
  // Seeds panel.
  const s = LAYOUT.seeds;
  ctx.fillStyle = 'rgba(255,255,255,0.92)';
  rr(ctx, s.x, s.y, s.w, s.h, 12); ctx.fill();
  text(ctx, '🌱 Seeds — click to pick', s.x + 10, s.y + 16, 14, '#33691e', 'left', '800');
  CROPS.forEach((crop, i) => {
    const y = s.y + 32 + i * s.rowH;
    const selected = world.selected.kind === 'seed' && world.selected.id === crop.id;
    if (selected) { ctx.fillStyle = '#dcedc8'; rr(ctx, s.x + 6, y, s.w - 12, s.rowH - 4, 8); ctx.fill(); }
    text(ctx, crop.emoji, s.x + 12, y + 20, 22, '#000');
    text(ctx, crop.name, s.x + 42, y + 13, 14, '#212121', 'left', '700');
    text(ctx, `${crop.cost}🪙 · ${crop.growDays}d · sells ${sellPrice(crop, world.day)}🪙`, s.x + 42, y + 31, 12, '#616161');
    if (season.name === crop.season) text(ctx, '★ season!', s.x + s.w - 12, y + 13, 12, '#f57f17', 'right', '800');
    text(ctx, `${i + 1}`, s.x + s.w - 12, y + 31, 11, '#9e9e9e', 'right');
  });
  // Tools panel.
  const t = LAYOUT.tools;
  ctx.fillStyle = 'rgba(255,255,255,0.92)';
  rr(ctx, t.x, t.y, t.w, t.h, 12); ctx.fill();
  text(ctx, '🧰 Tools', t.x + 10, t.y + 16, 14, '#33691e', 'left', '800');
  TOOLS.forEach((tool, i) => {
    const y = t.y + 32 + i * t.rowH;
    const selected = world.selected.kind === tool.id;
    if (selected) { ctx.fillStyle = '#e3f2fd'; rr(ctx, t.x + 6, y, t.w - 12, t.rowH - 4, 8); ctx.fill(); }
    const label = tool.id === 'fertilizer' ? `Fertilizer ×${world.fertilizer}` : tool.name;
    text(ctx, label, t.x + 12, y + 18, 14, '#212121', 'left', '700');
    text(ctx, `[${tool.key}]`, t.x + t.w - 12, y + 18, 12, '#9e9e9e', 'right');
  });
  const buyY = t.y + 32 + 4 * t.rowH;
  ctx.fillStyle = world.sprinkler ? '#c8e6c9' : '#fff8e1';
  rr(ctx, t.x + 6, buyY, t.w - 12, 30, 8); ctx.fill();
  text(ctx, world.sprinkler ? '✅ Sprinkler installed' : `💦 Sprinkler — ${60}🪙`, t.x + 12, buyY + 15, 12, '#4e3421', 'left', '700');
  const fertY = buyY + 36;
  ctx.fillStyle = '#fff8e1';
  rr(ctx, t.x + 6, fertY, t.w - 12, 30, 8); ctx.fill();
  text(ctx, `🌿 Buy fertilizer — ${25}🪙`, t.x + 12, fertY + 15, 12, '#4e3421', 'left', '700');
  // Harvest basket.
  const b = LAYOUT.basket;
  ctx.fillStyle = 'rgba(255,255,255,0.92)';
  rr(ctx, b.x, b.y, b.w, b.h, 12); ctx.fill();
  text(ctx, '🧺 Harvest Basket', b.x + 10, b.y + 16, 14, '#33691e', 'left', '800');
  CROPS.forEach((crop, i) => {
    const x = b.x + 14 + i * 36;
    text(ctx, crop.emoji, x, b.y + 46, 20, '#000', 'center');
    text(ctx, `${world.inventory[crop.id]}`, x, b.y + 68, 13, '#212121', 'center', '700');
  });
  ctx.fillStyle = '#ffb300';
  rr(ctx, b.x + 10, b.y + 80, b.w - 20, 30, 8); ctx.fill();
  text(ctx, '💰 Sell All (S)', b.x + b.w / 2, b.y + 95, 14, '#3e2723', 'center', '800');
  // Well.
  const w = LAYOUT.well;
  ctx.fillStyle = '#e1f5fe';
  rr(ctx, w.x, w.y, w.w, w.h, 12); ctx.fill();
  text(ctx, '⛲ Well — refill the can (F)', w.x + w.w / 2, w.y + 18, 13, '#01579b', 'center', '800');
  text(ctx, '1-5 seeds · Q can · N end day', w.x + w.w / 2, w.y + 38, 11, '#546e7a', 'center');
}

function drawGarden(ctx, world) {
  const season = seasonOf(world.day);
  const grad = ctx.createLinearGradient(0, TOP_H, 0, VIEW.height);
  grad.addColorStop(0, season.sky);
  grad.addColorStop(1, '#8bc34a');
  ctx.fillStyle = grad;
  ctx.fillRect(GARDEN.x - 8, GARDEN.y - 8, GARDEN.w + 16, GARDEN.h + 16);
  // Fence.
  ctx.strokeStyle = '#8d6e63';
  ctx.lineWidth = 4;
  rr(ctx, GARDEN.x - 8, GARDEN.y - 8, GARDEN.w + 16, GARDEN.h + 16, 12);
  ctx.stroke();
  for (let i = 0; i < world.plots.length; i += 1) drawPlot(ctx, world, i);
  // Day / night tint.
  const t = world.timeOfDay;
  if (t > 0.7) {
    ctx.fillStyle = `rgba(26, 35, 126, ${(t - 0.7) * 0.5})`;
    ctx.fillRect(GARDEN.x - 8, GARDEN.y - 8, GARDEN.w + 16, GARDEN.h + 16);
  }
  // Particles.
  for (const p of world.particles) {
    ctx.globalAlpha = Math.max(0, p.life / p.max);
    ctx.fillStyle = p.color;
    ctx.beginPath(); ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2); ctx.fill();
  }
  ctx.globalAlpha = 1;
  // Watering can in hand follows the mouse.
  if (world.mouse.inside && world.selected.kind === 'can') {
    drawWateringCan(ctx, world.mouse.x + 18, world.mouse.y - 6, 1.1);
    if (world.mouse.y > GARDEN.y && world.mouse.x > GARDEN.x) {
      ctx.fillStyle = 'rgba(79,195,247,0.5)';
      for (let i = 0; i < 3; i += 1) {
        ctx.beginPath(); ctx.arc(world.mouse.x + 26 + i * 7, world.mouse.y + 26 + i * 4, 2.5, 0, Math.PI * 2); ctx.fill();
      }
    }
  }
  // Toasts.
  world.toasts.forEach((toast, i) => {
    ctx.globalAlpha = Math.min(1, toast.life);
    const w = ctx.measureText(toast.text).width + 28;
    ctx.fillStyle = 'rgba(33,33,33,0.85)';
    rr(ctx, VIEW.width / 2 - 160, VIEW.height - 96 - i * 34, 320, 28, 14); ctx.fill();
    text(ctx, toast.text, VIEW.width / 2, VIEW.height - 82 - i * 34, 13, toast.color, 'center');
  });
  ctx.globalAlpha = 1;
}

function overlay(ctx, title, lines, button) {
  ctx.fillStyle = 'rgba(20, 30, 16, 0.72)';
  ctx.fillRect(0, 0, VIEW.width, VIEW.height);
  ctx.fillStyle = '#f1f8e9';
  rr(ctx, VIEW.width / 2 - 330, 150, 660, 470, 20); ctx.fill();
  text(ctx, title, VIEW.width / 2, 205, 34, '#33691e', 'center', '800');
  let y = 258;
  for (const line of lines) {
    text(ctx, line, VIEW.width / 2, y, 16, '#424242', 'center');
    y += 30;
  }
  if (button) {
    ctx.fillStyle = '#7cb342';
    rr(ctx, VIEW.width / 2 - 130, 560, 260, 52, 14); ctx.fill();
    text(ctx, button, VIEW.width / 2, 587, 19, '#ffffff', 'center', '800');
  }
}

export function drawGame(ctx, world) {
  ctx.clearRect(0, 0, VIEW.width, VIEW.height);
  drawGarden(ctx, world);
  drawSidebar(ctx, world);
  drawTopBar(ctx, world);
  if (world.paused && world.screen === SCREEN_PLAY) {
    overlay(ctx, '⏸️ Paused', ['Take a breath — the garden will wait.', 'Press P or click Resume to keep playing.'], '▶️ Resume');
  }
  if (world.screen === SCREEN_TITLE) {
    overlay(ctx, '🌱 Bloom & Grow', [
      'Plant seeds, water them, and harvest before the season turns.',
      'Each crop pays off on its own schedule — plant for the season!',
      'Watch for aphids and weeds. A thirsty plant wilts, then dies.',
      'Sell your harvest, buy a sprinkler, and grow the best garden.',
      '28 days, 4 seasons. How rich can your garden get?',
    ], '▶️ Start Gardening (Enter)');
  }
  if (world.screen === SCREEN_SCORE) {
    const lines = [
      `Final score: ${world.finalScore}`,
      `Coins earned: ${world.earned}  ·  Harvests: ${world.harvests}  ·  Planted: ${world.planted}`,
      `Sold: ${world.sold} crops  ·  Reached level ${world.level}`,
      world.finalScore >= 600 ? '🏆 A legendary harvest! The village feasts on your garden.' :
      world.finalScore >= 350 ? '🌻 A fine season — your neighbours are impressed.' :
      '🌱 A gentle first season. Plant more, water daily, sell often!',
      'Press R to play another year.',
    ];
    overlay(ctx, '🍂 The Year Is Over', lines, '↻ Play Again (R)');
  }
}

// --- hit-testing: returns an action id for a canvas point, or null ---
export function hitAt(world, x, y) {
  if (world.screen === SCREEN_TITLE) return 'start';
  if (world.screen === SCREEN_SCORE) return 'restart';
  if (world.paused) {
    if (x > VIEW.width / 2 - 130 && x < VIEW.width / 2 + 130 && y > 560 && y < 612) return 'resume';
    return null;
  }
  if (y < TOP_H) {
    const { endDay, pause, mute } = LAYOUT;
    if (x >= endDay.x && x <= endDay.x + endDay.w && y >= endDay.y && y <= endDay.y + endDay.h) return 'endday';
    if (x >= pause.x && x <= pause.x + pause.w && y >= pause.y && y <= pause.y + pause.h) return 'pause';
    if (x >= mute.x && x <= mute.x + mute.w && y >= mute.y && y <= mute.y + mute.h) return 'mute';
    return null;
  }
  if (x < SIDE_W) {
    const s = LAYOUT.seeds;
    if (y >= s.y + 32 && y < s.y + 32 + CROPS.length * s.rowH && x >= s.x && x <= s.x + s.w) {
      const i = Math.floor((y - s.y - 32) / s.rowH);
      return `seed:${CROPS[i].id}`;
    }
    const t = LAYOUT.tools;
    if (y >= t.y + 32 && y < t.y + 32 + TOOLS.length * t.rowH && x >= t.x && x <= t.x + t.w) {
      const i = Math.floor((y - t.y - 32) / t.rowH);
      return `tool:${TOOLS[i].id}`;
    }
    const buyY = t.y + 32 + 4 * t.rowH;
    if (y >= buyY && y < buyY + 30 && x >= t.x + 6 && x <= t.x + t.w - 6) return 'sprinkler';
    if (y >= buyY + 36 && y < buyY + 66 && x >= t.x + 6 && x <= t.x + t.w - 6) return 'buyfert';
    const b = LAYOUT.basket;
    if (y >= b.y + 80 && y < b.y + 110 && x >= b.x + 10 && x <= b.x + b.w - 10) return 'sellall';
    const w = LAYOUT.well;
    if (y >= w.y && y < w.y + w.h && x >= w.x && x <= w.x + w.w) return 'well';
    return null;
  }
  if (x >= GARDEN.x && x < GARDEN.x + GARDEN.w && y >= GARDEN.y && y < GARDEN.y + GARDEN.h) {
    const col = Math.floor((x - GARDEN.x) / (GARDEN.w / COLS));
    const row = Math.floor((y - GARDEN.y) / (GARDEN.h / ROWS));
    return `plot:${row * COLS + col}`;
  }
  return null;
}
