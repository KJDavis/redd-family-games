/*
 * The rules of the game, kept separate from the drawing code so they're
 * easy to change and easy to test (see __tests__/rules.test.ts).
 * Try changing these numbers and see what happens!
 */

/** How many stars you can miss before the game ends. */
export const MAX_MISSES = 3;

/** Points for each star you catch. */
export const POINTS_PER_STAR = 1;

/** Milliseconds between new stars. */
export const STAR_INTERVAL_MS = 800;

/** Stars fall faster as your score goes up (pixels per second). */
export function fallSpeed(score: number): number {
  const startSpeed = 150;
  const extraPerPoint = 10;
  const maxSpeed = 600;
  return Math.min(startSpeed + score * extraPerPoint, maxSpeed);
}

export function isGameOver(misses: number): boolean {
  return misses >= MAX_MISSES;
}
