/*
 * The rules of Desert Snake, kept separate from the drawing code so they're
 * easy to change and easy to test (see __tests__/rules.test.ts).
 * Try changing these numbers and see what happens!
 */

/* ---------- the board and moving ---------- */

/** The board is GRID_SIZE squares wide and GRID_SIZE squares tall. */
export const GRID_SIZE = 20;

export type Dir = 'up' | 'down' | 'left' | 'right';

/** How far one step moves the snake in each direction: [across, down]. */
export const DIRS: Record<Dir, readonly [number, number]> = {
  up: [0, -1],
  down: [0, 1],
  left: [-1, 0],
  right: [1, 0],
};

/** How many turns you can press ahead of time. */
export const MAX_QUEUED_TURNS = 3;

/** You can't turn straight back into yourself, and turning the way you're already going does nothing. */
export function canTurn(want: Dir, current: Dir): boolean {
  const [a, b] = DIRS[want];
  const [c, d] = DIRS[current];
  const isReverse = a === -c && b === -d;
  return !isReverse && want !== current;
}

export interface Cell {
  x: number;
  y: number;
}

/**
 * Where the head goes next. With wrap-around walls it comes out the other
 * side; without them, going off the board means you hit the wall (null).
 */
export function nextHead(head: Cell, dir: Dir, wrap: boolean): Cell | null {
  const [dx, dy] = DIRS[dir];
  let x = head.x + dx;
  let y = head.y + dy;
  if (wrap) {
    x = (x + GRID_SIZE) % GRID_SIZE;
    y = (y + GRID_SIZE) % GRID_SIZE;
  } else if (x < 0 || y < 0 || x >= GRID_SIZE || y >= GRID_SIZE) {
    return null;
  }
  return { x, y };
}

/* ---------- speed (milliseconds per step: smaller = faster) ---------- */

export const SPEEDS_MS = { calm: 160, normal: 110, fast: 70 } as const;
export const DEFAULT_SPEED_MS = SPEEDS_MS.normal;

/** In "Speed up" mode, each fruit makes a step this much quicker... */
export const SPEED_UP_PER_FRUIT_MS = 2.5;
/** ...but never quicker than this. */
export const FASTEST_STEP_MS = 45;

export function stepTime(baseMs: number, fruitsEaten: number, speedUp: boolean): number {
  if (!speedUp) return baseMs;
  return Math.max(FASTEST_STEP_MS, baseMs - fruitsEaten * SPEED_UP_PER_FRUIT_MS);
}

/* ---------- fruit ---------- */

export type TierId = 'common' | 'uncommon' | 'rare' | 'epic' | 'legendary';
export const TIER_IDS: readonly TierId[] = ['common', 'uncommon', 'rare', 'epic', 'legendary'];

export interface Tier {
  name: string;
  /** Points for eating one. */
  points: number;
  /** How often it shows up compared to the others (bigger = more often). */
  weight: number;
  /** In "Lucky harvest" mode the weight is multiplied by this. */
  luckyBoost: number;
  /** If set, the fruit vanishes after the snake takes this many steps. */
  lifeSteps?: number;
}

export const TIERS: Record<TierId, Tier> = {
  common: { name: 'Common', points: 1, weight: 52, luckyBoost: 0.5 },
  uncommon: { name: 'Uncommon', points: 2, weight: 26, luckyBoost: 0.9 },
  rare: { name: 'Rare', points: 3, weight: 13, luckyBoost: 2 },
  epic: { name: 'Epic', points: 5, weight: 6.5, luckyBoost: 3, lifeSteps: 90 },
  legendary: { name: 'Legendary', points: 10, weight: 2.5, luckyBoost: 4, lifeSteps: 60 },
};

export function tierWeight(tier: TierId, lucky: boolean): number {
  const t = TIERS[tier];
  return lucky ? t.weight * t.luckyBoost : t.weight;
}

function totalWeight(lucky: boolean): number {
  return TIER_IDS.reduce((sum, id) => sum + tierWeight(id, lucky), 0);
}

/** The chance (0 to 1) that a new fruit is from this tier. */
export function tierChance(tier: TierId, lucky: boolean): number {
  return tierWeight(tier, lucky) / totalWeight(lucky);
}

/** Picks a tier at random. `roll` is a number from 0 up to (not including) 1. */
export function pickTier(lucky: boolean, roll: number = Math.random()): TierId {
  let r = roll * totalWeight(lucky);
  for (const id of TIER_IDS) {
    r -= tierWeight(id, lucky);
    if (r < 0) return id;
  }
  return 'common';
}

/** How many fruits sit on the board at once. */
export function fruitsOnBoard(frenzy: boolean): number {
  return frenzy ? 3 : 1;
}

/* ---------- cacti and mines ---------- */

/** A cactus sprouts every this-many fruits... */
export const CACTUS_EVERY = 5;
/** ...and sinks after this many more. */
export const CACTUS_LIFE = 10;
/** A cactus flowers (and its counter turns green) when this few fruits are left. */
export const CACTUS_ALMOST_GONE = 3;
/** Cacti never sprout closer than this to the head, or this many squares straight ahead of it. */
export const CACTUS_SAFE_DISTANCE = 4;
export const CACTUS_SAFE_AHEAD = 5;

/** Mines drop every this-many fruits. */
export const MINES_EVERY = 5;
/** Mines are harmless for this long after they land, so you can't get trapped. */
export const MINE_ARM_MS = 1000;
export const MINE_SAFE_DISTANCE = 4;
export const MINE_SAFE_AHEAD = 6;

/** Each wave of mines is bigger than the last, up to 10. */
export function minesForWave(wave: number): number {
  return Math.min(2 + wave, 10);
}

/** True when it's time for a cactus or mines (every `every` fruits). */
export function isEvery(fruitsEaten: number, every: number): boolean {
  return fruitsEaten > 0 && fruitsEaten % every === 0;
}

/* ---------- time attack and sandstorm ---------- */

export const TIME_ATTACK_MS = 90_000;

/** Sandstorm timings, in milliseconds. "Extra" means a random amount up to that. */
export const STORM = {
  firstMs: 7000,
  firstExtraMs: 5000,
  warningMs: 1800,
  blindMs: 4000,
  pushMs: 1600,
  gapMs: 9000,
  gapExtraMs: 7000,
} as const;

/* ---------- best scores ---------- */

/** Each mix of modes keeps its own best score. */
export function bestScoreKey(modesOn: readonly string[]): string {
  const k = modesOn.join('+');
  // Plain cactus mode uses the old name so earlier best scores aren't lost.
  return k === 'cacti' ? 'dsnake-best' : 'dsnake-best-' + (k || 'none');
}
