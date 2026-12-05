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
  /** The roll button. */
  buttonRadius: number;
  /** Space between the controls and the edge of the screen. */
  margin: number;
}

/** Phones get small controls tucked in the corners, so they don't cover up the cheese. */
export const CONTROL_SIZES: Record<Device, ControlSizes> = {
  phone: { joystickRadius: 36, knobRadius: 15, buttonRadius: 24, margin: 10 },
  tablet: { joystickRadius: 75, knobRadius: 32, buttonRadius: 48, margin: 32 },
};

/** Push the joystick at least this much (0.25 = a quarter of the way) before you start moving. */
export const JOYSTICK_DEADZONE = 0.25;

/** Push the joystick up at least this much (0.5 = halfway) to jump. */
export const JOYSTICK_JUMP = 0.5;

/** Is the joystick pushed up far enough to jump? (Up is a NEGATIVE y on screens.) */
export function joystickWantsJump(pushY: number, radius: number): boolean {
  return pushY / radius < -JOYSTICK_JUMP;
}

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
  roll: Point;
}

/** Where each control goes on a screen this big. */
export function layoutControls(device: Device, width: number, height: number): ControlSpots {
  const { joystickRadius, buttonRadius, margin } = CONTROL_SIZES[device];
  // Joystick in the bottom-left corner, roll button in the bottom-right corner.
  const joystick = { x: margin + joystickRadius, y: height - margin - joystickRadius };
  const roll = { x: width - margin - buttonRadius, y: height - margin - buttonRadius };
  return { joystick, roll };
}
