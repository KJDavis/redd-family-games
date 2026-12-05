import Phaser from 'phaser';
import type { Boss } from './levels';
import { getSettings } from './settings';
import { BOSS_HEALTH, BOSS_HURT_COOLDOWN_MS, BOSS_MAX_MINIONS, BOSS_SPAWN_MS, BOSS_SPEED } from './rules';

/** What happened when something tried to hurt the mouse. */
export type HitResult = 'missed' | 'hurt' | 'defeated';

/**
 * The giant mouse boss! 🐁
 * It sleeps until you walk into its arena, then runs back and forth
 * and makes mini blue cheeses to chase you.
 */
export class MouseBoss {
  readonly sprite: Phaser.GameObjects.Text;
  health = BOSS_HEALTH;
  awake = false;
  defeated = false;
  private direction = -1; // -1 = running left, 1 = running right
  private hurtUntil = 0;
  private lastSpawnAt = 0;

  constructor(
    private scene: Phaser.Scene,
    private info: Boss,
    solids: Phaser.Physics.Arcade.StaticGroup,
    /** PlayScene gives us this so we can ask it to make a mini blue cheese. */
    private spawnMinion: (x: number, y: number) => void,
  ) {
    this.sprite = scene.add.text(info.x, 480, '🐁', { fontSize: '96px' }).setOrigin(0.5);
    scene.physics.add.existing(this.sprite);
    (this.sprite.body as Phaser.Physics.Arcade.Body).setSize(90, 70, true);
    scene.physics.add.collider(this.sprite, solids);
  }

  get body(): Phaser.Physics.Arcade.Body {
    return this.sprite.body as Phaser.Physics.Arcade.Body;
  }

  /** Called every frame by PlayScene. */
  update(now: number, playerX: number, minionCount: number): void {
    if (this.defeated) return;

    // Wake up when the player walks into the arena.
    if (!this.awake) {
      if (playerX < this.info.arenaStart) return;
      this.awake = true;
      this.lastSpawnAt = now;
    }

    // Run back and forth, turning around near the arena edges.
    if (this.sprite.x < this.info.arenaStart + 60) this.direction = 1;
    if (this.sprite.x > this.info.arenaEnd - 60) this.direction = -1;
    this.body.setVelocityX(this.direction * BOSS_SPEED);
    this.sprite.setFlipX(this.direction > 0); // 🐁 faces left, so flip it to face right

    // Make a new mini blue cheese every so often.
    if (now - this.lastSpawnAt >= BOSS_SPAWN_MS && minionCount < BOSS_MAX_MINIONS) {
      this.spawnMinion(this.sprite.x, this.sprite.y - 80);
      this.lastSpawnAt = now;
    }

    // Blink while it can't be hurt.
    const blinking = now < this.hurtUntil && Math.floor(now / 100) % 2 === 0;
    this.sprite.setAlpha(blinking ? 0.3 : 1);
  }

  /** Right after getting hurt, the mouse can't be hurt again for a moment. */
  canBeHurt(now: number): boolean {
    return this.awake && !this.defeated && now >= this.hurtUntil;
  }

  hurt(now: number): HitResult {
    if (!this.canBeHurt(now)) return 'missed';
    this.health -= 1;
    this.hurtUntil = now + BOSS_HURT_COOLDOWN_MS;
    if (getSettings().screenShake) this.scene.cameras.main.shake(250, 0.02);
    if (this.health > 0) return 'hurt';

    // Beaten! Spin away and vanish.
    this.defeated = true;
    this.body.enable = false;
    this.scene.tweens.add({ targets: this.sprite, angle: 720, scale: 0, alpha: 0, duration: 900 });
    return 'defeated';
  }

  /** The player splatted: the mouse heals and goes back to sleep. */
  reset(): void {
    if (this.defeated) return;
    this.health = BOSS_HEALTH;
    this.awake = false;
    this.hurtUntil = 0;
    this.direction = -1;
    this.sprite.setAlpha(1);
    this.body.reset(this.info.x, 480);
  }
}
