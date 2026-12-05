/*
 * Sizes and spots for the phone/iPad controls, kept here so they're easy
 * to change and test. (The drawing is in PhoneButtons.ts.)
 */

import type { Point } from './levels';

export type Device = 'phone' | 'tablet';

export interface ControlSizes {
  /** How big the joystick's base circle is. */
  joystickRadius: number;
  /** The knob you push around. */
  knobRadius: number;
  /** The jump button (the bigger one, since you press it the most). */
  jumpRadius: number;
  /** The roll button, just below jump. */
  rollRadius: number;
  /** Space between the jump and roll buttons. */
  gap: number;
  /** Space between the controls and the edge of the screen. */
  margin: number;
}

/**
 * Phones get small controls tucked in the corners, so they don't cover up the cheese.
 * (Radius = half the width, so a radius of 22 makes a button 44 pixels wide.)
 */
export const CONTROL_SIZES: Record<Device, ControlSizes> = {
  phone: { joystickRadius: 42, knobRadius: 18, jumpRadius: 28, rollRadius: 22, gap: 10, margin: 12 },
  tablet: { joystickRadius: 70, knobRadius: 30, jumpRadius: 46, rollRadius: 36, gap: 16, margin: 28 },
};

/** Apple's rule: anything you tap should be at least 44 pixels wide, so thumbs can hit it. */
export const SMALLEST_TAP_SIZE = 44;

/** Push the joystick at least this much (0.25 = a quarter of the way) before you start moving. */
export const JOYSTICK_DEADZONE = 0.25;

/** Which way is the joystick pushed? -1 = left, 1 = right, 0 = not enough to count. */
export function joystickDirection(pushX: number, radius: number): -1 | 0 | 1 {
  const amount = pushX / radius;
  if (amount > JOYSTICK_DEADZONE) return 1;
  if (amount < -JOYSTICK_DEADZONE) return -1;
  return 0;
}

/** The knob can't go outside the joystick's base circle. */
export function clampKnob(pushX: number, pushY: number, radius: number): Point {
  const length = Math.hypot(pushX, pushY);
  if (length <= radius) return { x: pushX, y: pushY };
  return { x: (pushX / length) * radius, y: (pushY / length) * radius };
}

export interface ControlSpots {
  joystick: Point;
  jump: Point;
  roll: Point;
}

/**
 * Where each control goes on a screen this big:
 *   joystick in the bottom-left corner,
 *   roll in the bottom-right corner, with jump stacked right above it.
 */
export function layoutControls(device: Device, width: number, height: number): ControlSpots {
  const { joystickRadius, jumpRadius, rollRadius, gap, margin } = CONTROL_SIZES[device];
  const joystick = { x: margin + joystickRadius, y: height - margin - joystickRadius };
  // Line jump and roll up on the same middle, so they look neat stacked together.
  const rightSideX = width - margin - jumpRadius;
  const roll = { x: rightSideX, y: height - margin - rollRadius };
  const jump = { x: rightSideX, y: roll.y - rollRadius - gap - jumpRadius };
  return { joystick, jump, roll };
}
