import Phaser from 'phaser';
import { CONTROL_SIZES, clampKnob, joystickDirection, layoutControls, type Device } from './touchLayout';

/** What the phone controls are doing right now. */
export interface TouchInput {
  left: boolean;
  right: boolean;
  jump: boolean;
  /** True only on the moment the roll button gets pressed. */
  rollPressed: boolean;
}

interface RoundButton {
  circle: Phaser.GameObjects.Arc;
  label: Phaser.GameObjects.Text;
  radius: number;
}

/** Fingers this close to a button (in pixels) still count, so buttons are easy to hit. */
const EXTRA_REACH = 10;

/**
 * Controls for phones and iPads:
 *   a joystick on the bottom-left: push left/right to run,
 *   on the bottom-right: a ⬆ jump button, with the 🛞 roll button just below it.
 * You can use the joystick and a button at the same time.
 */
export class PhoneButtons {
  private sizes;
  private base: Phaser.GameObjects.Arc;
  private knob: Phaser.GameObjects.Arc;
  private jump: RoundButton;
  private roll: RoundButton;
  /** Which finger is holding the joystick (null = none). */
  private joystickFinger: number | null = null;
  private rollWasDown = false;

  constructor(
    private scene: Phaser.Scene,
    private device: Device,
  ) {
    this.sizes = CONTROL_SIZES[device];
    const { joystickRadius, knobRadius, jumpRadius, rollRadius } = this.sizes;

    // See-through, so you can still see the game behind them.
    this.base = scene.add.circle(0, 0, joystickRadius, 0x000000, 0.2).setStrokeStyle(2, 0xffffff, 0.5);
    this.knob = scene.add.circle(0, 0, knobRadius, 0xffffff, 0.55);
    this.jump = this.makeButton('⬆', jumpRadius);
    this.roll = this.makeButton('🛞', rollRadius);
    // setScrollFactor(0) = stays put on screen when the camera moves.
    for (const thing of [this.base, this.knob]) thing.setScrollFactor(0).setDepth(20);
    this.layout();

    // A finger that touches down in the lower-left part of the screen grabs the joystick.
    scene.input.on('pointerdown', (pointer: Phaser.Input.Pointer) => {
      if (this.joystickFinger !== null) return;
      const { width, height } = scene.scale;
      const inJoystickArea = pointer.x < width * 0.45 && pointer.y > height * 0.35;
      if (inJoystickArea) this.joystickFinger = pointer.id;
    });
  }

  private makeButton(words: string, radius: number): RoundButton {
    const circle = this.scene.add.circle(0, 0, radius, 0x000000, 0.25).setStrokeStyle(2, 0xffffff, 0.5);
    const label = this.scene.add
      .text(0, 0, words, { fontSize: `${Math.round(radius * 0.9)}px`, color: '#ffffff' })
      .setOrigin(0.5);
    for (const thing of [circle, label]) thing.setScrollFactor(0).setDepth(20);
    return { circle, label, radius };
  }

  /** Put the controls in their spots. Called again when the screen changes size. */
  layout(): void {
    const spots = layoutControls(this.device, this.scene.scale.width, this.scene.scale.height);
    this.base.setPosition(spots.joystick.x, spots.joystick.y);
    this.knob.setPosition(spots.joystick.x, spots.joystick.y);
    for (const [button, spot] of [
      [this.jump, spots.jump],
      [this.roll, spots.roll],
    ] as const) {
      button.circle.setPosition(spot.x, spot.y);
      button.label.setPosition(spot.x, spot.y);
    }
  }

  /** How far a finger is from the edge of a button (less than 0 = right on it). */
  private reach(pointer: Phaser.Input.Pointer, button: RoundButton): number {
    return Phaser.Math.Distance.Between(pointer.x, pointer.y, button.circle.x, button.circle.y) - button.radius;
  }

  /** Check every finger on the screen. */
  read(): TouchInput {
    const { joystickRadius } = this.sizes;
    let direction: -1 | 0 | 1 = 0;
    let jumpDown = false;
    let rollDown = false;

    for (const pointer of this.scene.input.manager.pointers) {
      if (pointer.id === this.joystickFinger) {
        if (!pointer.isDown) {
          this.joystickFinger = null; // finger let go
          continue;
        }
        // Move the knob towards the finger (but not outside the base).
        const push = clampKnob(pointer.x - this.base.x, pointer.y - this.base.y, joystickRadius);
        this.knob.setPosition(this.base.x + push.x, this.base.y + push.y);
        direction = joystickDirection(push.x, joystickRadius);
        continue;
      }
      if (!pointer.isDown) continue;
      // Jump and roll are close together, so a finger only presses the one it's closest to.
      const toJump = this.reach(pointer, this.jump);
      const toRoll = this.reach(pointer, this.roll);
      if (Math.min(toJump, toRoll) > EXTRA_REACH) continue; // not near either button
      if (toJump <= toRoll) jumpDown = true;
      else rollDown = true;
    }

    // No finger on the joystick: the knob springs back to the middle.
    if (this.joystickFinger === null) this.knob.setPosition(this.base.x, this.base.y);

    // Darker while pressed.
    this.jump.circle.setFillStyle(0x000000, jumpDown ? 0.5 : 0.25);
    this.roll.circle.setFillStyle(0x000000, rollDown ? 0.5 : 0.25);

    const rollPressed = rollDown && !this.rollWasDown;
    this.rollWasDown = rollDown;
    return { left: direction === -1, right: direction === 1, jump: jumpDown, rollPressed };
  }

  /** Make the roll button see-through while it's recharging. */
  setRollReady(ready: boolean): void {
    this.roll.circle.setAlpha(ready ? 1 : 0.4);
    this.roll.label.setAlpha(ready ? 1 : 0.4);
  }
}
