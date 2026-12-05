import Phaser from 'phaser';
import { POINTS_PER_STAR, STAR_INTERVAL_MS, fallSpeed, isGameOver } from './rules';

const BASKET_SPEED = 500;

/**
 * A "scene" is one screen of a game. This one is the whole game:
 * a basket at the bottom, stars falling from the top.
 *
 * Phaser calls:
 *   create() once, when the scene starts
 *   update() about 60 times a second, forever
 */
export class PlayScene extends Phaser.Scene {
  private basket!: Phaser.GameObjects.Rectangle;
  private stars!: Phaser.Physics.Arcade.Group;
  private keys!: Phaser.Types.Input.Keyboard.CursorKeys;
  private scoreText!: Phaser.GameObjects.Text;
  private score = 0;
  private misses = 0;
  private gameOver = false;

  constructor() {
    super('PlayScene');
  }

  create(): void {
    this.score = 0;
    this.misses = 0;
    this.gameOver = false;

    const { width, height } = this.scale;

    // The basket: a gold rectangle with physics so stars can hit it.
    this.basket = this.add.rectangle(width / 2, height - 40, 120, 24, 0xf5b83d);
    this.physics.add.existing(this.basket);
    (this.basket.body as Phaser.Physics.Arcade.Body).setImmovable(true).setAllowGravity(false);

    this.stars = this.physics.add.group();
    this.keys = this.input.keyboard!.createCursorKeys();

    this.scoreText = this.add.text(width - 16, 16, '', { fontSize: '20px', color: '#ffffff' });
    this.scoreText.setOrigin(1, 0);
    this.updateScoreText();

    // Drop a new star every STAR_INTERVAL_MS milliseconds.
    this.time.addEvent({ delay: STAR_INTERVAL_MS, loop: true, callback: () => this.dropStar() });

    // When a star touches the basket, catch it.
    this.physics.add.overlap(this.basket, this.stars, (_basket, star) => {
      this.catchStar(star as Phaser.GameObjects.Star);
    });

    // On phones and tablets: drag your finger to move the basket.
    this.input.on('pointermove', (pointer: Phaser.Input.Pointer) => {
      if (pointer.isDown) this.basket.x = pointer.x;
    });
  }

  // "override" because Phaser already has an update() we are replacing.
  override update(): void {
    if (this.gameOver) return;

    // Arrow keys move the basket left and right.
    const body = this.basket.body as Phaser.Physics.Arcade.Body;
    if (this.keys.left.isDown) body.setVelocityX(-BASKET_SPEED);
    else if (this.keys.right.isDown) body.setVelocityX(BASKET_SPEED);
    else body.setVelocityX(0);

    // Keep the basket on screen.
    const half = this.basket.width / 2;
    this.basket.x = Phaser.Math.Clamp(this.basket.x, half, this.scale.width - half);

    // Any star that fell past the bottom is a miss.
    for (const star of this.stars.getChildren() as Phaser.GameObjects.Star[]) {
      if (star.y > this.scale.height + 20) {
        star.destroy();
        this.misses += 1;
        this.updateScoreText();
        if (isGameOver(this.misses)) this.endGame();
      }
    }
  }

  private dropStar(): void {
    if (this.gameOver) return;
    const x = Phaser.Math.Between(20, this.scale.width - 20);
    // star(x, y, points, innerRadius, outerRadius, color)
    const star = this.add.star(x, -20, 5, 8, 18, 0xffe066);
    this.stars.add(star);
    (star.body as Phaser.Physics.Arcade.Body).setVelocityY(fallSpeed(this.score));
  }

  private catchStar(star: Phaser.GameObjects.Star): void {
    star.destroy();
    this.score += POINTS_PER_STAR;
    this.updateScoreText();
  }

  private updateScoreText(): void {
    this.scoreText.setText(`Score: ${this.score}   Misses: ${this.misses}`);
  }

  private endGame(): void {
    this.gameOver = true;
    this.physics.pause();
    const { width, height } = this.scale;
    this.add
      .text(width / 2, height / 2, `Game over!\nScore: ${this.score}\n\nTap or press SPACE to play again`, {
        fontSize: '28px',
        color: '#ffffff',
        align: 'center',
      })
      .setOrigin(0.5);

    // Start over: scene.restart() runs create() again from the beginning.
    this.input.once('pointerdown', () => this.scene.restart());
    this.input.keyboard!.once('keydown-SPACE', () => this.scene.restart());
  }
}
