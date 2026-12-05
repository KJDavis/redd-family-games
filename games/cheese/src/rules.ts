/*
 * The rules of the game, kept separate from the drawing code so they're
 * easy to change and easy to test (see __tests__/rules.test.ts).
 * Try changing these numbers and see what happens!
 * (The courses themselves are in levels.ts.)
 */

import type { Box, Level, Point } from './levels';

/** How fast the cheese runs left and right (pixels per second). */
export const RUN_SPEED = 260;

/** How hard the cheese jumps. Bigger = higher jumps. */
export const JUMP_SPEED = 600;

/** How strongly things get pulled down. Bigger = heavier cheese. */
export const GRAVITY = 1200;

/** Every course is this many pixels tall. */
export const WORLD_HEIGHT = 600;

/** Fall below this and you go back to the start. */
export const FALL_LIMIT_Y = WORLD_HEIGHT + 50;

/** Where the cheese starts (and goes back to after a splat). */
export const START = { x: 80, y: 500 };

/** How high the cheese can jump (in pixels). */
export function jumpHeight(): number {
  return (JUMP_SPEED * JUMP_SPEED) / (2 * GRAVITY);
}

/** How far the cheese can go sideways during one jump (in pixels). */
export function jumpDistance(): number {
  const timeInAir = (2 * JUMP_SPEED) / GRAVITY;
  return RUN_SPEED * timeInAir;
}

/** Did the cheese fall off the course? */
export function hasFallen(y: number): boolean {
  return y > FALL_LIMIT_Y;
}

/**
 * How long you've been playing this level.
 * startedAt is null until you first move, so the timer stays at 0 until then.
 */
export function elapsedMs(now: number, startedAt: number | null): number {
  return startedAt === null ? 0 : now - startedAt;
}

/** Turns milliseconds into something nice like "12.3s". */
export function formatTime(ms: number): string {
  return `${(ms / 1000).toFixed(1)}s`;
}

/* ---------- Blue cheese enemies ---------- */

/** How fast blue cheese flies at you (you run at RUN_SPEED, so you can escape!). */
export const ENEMY_SPEED = 150;

/** How far blue cheese can see (pixels). */
export const SIGHT_RANGE = 420;

/** How long after spotting you until it explodes (milliseconds). 5000 = 5 seconds. */
export const FUSE_MS = 5000;

/** How close you have to be to get splatted by an explosion (pixels). */
export const BLAST_RADIUS = 100;

export function distance(a: Point, b: Point): number {
  return Math.hypot(b.x - a.x, b.y - a.y);
}

/** Does the straight line from a to b pass through the box? */
export function lineHitsBox(a: Point, b: Point, box: Box): boolean {
  // This trims the line to the box's left/right/top/bottom edges.
  // If nothing is left of the line, it missed the box.
  const dx = b.x - a.x;
  const dy = b.y - a.y;
  const edges: [number, number][] = [
    [-dx, a.x - box.x],
    [dx, box.x + box.w - a.x],
    [-dy, a.y - box.y],
    [dy, box.y + box.h - a.y],
  ];
  let start = 0;
  let end = 1;
  for (const [p, q] of edges) {
    if (p === 0) {
      if (q < 0) return false; // the line runs alongside the box, outside it
    } else {
      const t = q / p;
      if (p < 0) start = Math.max(start, t);
      else end = Math.min(end, t);
      if (start > end) return false;
    }
  }
  return true;
}

/** Can the enemy see you? You must be close enough, with no walls in the way. */
export function canSee(enemy: Point, player: Point, walls: Box[]): boolean {
  if (distance(enemy, player) > SIGHT_RANGE) return false;
  return !walls.some((wall) => lineHitsBox(enemy, player, wall));
}

/** The number shown above a blue cheese: 5, 4, 3, 2, 1. */
export function fuseSecondsLeft(msSinceSpotted: number, fuseMs = FUSE_MS): number {
  return Math.max(0, Math.ceil((fuseMs - msSinceSpotted) / 1000));
}

/** Is it time to go BOOM? */
export function shouldExplode(msSinceSpotted: number, fuseMs = FUSE_MS): boolean {
  return msSinceSpotted >= fuseMs;
}

/** Were you close enough to the explosion to get splatted? */
export function isInBlast(explosion: Point, player: Point): boolean {
  return distance(explosion, player) <= BLAST_RADIUS;
}

/* ---------- Cheese puddles ---------- */

/** Everything solid in a level: ground, platforms, and ceilings. */
export function solidBoxes(level: Level): Box[] {
  return [...level.ground, ...level.platforms, ...level.ceilings];
}

/**
 * Where the cheese puddle goes when you splat at (x, y).
 * It drips straight down onto the first solid thing below,
 * or lands at the bottom of the pit if there's nothing.
 */
export function puddleSpot(x: number, y: number, level: Level): Point {
  let floorY = WORLD_HEIGHT;
  for (const box of solidBoxes(level)) {
    const isUnder = x >= box.x && x <= box.x + box.w;
    const isBelow = box.y >= y - 30; // a little wiggle room, since y is the cheese's middle
    if (isUnder && isBelow) floorY = Math.min(floorY, box.y);
  }
  return { x, y: floorY };
}

/* ---------- Cheese wheel roll ---------- */

/** How long a roll lasts (milliseconds). */
export const ROLL_MS = 3000;

/** How long you wait after a roll before you can roll again (milliseconds). */
export const ROLL_COOLDOWN_MS = 10000;

/** How much faster you go while rolling. 1.75 = almost twice as fast. */
export const ROLL_SPEED_BOOST = 1.75;

/** Are you rolling right now? (rollStartedAt is null if you haven't rolled yet) */
export function isRolling(now: number, rollStartedAt: number | null): boolean {
  return rollStartedAt !== null && now - rollStartedAt < ROLL_MS;
}

/** How many seconds until you can roll again. 0 = ready to roll! */
export function rollCooldownLeft(now: number, rollStartedAt: number | null): number {
  if (rollStartedAt === null) return 0;
  const readyAt = rollStartedAt + ROLL_MS + ROLL_COOLDOWN_MS;
  return Math.max(0, Math.ceil((readyAt - now) / 1000));
}

/* ---------- The mouse boss ---------- */

/** How many hits it takes to beat the mouse. */
export const BOSS_HEALTH = 10;

/** How fast the mouse runs back and forth (pixels per second). */
export const BOSS_SPEED = 140;

/** After getting hurt, the mouse can't be hurt again for this long (milliseconds). */
export const BOSS_HURT_COOLDOWN_MS = 1000;

/** How hard the mouse bounces you away when you jump on it or roll into it. */
export const BOSS_BOUNCE_SPEED = 400;

/** Explosions are extra good at hitting the mouse because it's big. */
export const BOSS_BLAST_RADIUS = BLAST_RADIUS + 40;

/** The mouse runs around for this long (milliseconds) before stopping to rest. */
export const BOSS_RUN_MS = 8000;

/** How long the mouse rests. Stomp it now! */
export const BOSS_REST_MS = 3000;

/** A stomp on a resting mouse counts as this many hits. */
export const STOMP_DAMAGE = 2;

/** How much a stomp hurts the mouse: only works while it's resting! */
export function stompDamage(mouseIsResting: boolean): number {
  return mouseIsResting ? STOMP_DAMAGE : 0;
}

/* ---------- Big blue cheese from the ceiling ---------- */

/** How often a big blue cheese drops during the boss fight (milliseconds). */
export const BIG_CHEESE_EVERY_MS = 6000;

/** How long the warning shows before it drops. That's your time to get out of the way! */
export const BIG_CHEESE_WARNING_MS = 3000;

/** The big blue cheese has a MUCH bigger explosion. */
export const BIG_CHEESE_BLAST_RADIUS = 130;

/** Does the big blue cheese explosion reach this spot? (extraReach is for big things, like the mouse) */
export function bigCheeseHits(explosion: Point, target: Point, extraReach = 0): boolean {
  return distance(explosion, target) <= BIG_CHEESE_BLAST_RADIUS + extraReach;
}

/**
 * Did you land ON TOP of the mouse (a stomp), or bump into its side?
 * It's a stomp if you're falling and your feet are near the top of the mouse.
 */
export function isStomp(playerFeetY: number, playerFallSpeed: number, bossTopY: number): boolean {
  return playerFallSpeed > 0 && playerFeetY < bossTopY + 25;
}

/** Can an explosion at this spot hurt the mouse? */
export function blastHitsBoss(explosion: Point, boss: Point): boolean {
  return distance(explosion, boss) <= BOSS_BLAST_RADIUS;
}

/* ---------- Total score ---------- */

/** Points for each level you beat. */
export const POINTS_PER_LEVEL = 1000;

/** Finish the whole game faster than this (seconds) to get a time bonus. */
export const PAR_SECONDS = 600;

/** Bonus points for every second faster than PAR_SECONDS. */
export const POINTS_PER_SECOND_SAVED = 10;

/** Points you lose for each splat. */
export const POINTS_PER_SPLAT = 100;

export interface Score {
  levelPoints: number;
  timeBonus: number;
  splatPenalty: number;
  total: number;
}

/** Works out your final score. It never goes below 0. */
export function calculateScore(levelsBeaten: number, totalMs: number, totalSplats: number): Score {
  const levelPoints = levelsBeaten * POINTS_PER_LEVEL;
  const secondsSaved = Math.max(0, PAR_SECONDS - Math.floor(totalMs / 1000));
  const timeBonus = secondsSaved * POINTS_PER_SECOND_SAVED;
  const splatPenalty = totalSplats * POINTS_PER_SPLAT;
  const total = Math.max(0, levelPoints + timeBonus - splatPenalty);
  return { levelPoints, timeBonus, splatPenalty, total };
}
