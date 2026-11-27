// Every tuning number and colour in one place. The playfield is a fixed 1280x720 logical area;
// the renderer scales it to the window, so no rule below depends on the screen size.
// Distances are metres; 1 metre = 40 px of world travel.

export const FIELD = { width: 1280, height: 720, groundY: 664 };

/** The simulation's fixed step, in seconds: 60 updates a second whatever the display's rate. */
export const STEP = 1 / 60;

/** Pixels of world travel in one metre of distance. */
export const PX_PER_M = 40;

/** The woods gate (freedom) sits at this distance in metres. */
export const TOTAL_DISTANCE = 900;

export const PLAYER = {
  width: 56,
  height: 64,
  baseSpeed: 240,
  slowSpeed: 150,
  fastSpeed: 330,
  dashSpeed: 560,
  jumpVelocity: -860,
  gravity: 1600,
  invulnerable: 1.5,
  dashTime: 0.6,
  dashCooldown: 5,
  dashCharges: 2,
};

export const LIVES = 3;

export const KNIFE = {
  width: 26,
  height: 64,
  fallSpeed: 520,
  /** Seconds the ground shadow shows before the blade drops. */
  telegraph: 0.6,
  flyWidth: 72,
  flyHeight: 26,
  flySpeed: 200,
};

export const CORN = { size: 26, points: 10 };

export const SEED = { size: 30, points: 50 };

export const FENCE = { width: 30, height: 72 };

export const PUMPKIN = { width: 56, height: 44 };

export const HAYSTACK = { width: 130, height: 92 };

export const OVEN = { width: 320, height: 100, smokeTime: 1.6, burstTime: 0.8, steamHeight: 80 };

export const FARMER = {
  startGap: 260,
  speedBase: 250,
  speedPerStage: 12,
  searchTime: 2.5,
  searchGap: 80,
  searchResetGap: 240,
  cornerWarn: 1.5,
  cornerPenalty: 90,
  minGapAfterCorner: 40,
};

/** How many things can exist at once; the pool is allocated once, at boot. */
export const POOL_SIZE = 64;

export const PALETTE = {
  backdrop: '#2a1a12',
  skyTop: '#f7b733',
  skyMid: '#fc7b3a',
  skyLow: '#e85d3d',
  sun: '#ffe9a8',
  ground: '#7a4a26',
  groundTop: '#a9713f',
  grass: '#5d8a3c',
  barnWood: '#8a5a2e',
  barnRoof: '#b03a2e',
  kitchenWall: '#f2e3c6',
  kitchenFloor: '#c9a06a',
  ovenBody: '#a93226',
  ovenGlow: '#ff7b2f',
  ovenDark: '#5c1a12',
  player: '#8a5230',
  tail: ['#a0522d', '#d2691e', '#e8a33c'],
  head: '#f5f0e1',
  wattle: '#e5534b',
  beak: '#f2a541',
  farmerShirt: '#4a6fa5',
  farmerHat: '#e8c95a',
  farmerSkin: '#e8b98a',
  farmerBeard: '#d8d8d8',
  knife: '#dfe3e8',
  knifeEdge: '#f8fafc',
  handle: '#5a3a1e',
  corn: '#f2c94c',
  seed: '#ffd94d',
  hay: '#e8c95a',
  hayDark: '#c9a227',
  pumpkin: '#e8722a',
  fence: '#6e4a26',
  panel: '#2e1a10',
  panelEdge: '#e8a33c',
  text: '#fff6e0',
  muted: '#e8c9a0',
  danger: '#ff5340',
  gapGood: '#7ed957',
  gapBad: '#ff5340',
};

export const FONT = 'system-ui, -apple-system, "Segoe UI", sans-serif';

/** Where the best score is kept between visits (this browser only). */
export const BEST_KEY = 'giblets-great-escape.best';
