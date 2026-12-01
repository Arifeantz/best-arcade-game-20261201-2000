// Lantern Diver — tuning and wave table.
// One clear job: every number the rest of the game balances on lives here,
// so difficulty can be retuned without touching the simulation or drawing.

export const WORLD = {
  width: 960,
  height: 640,
  hudHeight: 64,
  floorY: 608,
};

export const DIVER = {
  radius: 20,
  accel: 2600,
  maxSpeed: 340,
  drag: 0.86,
  startX: 480,
  startY: 480,
  invulnerableSeconds: 2.0,
  flareRadius: 150,
  flareCost: 1, // flare spends one full lantern charge
};

export const PEARL = {
  radius: 11,
  basePoints: 100,
  goldenPoints: 500,
  goldenChance: 0.08,
  comboWindowSeconds: 2.5,
  maxCombo: 5,
  spawnEverySeconds: 0.7,
  fallSpeed: 78,
  swayAmplitude: 26,
};

export const JELLY = {
  radius: 24,
  basePoints: 50, // points when cleared by a flare
  spawnEverySeconds: 2.6,
  fallSpeed: 42,
  nearMissRadius: 58,
  nearMissPoints: 25,
};

export const WAVES = {
  pearlsToClear: 10, // pearls collected to finish a wave
  waveClearBonus: 250, // multiplied by the wave number
  speedGrowth: 0.12, // +12% fall speed per wave
  jellyGrowth: 0.85, // jelly spawn interval shrinks 15% per wave
  maxWave: 12,
};

export const LIVES = { start: 3, max: 5 };

// Palette: deep reef teal, warm lantern amber, danger coral.
export const COLORS = {
  deepTop: '#062a33',
  deepBottom: '#03161d',
  sand: '#0a2e2b',
  pearl: '#f4f0ff',
  pearlGlow: '#bfe9ff',
  gold: '#ffd166',
  goldGlow: '#ff9f1c',
  jelly: '#ff7ad9',
  jellyCore: '#ffb3ec',
  diverSuit: '#ffcf5c',
  diverGlass: '#bfe9ff',
  lantern: '#ffe9a8',
  hudText: '#eafcff',
  hudDim: '#8fc3c9',
  danger: '#ff5d5d',
  waveBanner: '#7ef0c1',
};
