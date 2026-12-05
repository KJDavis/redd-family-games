import { describe, it, expect } from 'vitest';
import {
  CONTROL_SIZES,
  clampKnob,
  joystickDirection,
  joystickWantsJump,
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

describe('joystickWantsJump', () => {
  it('jumps when you push up', () => {
    expect(joystickWantsJump(-40, 50)).toBe(true);
  });

  it('does not jump for a little push up, or a push down', () => {
    expect(joystickWantsJump(-10, 50)).toBe(false);
    expect(joystickWantsJump(40, 50)).toBe(false);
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
  const { joystickRadius, buttonRadius } = CONTROL_SIZES[device];

  it('fit on the screen', () => {
    for (const [spot, radius] of [
      [spots.joystick, joystickRadius],
      [spots.roll, buttonRadius],
    ] as const) {
      expect(spot.x - radius).toBeGreaterThanOrEqual(0);
      expect(spot.x + radius).toBeLessThanOrEqual(width);
      expect(spot.y - radius).toBeGreaterThanOrEqual(0);
      expect(spot.y + radius).toBeLessThanOrEqual(height);
    }
  });

  it('keep the joystick far away from the roll button', () => {
    const gap = Math.hypot(spots.roll.x - spots.joystick.x, spots.roll.y - spots.joystick.y);
    expect(gap - joystickRadius - buttonRadius).toBeGreaterThan(80);
  });
});

describe('phone controls', () => {
  it('are smaller than the iPad ones, so they cover less of the game', () => {
    expect(CONTROL_SIZES.phone.joystickRadius).toBeLessThan(CONTROL_SIZES.tablet.joystickRadius);
    expect(CONTROL_SIZES.phone.buttonRadius).toBeLessThan(CONTROL_SIZES.tablet.buttonRadius);
  });
});
