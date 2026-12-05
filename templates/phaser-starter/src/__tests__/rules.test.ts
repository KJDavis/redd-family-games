import { describe, it, expect } from 'vitest';
import { MAX_MISSES, fallSpeed, isGameOver } from '../rules';

describe('fallSpeed', () => {
  it('starts slow', () => {
    expect(fallSpeed(0)).toBe(150);
  });

  it('gets faster as the score goes up', () => {
    expect(fallSpeed(10)).toBeGreaterThan(fallSpeed(0));
  });

  it('never goes faster than the max', () => {
    expect(fallSpeed(1000)).toBe(600);
  });
});

describe('isGameOver', () => {
  it('keeps playing until you miss too many', () => {
    expect(isGameOver(MAX_MISSES - 1)).toBe(false);
    expect(isGameOver(MAX_MISSES)).toBe(true);
  });
});
