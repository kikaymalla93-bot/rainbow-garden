// Rainbow Garden (Kebun Pelangi) — every tuning number, crop, season and colour
// in one place. The playfield is a fixed 1280x720 logical area; the renderer
// scales it to the window, so no rule below depends on the screen size.

export const FIELD = { width: 1280, height: 720 };
export const STEP = 1 / 60;

/** A season lasts 7 days; a full year is 28 days, then the season ends. */
export const DAYS_PER_SEASON = 7;
export const TOTAL_DAYS = 28;
export const START_COINS = 30;

/** Grid of garden beds. */
export const GRID = { cols: 6, rows: 4, x: 64, y: 128, cellW: 186, cellH: 104, gap: 8 };

/** Crops: id, name, seed cost, days to mature, sell price, favourite season, colours. */
export const CROPS = [
  { id: 'carrot', name: 'Carrot', cost: 2, days: 2, sell: 6, season: 'Spring', leaf: '#3e9b4f', fruit: '#e8762a', emoji: '🥕' },
  { id: 'tomato', name: 'Tomato', cost: 4, days: 3, sell: 12, season: 'Summer', leaf: '#2f7d3a', fruit: '#e23b2e', emoji: '🍅' },
  { id: 'strawberry', name: 'Strawberry', cost: 5, days: 3, sell: 15, season: 'Spring', leaf: '#2f7d3a', fruit: '#f0506e', emoji: '🍓' },
  { id: 'sunflower', name: 'Sunflower', cost: 6, days: 4, sell: 18, season: 'Summer', leaf: '#3e9b4f', fruit: '#f7c948', emoji: '🌻' },
  { id: 'pumpkin', name: 'Pumpkin', cost: 8, days: 5, sell: 26, season: 'Autumn', leaf: '#2f7d3a', fruit: '#ef8f1a', emoji: '🎃' },
];

export const SEASONS = [
  { name: 'Spring', sky: '#aee3f5', sky2: '#e8f9d8', ground: '#7ec850', soil: '#6b4a2f', leaf: '#58b368' },
  { name: 'Summer', sky: '#8fd4f7', sky2: '#fff3b0', ground: '#5fb84a', soil: '#7a5230', leaf: '#3f9e4d' },
  { name: 'Autumn', sky: '#f7c98b', sky2: '#fbe8c8', ground: '#c98f3d', soil: '#6e4526', leaf: '#d97b2b' },
  { name: 'Winter', sky: '#c9d8e8', sky2: '#eef3f8', ground: '#b9c9c9', soil: '#5d4632', leaf: '#7ba05b' },
];

export const WEATHERS = [
  { id: 'sunny', name: 'Sunny', icon: '☀️', weight: 40 },
  { id: 'cloudy', name: 'Cloudy', icon: '☁️', weight: 25 },
  { id: 'rain', name: 'Rain', icon: '🌧️', weight: 25 },
  { id: 'storm', name: 'Storm', icon: '⛈️', weight: 10 },
];

/** Tools the player can hold. */
export const TOOLS = [
  { id: 'seed', name: 'Seeds', key: '1', hint: 'Click a plot to plant' },
  { id: 'water', name: 'Water', key: '2', hint: 'Click a plot to water' },
  { id: 'harvest', name: 'Harvest', key: '3', hint: 'Click a ripe crop' },
  { id: 'clear', name: 'Clear', key: '4', hint: 'Click weeds / withered' },
];

export const PALETTE = {
  backdrop: '#1d2b1f',
  panel: '#fff8e7',
  panelDark: '#2e4a2f',
  text: '#2b2b1e',
  textLight: '#fff8e7',
  muted: '#6b7a5e',
  coin: '#f2c94c',
  button: '#58b368',
  buttonDark: '#2f7d3a',
  danger: '#e5534b',
  soil: '#6b4a2f',
  soilWet: '#4a3220',
  water: '#4fc3f7',
};

export const FONT = 'system-ui, -apple-system, "Segoe UI", sans-serif';

/** Where the best score is kept between visits (this browser only). */
export const BEST_KEY = 'rainbow-garden.best';

/** Bottom toolbar geometry, shared by renderer and input hit-testing. */
export const TOOLBAR = { y: 588, height: 112 };
export const END_DAY = { x: 1120, y: 600, w: 136, h: 88 };
