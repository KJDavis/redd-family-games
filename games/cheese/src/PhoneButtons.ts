import Phaser from 'phaser';
import {
  CONTROL_SIZES,
  clampKnob,
  joystickDirection,
  joystickWantsJump,
  layoutControls,
  type Device,
} from './touchLayout';

/** What the phone controls are doing right now. */
export interface TouchInput {
  left: boolean;
  right: boolean;
  jump: boolean;
  /** True only on the moment the roll button gets pressed. */
  rollPressed: boolean;
}

/**
 * Controls for phones and iPads:
 *   a joystick on the bottom-left: push left/right to run, push UP to jump,
 *   a 🛞 roll button on the bottom-right.
 * You can use the joystick and the roll button at the same time.
 */
export class PhoneButtons {
  private sizes;
  private base: Phaser.GameObjects.Arc;
  private knob: Phaser.GameObjects.Arc;
  private roll: { circle: Phaser.GameObjects.Arc; label: Phaser.GameObjects.Text };
  /** Which finger is holding the joystick (null = none). */
  private joystickFinger: number | null = null;
  private rollWasDown = false;

  constructor(
    private scene: Phaser.Scene,
    private device: Device,
  ) {
    this.sizes = CONTROL_SIZES[device];
    const { joystickRadius, knobRadius, buttonRadius } = this.sizes;

    // See-through, so you can still see the game behind them.
    this.base = scene.add.circle(0, 0, joystickRadius, 0x000000, 0.2).setStrokeStyle(2, 0xffffff, 0.5);
    this.knob = scene.add.circle(0, 0, knobRadius, 0xffffff, 0.55);
    this.roll = this.makeButton('🛞', buttonRadius);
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

  private makeButton(words: string, radius: number) {
    const circle = this.scene.add.circle(0, 0, radius, 0x000000, 0.25).setStrokeStyle(2, 0xffffff, 0.5);
    const label = this.scene.add
      .text(0, 0, words, { fontSize: `${Math.round(radius * 0.8)}px`, color: '#ffffff' })
      .setOrigin(0.5);
    for (const thing of [circle, label]) thing.setScrollFactor(0).setDepth(20);
    return { circle, label };
  }

  /** Put the controls in their spots. Called again when the screen changes size. */
  layout(): void {
    const spots = layoutControls(this.device, this.scene.scale.width, this.scene.scale.height);
    this.base.setPosition(spots.joystick.x, spots.joystick.y);
    this.knob.setPosition(spots.joystick.x, spots.joystick.y);
    this.roll.circle.setPosition(spots.roll.x, spots.roll.y);
    this.roll.label.setPosition(spots.roll.x, spots.roll.y);
  }

  /** Check every finger on the screen. */
  read(): TouchInput {
    const { joystickRadius, buttonRadius } = this.sizes;
    let direction: -1 | 0 | 1 = 0;
    let jump = false;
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
        jump = joystickWantsJump(push.y, joystickRadius); // push up to jump!
        continue;
      }
      if (!pointer.isDown) continue;
      // A little bigger than the circle, so the buttons are easy to hit.
      const near = (circle: Phaser.GameObjects.Arc) =>
        Phaser.Math.Distance.Between(pointer.x, pointer.y, circle.x, circle.y) < buttonRadius + 10;
      if (near(this.roll.circle)) rollDown = true;
    }

    // No finger on the joystick: the knob springs back to the middle.
    if (this.joystickFinger === null) this.knob.setPosition(this.base.x, this.base.y);

    // Darker while pressed.
    this.roll.circle.setFillStyle(0x000000, rollDown ? 0.5 : 0.25);

    const rollPressed = rollDown && !this.rollWasDown;
    this.rollWasDown = rollDown;
    return { left: direction === -1, right: direction === 1, jump, rollPressed };
  }

  /** Make the roll button see-through while it's recharging. */
  setRollReady(ready: boolean): void {
    this.roll.circle.setAlpha(ready ? 1 : 0.4);
    this.roll.label.setAlpha(ready ? 1 : 0.4);
  }
}
