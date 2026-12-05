import Phaser from 'phaser';
import type { Boss } from './levels';
import { getSettings } from './settings';
import {
  BIG_CHEESE_EVERY_MS,
  BOSS_HEALTH,
  BOSS_HURT_COOLDOWN_MS,
  BOSS_REST_MS,
  BOSS_RUN_MS,
  BOSS_SPEED,
  WORLD_HEIGHT,
} from './rules';

/** What happened when something tried to hurt the mouse. */
export type HitResult = 'missed' | 'hurt' | 'defeated';

/** Things the mouse asks PlayScene to do for it. */
export interface BossHelpers {
  /** Drop a big blue cheese from the ceiling at this x. */
  dropBigCheese: (x: number) => void;
}

/**
 * The giant mouse boss! 🐁
 * It sleeps until you walk into its arena. Then it runs back and forth,
 * calls down big blue cheeses from the ceiling, and sometimes stops
 * to rest (that's your chance to stomp it!).
 */
export class MouseBoss {
  readonly sprite: Phaser.GameObjects.Text;
  health = BOSS_HEALTH;
  awake = false;
  defeated = false;
  private direction = -1; // -1 = running left, 1 = running right
  private hurtUntil = 0;
  private nextDropAt = 0;
  /** It rests until this time. */
  private restUntil = 0;
  /** It starts its next rest at this time. */
  private nextRestAt = 0;
  /** The 💤 above its head while it rests. */
  private zzz: Phaser.GameObjects.Text;

  constructor(
    private scene: Phaser.Scene,
    private info: Boss,
    solids: Phaser.Physics.Arcade.StaticGroup,
    private helpers: BossHelpers,
  ) {
    this.sprite = scene.add.text(info.x, 480, '🐁', { fontSize: '96px' }).setOrigin(0.5);
    scene.physics.add.existing(this.sprite);
    (this.sprite.body as Phaser.Physics.Arcade.Body).setSize(90, 70, true);
    scene.physics.add.collider(this.sprite, solids);

    this.zzz = scene.add
      .text(0, 0, '💤 STOMP ME!', { fontSize: '20px', color: '#ffffff', fontStyle: 'bold', stroke: '#000000', strokeThickness: 4 })
      .setOrigin(0.5)
      .setVisible(false);
  }

  get body(): Phaser.Physics.Arcade.Body {
    return this.sprite.body as Phaser.Physics.Arcade.Body;
  }

  /** Is the mouse taking a break right now? */
  isResting(now: number): boolean {
    return this.awake && !this.defeated && now < this.restUntil;
  }

  /** Called every frame by PlayScene. */
  update(now: number, playerX: number): void {
    if (this.defeated) return;

    // Wake up when the player walks into the arena.
    if (!this.awake) {
      if (playerX < this.info.arenaStart) return;
      this.awake = true;
      this.nextRestAt = now + BOSS_RUN_MS;
      this.nextDropAt = now + BIG_CHEESE_EVERY_MS;
    }

    // Time for a rest?
    if (now >= this.nextRestAt) {
      this.restUntil = now + BOSS_REST_MS;
      this.nextRestAt = this.restUntil + BOSS_RUN_MS;
    }

    // Call down a big blue cheese right where the player is standing!
    if (now >= this.nextDropAt) {
      this.helpers.dropBigCheese(playerX);
      this.nextDropAt = now + BIG_CHEESE_EVERY_MS;
    }

    // Safety net: if the mouse ever slips through the floor, pop it back into the arena.
    if (this.sprite.y > WORLD_HEIGHT) this.body.reset(this.info.x, 480);

    const resting = this.isResting(now);
    this.zzz.setVisible(resting).setPosition(this.sprite.x, this.sprite.y - 70);

    if (resting) {
      // Stand still and rock gently side to side, sleepy.
      // (We tilt it instead of squishing it: squishing changes its hit box,
      // which made it fall through the floor!)
      this.body.setVelocityX(0);
      this.sprite.setAngle(4 * Math.sin(now / 300));
    } else {
      this.sprite.setAngle(0);
      // Run back and forth, turning around near the arena edges.
      if (this.sprite.x < this.info.arenaStart + 60) this.direction = 1;
      if (this.sprite.x > this.info.arenaEnd - 60) this.direction = -1;
      this.body.setVelocityX(this.direction * BOSS_SPEED);
      this.sprite.setFlipX(this.direction > 0); // 🐁 faces left, so flip it to face right
    }

    // Blink while it can't be hurt.
    const blinking = now < this.hurtUntil && Math.floor(now / 100) % 2 === 0;
    this.sprite.setAlpha(blinking ? 0.3 : 1);
  }

  /** Right after getting hurt, the mouse can't be hurt again for a moment. */
  canBeHurt(now: number): boolean {
    return this.awake && !this.defeated && now >= this.hurtUntil;
  }

  /** Ouch! `amount` is how many hits it counts as. */
  hurt(now: number, amount = 1): HitResult {
    if (!this.canBeHurt(now) || amount <= 0) return 'missed';
    this.health = Math.max(0, this.health - amount);
    this.hurtUntil = now + BOSS_HURT_COOLDOWN_MS;
    if (getSettings().screenShake) this.scene.cameras.main.shake(250, 0.02);

    // Getting hurt wakes it up from a rest, angry! Back to running.
    if (this.isResting(now)) {
      this.restUntil = now;
      this.nextRestAt = now + BOSS_RUN_MS;
    }

    if (this.health > 0) return 'hurt';

    // Beaten! Spin away and vanish.
    this.defeated = true;
    this.body.enable = false;
    this.zzz.setVisible(false);
    this.scene.tweens.add({ targets: this.sprite, angle: 720, scale: 0, alpha: 0, duration: 900 });
    return 'defeated';
  }

  /** The player splatted: the mouse heals and goes back to sleep. */
  reset(): void {
    if (this.defeated) return;
    this.health = BOSS_HEALTH;
    this.awake = false;
    this.hurtUntil = 0;
    this.restUntil = 0;
    this.direction = -1;
    this.zzz.setVisible(false);
    this.sprite.setAlpha(1).setAngle(0);
    this.body.reset(this.info.x, 480);
  }
}
