// Emberwild tuning: every number and colour in one place. The view is a fixed
// 1280x720 logical window over a larger world; the renderer scales it to fit.

export const VIEW = { width: 1280, height: 720 };
export const WORLD = { width: 2400, height: 1800 };
export const STEP = 1 / 60;

/** One full day-night cycle in seconds; the first DAY_SECONDS are daylight. */
export const DAY_LENGTH = 96;
export const DAY_SECONDS = 58;
/** Survive this many nights (reach this dawn) to win. */
export const WIN_DAYS = 5;

export const PLAYER = {
  radius: 16,
  speed: 215,
  reach: 62,
  gatherSeconds: 0.55,
  gatherSecondsAxe: 0.32,
  attackRange: 58,
  attackRangeSpear: 86,
  attackDamage: 1,
  attackDamageSpear: 2,
  attackCooldown: 0.38,
  hungerDrain: 100 / 150,
  starveDamage: 2.2,
  regenPerSecond: 0.55,
};

export const FOOD = {
  berryHunger: 16,
  mealHunger: 48,
  mealHealth: 10,
  cookBerries: 2,
};

export const WOLF = {
  radius: 15,
  speed: 148,
  health: 3,
  biteDamage: 9,
  biteCooldown: 0.9,
  senseRange: 560,
  fireFearRadius: 190,
  perNight: 2,
  perNightGrowth: 1,
  maxAlive: 7,
};

export const NODES = { trees: 46, rocks: 26, bushes: 20, respawnSeconds: 55 };
export const CAMPFIRE = { lightRadius: 210, warmRadius: 120 };

export const RECIPES = [
  { id: 'campfire', name: 'Campfire', key: '1', cost: { wood: 5, stone: 3 }, hint: 'Light keeps wolves back. Cook berries here (F).' },
  { id: 'wall', name: 'Wood wall', key: '2', cost: { wood: 3 }, hint: 'Blocks wolves. Placed in front of you.' },
  { id: 'spear', name: 'Spear', key: '3', cost: { wood: 3, stone: 2 }, hint: 'Longer reach, double damage.' },
  { id: 'axe', name: 'Stone axe', key: '4', cost: { wood: 2, stone: 3 }, hint: 'Gather almost twice as fast.' },
];

export const PALETTE = {
  backdrop: '#0d1410',
  grassDay: '#4a7c3a',
  grassDark: '#3c6a2f',
  grassLight: '#598a44',
  dirt: '#7a5c3e',
  trunk: '#5d4226',
  canopy: '#2e5d2a',
  canopyLight: '#3d7a36',
  rock: '#8d9299',
  rockDark: '#6b7076',
  bush: '#356b2f',
  berry: '#c73e5d',
  playerBody: '#e8b34b',
  playerHood: '#b5533c',
  wolfBody: '#3a3f4a',
  wolfDark: '#262a33',
  wolfEye: '#ff5147',
  fireCore: '#ffd75e',
  fireMid: '#ff8c3a',
  fireOuter: '#e5532e',
  wallWood: '#8a6238',
  wallDark: '#6b4a29',
  panel: 'rgba(16, 24, 18, 0.88)',
  panelEdge: '#c9a45c',
  text: '#f4ecd8',
  muted: '#b9c4a8',
  health: '#e5534b',
  hunger: '#f2a93b',
  danger: '#ff5147',
};

export const FONT = 'system-ui, -apple-system, "Segoe UI", sans-serif';
export const BEST_KEY = 'emberwild.best-days';
