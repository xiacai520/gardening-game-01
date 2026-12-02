// Bloom & Grow — layout, tuning and crop catalogue.
// One clear job: every number the game balances on lives here.
export const VIEW = { width: 1280, height: 800 };
export const TOP_H = 64;
export const SIDE_W = 208;
export const GARDEN = { x: 224, y: 80, w: 1040, h: 704 };
export const COLS = 8;
export const ROWS = 6;
export const DAY_SECONDS = 75;
export const SEASON_DAYS = 7;
export const YEAR_DAYS = 28;
export const START_COINS = 60;
export const WATER_MAX = 20;
export const SPRINKLER_COST = 60;
export const FERTILIZER_COST = 25;
export const FERTILIZER_BONUS = 1.0; // one full watered-day of growth, applied at once

export const SEASONS = [
  { name: 'Spring', color: '#7ec850', sky: '#bfe8a8', soil: '#8a5a33', bonus: null },
  { name: 'Summer', color: '#f2c14e', sky: '#ffe9a8', soil: '#7d4f2a', bonus: 'sunflower' },
  { name: 'Autumn', color: '#e07b39', sky: '#f6c89a', soil: '#6e4526', bonus: 'pumpkin' },
  { name: 'Winter', color: '#7fb3d5', sky: '#d7e8f5', soil: '#5d3d24', bonus: 'carrot' },
];

// Crops: cost to plant, watered days to ripen, sell price, favourite season.
// Sell price is what a harvest earns; growth speed is x1.5 in the favourite season.
export const CROPS = [
  { id: 'carrot',     name: 'Carrot',     emoji: '🥕', cost: 4,  growDays: 2, sell: 9,  season: 'Winter', leaf: '#3f9e4d', fruit: '#e8821e' },
  { id: 'sunflower',  name: 'Sunflower',  emoji: '🌻', cost: 6,  growDays: 2, sell: 12, season: 'Summer', leaf: '#3f9e4d', fruit: '#f7c948' },
  { id: 'tomato',     name: 'Tomato',     emoji: '🍅', cost: 8,  growDays: 3, sell: 18, season: 'Spring', leaf: '#2f7d3a', fruit: '#e0392e' },
  { id: 'strawberry', name: 'Strawberry', emoji: '🍓', cost: 12, growDays: 4, sell: 30, season: 'Spring', leaf: '#2f7d3a', fruit: '#e83a5c' },
  { id: 'pumpkin',    name: 'Pumpkin',    emoji: '🎃', cost: 15, growDays: 5, sell: 40, season: 'Autumn', leaf: '#3f7d2e', fruit: '#ef7d1a' },
];

export const CROP_BY_ID = Object.fromEntries(CROPS.map((c) => [c.id, c]));

export const TOOLS = [
  { id: 'can',        name: 'Watering Can', key: 'Q' },
  { id: 'spray',      name: 'Bug Spray',    key: 'E' },
  { id: 'shovel',     name: 'Shovel',       key: 'X' },
  { id: 'fertilizer', name: 'Fertilizer',   key: 'F' },
];

export function seasonOf(day) {
  return SEASONS[Math.min(3, Math.floor((day - 1) / SEASON_DAYS))];
}export function dayInSeason(day) {
  return ((day - 1) % SEASON_DAYS) + 1;
}
export function growthRate(crop, day) {
  return seasonOf(day).name === crop.season ? 1.5 : 1;
}
export function sellPrice(crop, day) {
  return seasonOf(day).name === crop.season ? Math.round(crop.sell * 1.25) : crop.sell;
}

/** Pixel rectangle of a garden plot, by index (row-major, COLS per row). */
export function plotRect(index) {
  const col = index % COLS;
  const row = Math.floor(index / COLS);
  const cw = GARDEN.w / COLS;
  const ch = GARDEN.h / ROWS;
  return { x: GARDEN.x + col * cw + 6, y: GARDEN.y + row * ch + 6, w: cw - 12, h: ch - 12 };
}
export function plotCenterX(index) {
  const r = plotRect(index);
  return r.x + r.w / 2;
}
export function plotCenterY(index) {
  const r = plotRect(index);
  return r.y + r.h / 2;
}
