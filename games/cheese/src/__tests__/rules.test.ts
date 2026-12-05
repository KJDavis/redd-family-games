import { describe, it, expect } from 'vitest';
import { LEVELS } from '../levels';
import {
  BLAST_RADIUS,
  BOSS_BLAST_RADIUS,
  ROLL_COOLDOWN_MS,
  ROLL_MS,
  PAR_SECONDS,
  POINTS_PER_LEVEL,
  POINTS_PER_SECOND_SAVED,
  POINTS_PER_SPLAT,
  BIG_CHEESE_BLAST_RADIUS,
  STOMP_DAMAGE,
  bigCheeseHits,
  stompDamage,
  blastHitsBoss,
  calculateScore,
  elapsedMs,
  isRolling,
  isStomp,
  rollCooldownLeft,
  WORLD_HEIGHT,
  FALL_LIMIT_Y,
  FUSE_MS,
  SIGHT_RANGE,
  canSee,
  formatTime,
  fuseSecondsLeft,
  hasFallen,
  isInBlast,
  jumpDistance,
  jumpHeight,
  puddleSpot,
  shouldExplode,
} from '../rules';

describe.each(LEVELS.map((level, i) => [`level ${i + 1}: ${level.name}`, level] as const))(
  '%s can be beaten',
  (_name, level) => {
    it('starts on solid ground', () => {
      expect(level.ground[0]?.x).toBe(0);
    });

    it('every pit is short enough to jump across', () => {
      const ground = [...level.ground].sort((a, b) => a.x - b.x);
      let before = ground.shift();
      for (const after of ground) {
        if (!before) break;
        const pitStart = before.x + before.w;
        const gap = after.x - pitStart;
        // A wide pit is OK if there's a bridge of platforms over it.
        const hasBridge = level.platforms.some((p) => p.x + p.w > pitStart && p.x < after.x);
        if (!hasBridge) expect(gap).toBeLessThan(jumpDistance());
        before = after;
      }
    });

    it('every platform is low enough to jump up to from the one before', () => {
      let lastY = level.ground[0]?.y ?? 0;
      for (const p of level.platforms) {
        expect(lastY - p.y).toBeLessThan(jumpHeight());
        lastY = p.y;
      }
    });

    it('has the goal inside the level', () => {
      expect(level.goal.x).toBeLessThan(level.width);
    });

    if (level.boss) {
      it('has the boss arena inside the level, with the boss in it', () => {
        const boss = level.boss!;
        expect(boss.arenaStart).toBeLessThan(boss.x);
        expect(boss.x).toBeLessThan(boss.arenaEnd);
        expect(boss.arenaEnd).toBeLessThanOrEqual(level.width);
      });
    }
  },
);

describe('puddleSpot', () => {
  const level = LEVELS[0]!;

  it('puts the puddle on the floor under you', () => {
    expect(puddleSpot(100, 540, level)).toEqual({ x: 100, y: 560 });
  });

  it('drips down onto a platform below you', () => {
    // Level 1 has a platform at x 380-500, y 460.
    expect(puddleSpot(400, 300, level)).toEqual({ x: 400, y: 460 });
  });

  it('lands at the bottom of a pit', () => {
    // Level 1 has a pit between x 700 and 820.
    expect(puddleSpot(760, 700, level)).toEqual({ x: 760, y: WORLD_HEIGHT });
  });
});

describe('hasFallen', () => {
  it('is false on the course and true below it', () => {
    expect(hasFallen(300)).toBe(false);
    expect(hasFallen(FALL_LIMIT_Y + 1)).toBe(true);
  });
});

describe('elapsedMs', () => {
  it('stays at 0 until you move', () => {
    expect(elapsedMs(5000, null)).toBe(0);
  });

  it('counts from when you first moved', () => {
    expect(elapsedMs(5000, 2000)).toBe(3000);
  });
});

describe('formatTime', () => {
  it('shows seconds with one decimal', () => {
    expect(formatTime(12345)).toBe('12.3s');
  });
});

describe('blue cheese enemies', () => {
  const wall = { x: 100, y: 0, w: 20, h: 200 };

  it('can see you when nothing is in the way', () => {
    expect(canSee({ x: 0, y: 100 }, { x: 80, y: 100 }, [wall])).toBe(true);
  });

  it('cannot see you through a wall', () => {
    expect(canSee({ x: 0, y: 100 }, { x: 200, y: 100 }, [wall])).toBe(false);
  });

  it('cannot see you when you are too far away', () => {
    expect(canSee({ x: 0, y: 0 }, { x: SIGHT_RANGE + 1, y: 0 }, [])).toBe(false);
  });

  it('counts down 5, 4, 3, 2, 1 and then explodes', () => {
    expect(fuseSecondsLeft(0)).toBe(5);
    expect(fuseSecondsLeft(4500)).toBe(1);
    expect(shouldExplode(4999)).toBe(false);
    expect(shouldExplode(FUSE_MS)).toBe(true);
  });

  it('only splats you if you are close to the explosion', () => {
    expect(isInBlast({ x: 0, y: 0 }, { x: BLAST_RADIUS - 1, y: 0 })).toBe(true);
    expect(isInBlast({ x: 0, y: 0 }, { x: BLAST_RADIUS + 1, y: 0 })).toBe(false);
  });
});

describe('cheese wheel roll', () => {
  it('is ready before you ever roll', () => {
    expect(isRolling(5000, null)).toBe(false);
    expect(rollCooldownLeft(5000, null)).toBe(0);
  });

  it('rolls for 3 seconds', () => {
    expect(isRolling(1000 + ROLL_MS - 1, 1000)).toBe(true);
    expect(isRolling(1000 + ROLL_MS, 1000)).toBe(false);
  });

  it('waits 10 seconds after the roll before you can roll again', () => {
    expect(rollCooldownLeft(ROLL_MS, 0)).toBe(10);
    expect(rollCooldownLeft(ROLL_MS + ROLL_COOLDOWN_MS - 1, 0)).toBe(1);
    expect(rollCooldownLeft(ROLL_MS + ROLL_COOLDOWN_MS, 0)).toBe(0);
  });
});

describe('the mouse boss', () => {
  it('gets stomped when you fall onto its head', () => {
    expect(isStomp(400, 300, 390)).toBe(true);
  });

  it('is NOT stomped when you walk into its side', () => {
    expect(isStomp(560, 0, 470)).toBe(false);
  });

  it('is NOT stomped when you are jumping up past it', () => {
    expect(isStomp(400, -300, 390)).toBe(false);
  });

  it('gets hurt by explosions close to it', () => {
    expect(blastHitsBoss({ x: 0, y: 0 }, { x: BOSS_BLAST_RADIUS - 1, y: 0 })).toBe(true);
    expect(blastHitsBoss({ x: 0, y: 0 }, { x: BOSS_BLAST_RADIUS + 1, y: 0 })).toBe(false);
  });
});

describe('total score', () => {
  it('gives points for each level beaten', () => {
    expect(calculateScore(5, PAR_SECONDS * 1000, 0).total).toBe(5 * POINTS_PER_LEVEL);
  });

  it('gives a bonus for being fast', () => {
    const score = calculateScore(5, (PAR_SECONDS - 100) * 1000, 0);
    expect(score.timeBonus).toBe(100 * POINTS_PER_SECOND_SAVED);
  });

  it('gives no time bonus for being slow (but no minus either)', () => {
    expect(calculateScore(5, 99999 * 1000, 0).timeBonus).toBe(0);
  });

  it('takes away points for every splat', () => {
    const clean = calculateScore(5, 300_000, 0).total;
    const messy = calculateScore(5, 300_000, 3).total;
    expect(clean - messy).toBe(3 * POINTS_PER_SPLAT);
  });

  it('never goes below zero', () => {
    expect(calculateScore(0, 999_999_999, 1000).total).toBe(0);
  });
});

describe('stomping a resting mouse', () => {
  it('counts as 2 hits while it rests', () => {
    expect(stompDamage(true)).toBe(STOMP_DAMAGE);
    expect(STOMP_DAMAGE).toBe(2);
  });

  it('does nothing while it is running around', () => {
    expect(stompDamage(false)).toBe(0);
  });
});

describe('big blue cheese from the ceiling', () => {
  it('has a bigger blast than the small blue cheese', () => {
    expect(BIG_CHEESE_BLAST_RADIUS).toBeGreaterThan(BLAST_RADIUS);
  });

  it('hits things inside the blast, and misses things outside it', () => {
    expect(bigCheeseHits({ x: 0, y: 0 }, { x: BIG_CHEESE_BLAST_RADIUS - 1, y: 0 })).toBe(true);
    expect(bigCheeseHits({ x: 0, y: 0 }, { x: BIG_CHEESE_BLAST_RADIUS + 1, y: 0 })).toBe(false);
  });

  it('reaches a bit further for something big like the mouse', () => {
    expect(bigCheeseHits({ x: 0, y: 0 }, { x: BIG_CHEESE_BLAST_RADIUS + 30, y: 0 }, 40)).toBe(true);
  });
});
