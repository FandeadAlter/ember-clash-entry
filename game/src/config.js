// Ember Clash — shared constants: arena, fighters, moves, rounds.
// One place for every number the combat, AI and renderer agree on.
export const VIEW = { width: 1280, height: 720 };
export const ARENA = { left: 90, right: 1190, floorY: 612 };
export const STEP = 1 / 60;
export const ROUND_TIME = 60;
export const ROUNDS_TO_WIN = 2;
export const GRAVITY = 2400;
export const WALK_SPEED = 265;
export const JUMP_SPEED = 820;

// Move table: reach in pixels from the fighter's front edge, times in seconds.
// Jab is quick and short, kick is slower with longer reach, special throws a
// projectile and costs meter. Every move is a real trade-off, not a reskin.
export const MOVES = {
  jab: {
    name: 'Ember Jab',
    damage: 7,
    range: 82,
    startup: 0.09,
    active: 0.08,
    recovery: 0.15,
    hitstun: 0.26,
    blockstun: 0.16,
    knockback: 90,
    meterGain: 9,
    hitstop: 0.06,
    shake: 2,
  },
  kick: {
    name: 'Cinder Kick',
    damage: 13,
    range: 122,
    startup: 0.17,
    active: 0.1,
    recovery: 0.27,
    hitstun: 0.38,
    blockstun: 0.22,
    knockback: 260,
    meterGain: 13,
    hitstop: 0.09,
    shake: 5,
  },
  special: {
    name: 'Burst',
    damage: 16,
    range: 0,
    startup: 0.22,
    active: 0.05,
    recovery: 0.33,
    hitstun: 0.42,
    blockstun: 0.24,
    knockback: 300,
    meterCost: 50,
    meterGain: 0,
    hitstop: 0.12,
    shake: 7,
    projectileSpeed: 640,
    projectileLife: 1.4,
  },
};

// The two fighters: distinct silhouettes, colours and reach, same rules.
export const FIGHTERS = {
  pyra: {
    id: 'pyra',
    name: 'PYRA',
    title: 'the Ember Fist',
    body: '#ff7a1a',
    dark: '#c2410c',
    trim: '#ffd166',
    glow: '#ff9d00',
    height: 152,
    width: 56,
    reachBonus: 0,
  },
  rime: {
    id: 'rime',
    name: 'RIME',
    title: 'the Frost Shard',
    body: '#38bdf8',
    dark: '#0369a1',
    trim: '#a5f3fc',
    glow: '#7dd3fc',
    height: 138,
    width: 62,
    reachBonus: 6,
  },
};

export const COLOURS = {
  skyTop: '#1b1035',
  skyMid: '#3b1d4d',
  skyLow: '#7c2d3e',
  horizon: '#e2603a',
  floor: '#2a2118',
  floorLine: '#4a3423',
  hudBack: '#17101f',
  hudEdge: '#f5d76e',
  hpFull: '#ffd23f',
  hpLow: '#ff4d2e',
  meter: '#7ef0ff',
  text: '#fff7e6',
  muted: '#cbb8a0',
};
