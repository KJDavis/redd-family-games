import { describe, it, expect } from 'vitest';
import {
  GRID_SIZE,
  FASTEST_STEP_MS,
  TIER_IDS,
  bestScoreKey,
  canTurn,
  fruitsOnBoard,
  isEvery,
  minesForWave,
  nextHead,
  pickTier,
  stepTime,
  tierChance,
} from '../rules';

describe('canTurn', () => {
  it('lets you turn left or right', () => {
    expect(canTurn('up', 'right')).toBe(true);
    expect(canTurn('down', 'right')).toBe(true);
  });

  it("won't let you turn straight back into yourself", () => {
    expect(canTurn('left', 'right')).toBe(false);
    expect(canTurn('up', 'down')).toBe(false);
  });

  it('ignores turning the way you are already going', () => {
    expect(canTurn('right', 'right')).toBe(false);
  });
});

describe('nextHead', () => {
  it('moves one square', () => {
    expect(nextHead({ x: 5, y: 5 }, 'right', false)).toEqual({ x: 6, y: 5 });
    expect(nextHead({ x: 5, y: 5 }, 'up', false)).toEqual({ x: 5, y: 4 });
  });

  it('hits the wall at the edge', () => {
    expect(nextHead({ x: GRID_SIZE - 1, y: 3 }, 'right', false)).toBeNull();
    expect(nextHead({ x: 3, y: 0 }, 'up', false)).toBeNull();
  });

  it('comes out the other side with wrap-around', () => {
    expect(nextHead({ x: GRID_SIZE - 1, y: 3 }, 'right', true)).toEqual({ x: 0, y: 3 });
    expect(nextHead({ x: 3, y: 0 }, 'up', true)).toEqual({ x: 3, y: GRID_SIZE - 1 });
  });
});

describe('stepTime', () => {
  it('stays the same without Speed up', () => {
    expect(stepTime(110, 20, false)).toBe(110);
  });

  it('gets quicker with each fruit in Speed up', () => {
    expect(stepTime(110, 10, true)).toBeLessThan(stepTime(110, 0, true));
  });

  it('never goes quicker than the fastest speed', () => {
    expect(stepTime(110, 1000, true)).toBe(FASTEST_STEP_MS);
  });
});

describe('fruit tiers', () => {
  it('chances add up to 100%', () => {
    for (const lucky of [false, true]) {
      const total = TIER_IDS.reduce((sum, id) => sum + tierChance(id, lucky), 0);
      expect(total).toBeCloseTo(1);
    }
  });

  it('makes legendary fruit more likely in Lucky harvest', () => {
    expect(tierChance('legendary', true)).toBeGreaterThan(tierChance('legendary', false));
  });

  it('picks common for a low roll and legendary for the highest roll', () => {
    expect(pickTier(false, 0)).toBe('common');
    expect(pickTier(false, 0.9999)).toBe('legendary');
  });
});

describe('fruitsOnBoard', () => {
  it('has more fruit in Fruit frenzy', () => {
    expect(fruitsOnBoard(false)).toBe(1);
    expect(fruitsOnBoard(true)).toBe(3);
  });
});

describe('cacti and mines', () => {
  it('happens every few fruits', () => {
    expect(isEvery(5, 5)).toBe(true);
    expect(isEvery(10, 5)).toBe(true);
    expect(isEvery(4, 5)).toBe(false);
    expect(isEvery(0, 5)).toBe(false);
  });

  it('drops more mines each wave, up to 10', () => {
    expect(minesForWave(1)).toBe(3);
    expect(minesForWave(2)).toBeGreaterThan(minesForWave(1));
    expect(minesForWave(50)).toBe(10);
  });
});

describe('bestScoreKey', () => {
  it('keeps the old name for plain cactus mode so old best scores still count', () => {
    expect(bestScoreKey(['cacti'])).toBe('dsnake-best');
  });

  it('gives each mix of modes its own best score', () => {
    expect(bestScoreKey(['cacti', 'wrap'])).toBe('dsnake-best-cacti+wrap');
    expect(bestScoreKey([])).toBe('dsnake-best-none');
  });
});
