import { describe, it, expect } from 'vitest';
import {
  CONTROL_SIZES,
  clampKnob,
  joystickDirection,
  SMALLEST_TAP_SIZE,
  layoutControls,
  type Device,
} from '../touchLayout';

describe('joystickDirection', () => {
  it('moves when you push far enough', () => {
    expect(joystickDirection(40, 50)).toBe(1);
    expect(joystickDirection(-40, 50)).toBe(-1);
  });

  it('ignores tiny wiggles', () => {
    expect(joystickDirection(5, 50)).toBe(0);
  });
});

describe('clampKnob', () => {
  it('lets the knob move inside the base', () => {
    expect(clampKnob(10, 0, 50)).toEqual({ x: 10, y: 0 });
  });

  it('keeps the knob from leaving the base', () => {
    expect(clampKnob(100, 0, 50)).toEqual({ x: 50, y: 0 });
  });
});

// Some real screen sizes (sideways and upright).
const SCREENS: [Device, number, number][] = [
  ['phone', 667, 375], // small phone, sideways
  ['phone', 375, 667], // small phone, upright
  ['phone', 932, 430], // big phone, sideways
  ['tablet', 1024, 768], // iPad, sideways
  ['tablet', 768, 1024], // iPad, upright
];

describe.each(SCREENS)('controls on a %s that is %i x %i', (device, width, height) => {
  const spots = layoutControls(device, width, height);
  const { joystickRadius, jumpRadius, rollRadius } = CONTROL_SIZES[device];
  const distance = (a: { x: number; y: number }, b: { x: number; y: number }) => Math.hypot(a.x - b.x, a.y - b.y);

  it('fit on the screen', () => {
    for (const [spot, radius] of [
      [spots.joystick, joystickRadius],
      [spots.jump, jumpRadius],
      [spots.roll, rollRadius],
    ] as const) {
      expect(spot.x - radius).toBeGreaterThanOrEqual(0);
      expect(spot.x + radius).toBeLessThanOrEqual(width);
      expect(spot.y - radius).toBeGreaterThanOrEqual(0);
      expect(spot.y + radius).toBeLessThanOrEqual(height);
    }
  });

  it('put the roll button right below the jump button', () => {
    expect(spots.roll.y).toBeGreaterThan(spots.jump.y);
    expect(spots.roll.x).toBe(spots.jump.x);
  });

  it('do not let the jump and roll buttons touch', () => {
    expect(distance(spots.jump, spots.roll)).toBeGreaterThan(jumpRadius + rollRadius);
  });

  it('keep the joystick far away from the buttons', () => {
    expect(distance(spots.joystick, spots.jump) - joystickRadius - jumpRadius).toBeGreaterThan(80);
    expect(distance(spots.joystick, spots.roll) - joystickRadius - rollRadius).toBeGreaterThan(80);
  });

  it('do not cover too much of the screen', () => {
    // The jump + roll stack should take up less than a third of the screen's height.
    const stackTop = spots.jump.y - jumpRadius;
    expect(height - stackTop).toBeLessThan(height / 3 + 20);
  });
});

describe('control sizes', () => {
  it.each(['phone', 'tablet'] as const)('on a %s, every button is big enough for a thumb', (device) => {
    const sizes = CONTROL_SIZES[device];
    expect(sizes.jumpRadius * 2).toBeGreaterThanOrEqual(SMALLEST_TAP_SIZE);
    expect(sizes.rollRadius * 2).toBeGreaterThanOrEqual(SMALLEST_TAP_SIZE);
    expect(sizes.joystickRadius * 2).toBeGreaterThanOrEqual(SMALLEST_TAP_SIZE);
  });

  it('makes jump bigger than roll, since you press it the most', () => {
    expect(CONTROL_SIZES.phone.jumpRadius).toBeGreaterThan(CONTROL_SIZES.phone.rollRadius);
    expect(CONTROL_SIZES.tablet.jumpRadius).toBeGreaterThan(CONTROL_SIZES.tablet.rollRadius);
  });

  it('makes phone controls smaller than iPad ones, so they cover less of the game', () => {
    expect(CONTROL_SIZES.phone.joystickRadius).toBeLessThan(CONTROL_SIZES.tablet.joystickRadius);
    expect(CONTROL_SIZES.phone.jumpRadius).toBeLessThan(CONTROL_SIZES.tablet.jumpRadius);
  });
});
