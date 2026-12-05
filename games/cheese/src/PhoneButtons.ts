import Phaser from 'phaser';

/** What the phone buttons are doing right now. */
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
}

const RADIUS = 44;
const NAMES = ['left', 'right', 'jump', 'roll'] as const;
type ButtonName = (typeof NAMES)[number];
const LABELS: Record<ButtonName, string> = { left: '◀', right: '▶', jump: '⬆', roll: '🛞' };

/**
 * Round buttons on the screen for phones and tablets:
 *   ◀ ▶ on the bottom-left, ⬆ (jump) and 🛞 (roll) on the bottom-right.
 * You can hold more than one at a time (like running AND jumping).
 */
export class PhoneButtons {
  private buttons = {} as Record<ButtonName, RoundButton>;
  private rollWasDown = false;

  constructor(private scene: Phaser.Scene) {
    for (const name of NAMES) {
      const circle = scene.add.circle(0, 0, RADIUS, 0x000000, 0.35).setStrokeStyle(3, 0xffffff, 0.6);
      const label = scene.add.text(0, 0, LABELS[name], { fontSize: '36px', color: '#ffffff' }).setOrigin(0.5);
      // setScrollFactor(0) = stays put on screen when the camera moves.
      for (const thing of [circle, label]) thing.setScrollFactor(0).setDepth(20);
      this.buttons[name] = { circle, label };
    }
    this.layout();
  }

  /** Put the buttons in the corners. Called again when the screen changes size. */
  layout(): void {
    const { width, height } = this.scene.scale;
    const y = height - RADIUS - 20;
    const spots: Record<ButtonName, [number, number]> = {
      left: [RADIUS + 20, y],
      right: [RADIUS * 3 + 40, y],
      roll: [width - RADIUS * 3 - 40, y],
      jump: [width - RADIUS - 20, y],
    };
    for (const name of NAMES) {
      const [x, buttonY] = spots[name];
      this.buttons[name].circle.setPosition(x, buttonY);
      this.buttons[name].label.setPosition(x, buttonY);
    }
  }

  /** Check every finger touching the screen, and see which buttons they're on. */
  read(): TouchInput {
    const down: Record<ButtonName, boolean> = { left: false, right: false, jump: false, roll: false };
    for (const pointer of this.scene.input.manager.pointers) {
      if (!pointer.isDown) continue;
      for (const name of NAMES) {
        const { circle } = this.buttons[name];
        // A little bigger than the circle, so it's easy to hit.
        if (Phaser.Math.Distance.Between(pointer.x, pointer.y, circle.x, circle.y) < RADIUS + 12) down[name] = true;
      }
    }
    // Light up the buttons being pressed.
    for (const name of NAMES) this.buttons[name].circle.setFillStyle(0x000000, down[name] ? 0.6 : 0.35);

    const rollPressed = down.roll && !this.rollWasDown;
    this.rollWasDown = down.roll;
    return { left: down.left, right: down.right, jump: down.jump, rollPressed };
  }

  /** Make the roll button see-through while it's recharging. */
  setRollReady(ready: boolean): void {
    this.buttons.roll.circle.setAlpha(ready ? 1 : 0.4);
    this.buttons.roll.label.setAlpha(ready ? 1 : 0.4);
  }
}
