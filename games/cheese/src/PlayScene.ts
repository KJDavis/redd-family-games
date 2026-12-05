import Phaser from 'phaser';
import { LEVELS, type Box, type Level, type Point } from './levels';
import { MouseBoss } from './MouseBoss';
import { PhoneButtons } from './PhoneButtons';
import { getSettings, shouldShowPhoneButtons, updateSettings } from './settings';
import type { Device } from './touchLayout';
import { makeButton } from './ui';
import {
  BIG_CHEESE_WARNING_MS,
  BOSS_BOUNCE_SPEED,
  BOSS_HEALTH,
  ENEMY_SPEED,
  GRAVITY,
  JUMP_SPEED,
  ROLL_SPEED_BOOST,
  RUN_SPEED,
  START,
  bigCheeseHits,
  blastHitsBoss,
  stompDamage,
  calculateScore,
  elapsedMs,
  WORLD_HEIGHT,
  canSee,
  formatTime,
  fuseSecondsLeft,
  hasFallen,
  isInBlast,
  isRolling,
  isStomp,
  puddleSpot,
  rollCooldownLeft,
  shouldExplode,
  solidBoxes,
} from './rules';

/** One blue cheese enemy. */
interface Enemy {
  sprite: Phaser.GameObjects.Text;
  /** The countdown number floating above it. */
  label: Phaser.GameObjects.Text;
  /** When it spotted you (or null if it hasn't yet). */
  spottedAt: number | null;
}

/** A big blue cheese about to drop from the ceiling. */
interface BigDrop {
  x: number;
  /** The floor it will land on. */
  floorY: number;
  /** When it drops. */
  dropAt: number;
  falling: boolean;
  cheese: Phaser.GameObjects.Text;
  /** The red warning circle on the floor, and the countdown. */
  warning: Phaser.GameObjects.Ellipse;
  label: Phaser.GameObjects.Text;
}

/**
 * A "scene" is one screen of a game. This one is the whole obstacle course.
 *
 * Phaser calls:
 *   create() once, when the scene starts
 *   update() about 60 times a second, forever
 */
export class PlayScene extends Phaser.Scene {
  private player!: Phaser.GameObjects.Text;
  private keys!: Phaser.Types.Input.Keyboard.CursorKeys;
  private wasd!: Record<'W' | 'A' | 'D' | 'S' | 'SPACE' | 'SHIFT', Phaser.Input.Keyboard.Key>;
  private hudText!: Phaser.GameObjects.Text;
  private splats = 0;
  /** When the timer started (null = you haven't moved yet). */
  private startTime: number | null = null;
  private finished = false;
  private solids!: Phaser.Physics.Arcade.StaticGroup;
  private enemies: Enemy[] = [];
  /** Which level we're on: 0 is the first one. */
  private levelIndex = 0;
  private level!: Level;
  /** Everything blue cheese can't see through. */
  private walls: Box[] = [];
  private goal!: Phaser.GameObjects.Text;
  /** Where you come back after a splat. */
  private respawn: Point = START;
  /** Totals from earlier levels, for the final score. */
  private totalMs = 0;
  private totalSplats = 0;
  /** Being bounced away by the mouse: you can't steer until this time. */
  private bouncedUntil = 0;
  private bounceSpeedX = 0;
  /** The door that locks you in the boss room. */
  private bossDoor: Phaser.GameObjects.Rectangle | null = null;
  /** Which way the cheese is facing: 1 = right, -1 = left. */
  private facing = 1;
  /** When you last started rolling (null = never). */
  private rollStartedAt: number | null = null;
  /** The on-screen buttons for phones (null if they're turned off). */
  private phoneButtons: PhoneButtons | null = null;
  /** How many levels you've beaten this game, for the final score. */
  private levelsBeaten = 0;
  /** True while the "phone or iPad?" question is on screen. */
  private askingDevice = false;
  /** Only boss levels have a boss. */
  private boss: MouseBoss | null = null;
  /** Big blue cheeses waiting to drop (or dropping) from the ceiling. */
  private bigDrops: BigDrop[] = [];

  constructor() {
    super('PlayScene');
  }

  /** scene.restart({ level: 2 }) sends us here with data.level = 2. */
  create(data: { level?: number; totalMs?: number; totalSplats?: number; levelsBeaten?: number }): void {
    this.levelsBeaten = data.levelsBeaten ?? 0;
    this.levelIndex = data.level ?? 0;
    this.totalMs = data.totalMs ?? 0;
    this.totalSplats = data.totalSplats ?? 0;
    this.bouncedUntil = 0;
    this.bossDoor = null;
    this.level = LEVELS[this.levelIndex] ?? LEVELS[0]!;
    this.walls = solidBoxes(this.level);
    const { theme } = this.level;
    this.cameras.main.setBackgroundColor(theme.sky);

    this.splats = 0;
    this.finished = false;
    this.respawn = START;
    this.facing = 1;
    this.rollStartedAt = null;
    this.startTime = null; // starts when you first move
    this.physics.world.gravity.y = GRAVITY;

    // Walls on the left and right edges, but lots of room above and below.
    this.physics.world.setBounds(0, -500, this.level.width, WORLD_HEIGHT + 800);

    // A solid group for everything you can stand on.
    const solids = this.physics.add.staticGroup();
    this.solids = solids;
    for (const box of this.level.ground) solids.add(this.makeBox(box, theme.ground));
    for (const box of this.level.platforms) solids.add(this.makeBox(box, theme.platform));
    for (const box of this.level.ceilings) solids.add(this.makeBox(box, theme.platform));

    // Spikes: a red triangle to look at, and a slightly smaller box that hurts.
    const spikes = this.physics.add.staticGroup();
    for (const s of this.level.spikes) {
      this.add.triangle(s.x, s.y - 15, 0, 30, 20, 0, 40, 30, 0xef4444);
      spikes.add(this.add.zone(s.x, s.y - 10, 24, 20));
    }

    // The finish flag.
    const goal = this.add.text(this.level.goal.x, this.level.goal.y, '🏁', { fontSize: '48px' });
    goal.setOrigin(0.5, 1);
    this.physics.add.existing(goal, true);
    this.goal = goal;
    // On a boss level, the flag is hidden until you beat the boss.
    if (this.level.boss) this.setGoalShowing(false);

    this.boss = this.level.boss
      ? new MouseBoss(this, this.level.boss, solids, {
          dropBigCheese: (x) => this.startBigDrop(x),
        })
      : null;
    this.bigDrops = [];

    // The player: a cheese emoji with physics!
    this.player = this.add.text(START.x, START.y, '🧀', { fontSize: '40px' }).setOrigin(0.5);
    this.player.setDepth(1); // in front of the puddles
    this.physics.add.existing(this.player);
    const body = this.player.body as Phaser.Physics.Arcade.Body;
    body.setSize(34, 32, true).setCollideWorldBounds(true);

    this.physics.add.collider(this.player, solids);
    this.physics.add.overlap(this.player, spikes, () => this.splat());
    this.physics.add.overlap(this.player, goal, () => this.win());
    if (this.boss) this.physics.add.overlap(this.player, this.boss.sprite, () => this.touchBoss());

    this.enemies = [];
    this.spawnEnemies();

    // Controls: arrow keys, or W/A/D and Space. Shift, S or ↓ to roll.
    this.keys = this.input.keyboard!.createCursorKeys();
    this.wasd = this.input.keyboard!.addKeys('W,A,D,S,SPACE,SHIFT') as typeof this.wasd;
    this.input.addPointer(2); // let phones use more than one finger

    // Phone buttons, if the settings say to show them.
    const isTouchScreen = this.sys.game.device.input.touch;
    const showButtons = shouldShowPhoneButtons(getSettings().phoneButtons, isTouchScreen);
    this.phoneButtons = null;
    this.askingDevice = false;
    const device = getSettings().device;
    if (showButtons && device) this.phoneButtons = new PhoneButtons(this, device);
    if (showButtons && !device) this.askWhichDevice();

    // Back to the menu: the Esc key or the ⏸ button.
    this.input.keyboard!.on('keydown-ESC', () => this.scene.start('MenuScene'));
    this.add
      .text(12, 56, '⏸ Menu', {
        fontSize: '18px',
        color: '#ffffff',
        backgroundColor: '#00000088',
        padding: { x: 10, y: 6 },
      })
      .setScrollFactor(0)
      .setDepth(20)
      .setInteractive({ useHandCursor: true })
      .on('pointerup', () => this.scene.start('MenuScene'));

    // The camera follows the cheese.
    this.cameras.main.startFollow(this.player, true, 0.1, 0.1);

    // setScrollFactor(0) = stays put on screen when the camera moves.
    this.hudText = this.add
      .text(this.scale.width - 16, 16, '', {
        fontSize: '20px',
        color: '#ffffff',
        backgroundColor: '#00000088',
        padding: { x: 10, y: 6 },
      })
      .setOrigin(1, 0)
      .setScrollFactor(0)
      .setDepth(10);

    // When the window changes size (like turning a phone sideways), fix things up.
    this.onResize();
    this.scale.on('resize', this.onResize, this);
    this.events.once('shutdown', () => this.scale.off('resize', this.onResize, this));

    this.showLevelName();
  }

  // "override" because Phaser already has an update() we are replacing.
  override update(): void {
    if (this.finished || this.askingDevice) return;

    const body = this.player.body as Phaser.Physics.Arcade.Body;
    const touch = this.phoneButtons?.read() ?? { left: false, right: false, jump: false, rollPressed: false };
    const left = this.keys.left.isDown || this.wasd.A.isDown || touch.left;
    const right = this.keys.right.isDown || this.wasd.D.isDown || touch.right;
    const jump = this.keys.up.isDown || this.wasd.W.isDown || this.wasd.SPACE.isDown || touch.jump;

    const now = this.time.now;
    // Start the timer the first time you move.
    if (this.startTime === null && (left || right || jump)) this.startTime = now;
    const rollKeys = [this.wasd.SHIFT, this.wasd.S, this.keys.down];
    // (map first, so every key gets checked, then see if any was pressed)
    if (rollKeys.map((key) => Phaser.Input.Keyboard.JustDown(key)).includes(true) || touch.rollPressed) this.tryRoll();
    const rolling = isRolling(now, this.rollStartedAt);

    // Rolling makes you faster, and you keep rolling even if you let go.
    const speed = rolling ? RUN_SPEED * ROLL_SPEED_BOOST : RUN_SPEED;
    if (left) this.facing = -1;
    if (right) this.facing = 1;
    if (now < this.bouncedUntil) body.setVelocityX(this.bounceSpeedX); // flying away from the mouse!
    else if (left || right || rolling) body.setVelocityX(this.facing * speed);
    else body.setVelocityX(0);

    // You can only jump when you're standing on something.
    if (jump && body.blocked.down) body.setVelocityY(-JUMP_SPEED);

    if (rolling) {
      // Spin like a cheese wheel!
      this.player.angle += this.facing * 15;
    } else {
      // Lean the cheese the way it's running. Fun!
      this.player.setAngle(body.velocity.x / 20);
    }

    if (hasFallen(this.player.y)) this.splat();
    this.updateEnemies();
    this.updateBigDrops(now);
    if (this.boss) {
      const wasAwake = this.boss.awake;
      this.boss.update(now, this.player.x);
      if (!wasAwake && this.boss.awake && this.level.boss) this.lockBossRoom(this.level.boss.arenaStart);
    }

    this.updateHud(now);
  }

  private updateHud(now: number): void {
    const time = formatTime(elapsedMs(now, this.startTime));
    const levelNumber = `Level ${this.levelIndex + 1}/${LEVELS.length}`;
    const cooldown = rollCooldownLeft(now, this.rollStartedAt);
    const roll = isRolling(now, this.rollStartedAt) ? 'ROLLING!' : cooldown > 0 ? `${cooldown}s` : 'ready';
    const timer = getSettings().showTimer ? `   Time: ${time}` : '';
    let text = `${levelNumber}${timer}   Splats: ${this.splats}   🛞 ${roll}`;
    if (this.boss?.awake && !this.boss.defeated) {
      const hearts = '❤️'.repeat(this.boss.health) + '🖤'.repeat(BOSS_HEALTH - this.boss.health);
      text += `\n🐁 Mouse: ${hearts}`;
    }
    this.hudText.setText(text);
    this.phoneButtons?.setRollReady(cooldown === 0);
  }

  /** Start a cheese wheel roll, if it's ready. */
  private tryRoll(): void {
    if (this.finished) return;
    if (rollCooldownLeft(this.time.now, this.rollStartedAt) > 0) return;
    this.rollStartedAt = this.time.now;
    this.startTime ??= this.time.now; // rolling counts as moving, so start the timer
  }

  /**
   * Slam a door shut behind you so you can't leave the boss room.
   * From now on, splats bring you back inside the room, not to the start.
   */
  private lockBossRoom(arenaStart: number): void {
    this.respawn = { x: arenaStart + 60, y: 500 };
    if (this.bossDoor) return; // already locked
    // A tall wall from way above the screen down to the floor.
    const top = -500;
    const bottom = 560;
    this.bossDoor = this.add.rectangle(arenaStart - 25, (top + bottom) / 2, 30, bottom - top, 0x1f2937);
    this.solids.add(this.bossDoor);
    this.walls.push({ x: arenaStart - 40, y: top, w: 30, h: bottom - top });
    this.shake(300, 0.02);
    this.showBanner('🚪 SLAM! 🚪\nBlast it with blue cheese,\nor stomp it while it rests! 💤');
  }

  /**
   * You bumped into the mouse. Only blue cheese explosions can hurt it!
   * Jumping on it or rolling into it bounces you away. Walking into it splats you.
   */
  private touchBoss(): void {
    const boss = this.boss;
    if (!boss || boss.defeated || !boss.awake) return;
    const body = this.player.body as Phaser.Physics.Arcade.Body;
    const now = this.time.now;
    if (now < this.bouncedUntil) return; // already bouncing away

    const resting = boss.isResting(now);
    const stomped = isStomp(body.bottom, body.velocity.y, boss.body.top);
    if (stomped || isRolling(now, this.rollStartedAt)) {
      // Stomping a RESTING mouse counts as 2 hits!
      if (stomped) this.hurtBoss(stompDamage(resting));
      // BOING! Fly up and away from the mouse.
      const awayFromMouse = this.player.x < boss.sprite.x ? -1 : 1;
      this.bounceSpeedX = awayFromMouse * BOSS_BOUNCE_SPEED;
      this.bouncedUntil = now + 400;
      body.setVelocityY(-JUMP_SPEED * 0.8);
    } else if (boss.canBeHurt(now) && !resting) {
      this.splat(); // you walked into it. Ouch!
    }
    // (Touching the mouse is safe while it rests, or blinks after a hit.)
  }

  /** Hurt the mouse. `hits` is how many hits it counts as. */
  private hurtBoss(hits = 1): void {
    if (!this.boss) return;
    const result = this.boss.hurt(this.time.now, hits);
    if (result === 'hurt' && hits > 1) this.showBanner(`STOMP! x${hits} 💥`);
    if (result !== 'defeated') return;

    // You won! The big blue cheeses fizzle out and the flag appears.
    this.clearBigDrops();
    this.setGoalShowing(true);
    this.showBanner('The mouse is beaten!\nGet to the flag! 🏁');
  }

  private setGoalShowing(showing: boolean): void {
    this.goal.setVisible(showing);
    (this.goal.body as Phaser.Physics.Arcade.StaticBody).enable = showing;
  }

  /** Put every blue cheese back where it started. */
  private spawnEnemies(): void {
    for (const enemy of this.enemies) {
      enemy.sprite.destroy();
      enemy.label.destroy();
    }
    this.enemies = this.level.enemies.map((spot) => this.makeEnemy(spot, 40));
  }

  private makeEnemy(spot: Point, size: number): Enemy {
    // There's no blue cheese emoji, so we paint the cheese blue!
    const sprite = this.add.text(spot.x, spot.y, '🧀', { fontSize: `${size}px` }).setOrigin(0.5);
    sprite.setTint(0x60a5fa);
    this.physics.add.existing(sprite);
    const body = sprite.body as Phaser.Physics.Arcade.Body;
    body.setAllowGravity(false).setSize(size * 0.85, size * 0.8, true);
    this.physics.add.collider(sprite, this.solids);

    const label = this.add
      .text(spot.x, spot.y - 36, '', { fontSize: '22px', color: '#dc2626', fontStyle: 'bold' })
      .setOrigin(0.5);
    return { sprite, label, spottedAt: null };
  }

  private removeEnemy(enemy: Enemy): void {
    enemy.sprite.destroy();
    enemy.label.destroy();
    this.enemies = this.enemies.filter((e) => e !== enemy);
  }

  /** Each blue cheese looks for you, chases you, and counts down to BOOM. */
  private updateEnemies(): void {
    // A copy of the list, because exploding removes enemies from it.
    for (const enemy of [...this.enemies]) {
      if (!this.enemies.includes(enemy)) continue; // it was removed by another explosion
      const { sprite, label } = enemy;

      if (enemy.spottedAt === null) {
        // Still looking. Bob up and down a little while waiting.
        sprite.y += Math.sin(this.time.now / 300) * 0.3;
        if (canSee(sprite, this.player, this.walls)) enemy.spottedAt = this.time.now;
        continue;
      }

      // It saw you! Fly towards you and count down.
      const msSinceSpotted = this.time.now - enemy.spottedAt;
      this.physics.moveToObject(sprite, this.player, ENEMY_SPEED);
      label.setPosition(sprite.x, sprite.y - 36).setText(String(fuseSecondsLeft(msSinceSpotted)));
      // Pulse bigger and smaller, faster as the fuse runs out.
      sprite.setScale(1 + 0.15 * Math.abs(Math.sin(msSinceSpotted / (400 - msSinceSpotted / 20))));

      if (shouldExplode(msSinceSpotted)) {
        const gotYou = this.explode(enemy);
        if (gotYou) return; // you got splatted, so all the enemies just reset
      }
    }
  }

  /** BOOM! Returns true if the explosion splatted you. */
  private explode(enemy: Enemy): boolean {
    const { x, y } = enemy.sprite;
    this.removeEnemy(enemy);

    // A big 💥 that grows and fades away.
    const boom = this.add.text(x, y, '💥', { fontSize: '48px' }).setOrigin(0.5);
    this.tweens.add({ targets: boom, scale: 3, alpha: 0, duration: 400, onComplete: () => boom.destroy() });
    this.shake(200, 0.015);

    // Trick a blue cheese into exploding next to the mouse to hurt it!
    if (this.boss && blastHitsBoss({ x, y }, this.boss.sprite)) this.hurtBoss();

    if (!isInBlast({ x, y }, this.player)) return false;
    this.splat();
    return true;
  }

  /**
   * Ask "phone or iPad?" so the controls can be the right size.
   * The game waits until you pick. Your answer is saved in the settings.
   */
  private askWhichDevice(): void {
    this.askingDevice = true;
    this.physics.pause();
    const { width, height } = this.scale;
    const cover = this.add.rectangle(width / 2, height / 2, width, height, 0x000000, 0.75);
    const question = this.add
      .text(width / 2, height * 0.3, 'What are you playing on?', {
        fontSize: '30px',
        color: '#ffffff',
        fontStyle: 'bold',
        align: 'center',
        wordWrap: { width: width - 40 },
      })
      .setOrigin(0.5);
    const pick = (choice: Device) => {
      updateSettings({ device: choice });
      for (const thing of [cover, question, phone, tablet]) thing.destroy();
      this.phoneButtons = new PhoneButtons(this, choice);
      this.onResize();
      this.askingDevice = false;
      this.physics.resume();
    };
    const buttonWidth = Math.min(280, width - 40);
    const phone = makeButton(this, width / 2, height * 0.5, '📱 Phone', () => pick('phone'), buttonWidth);
    const tablet = makeButton(this, width / 2, height * 0.5 + 80, '📲 iPad / Tablet', () => pick('tablet'), buttonWidth);
    for (const thing of [cover, question, phone, tablet]) thing.setScrollFactor(0).setDepth(30);
  }

  /**
   * The mouse calls down a BIG blue cheese at this x.
   * A red warning circle shows on the floor with a 3, 2, 1 countdown. Move!
   */
  private startBigDrop(x: number): void {
    // Find the floor under that spot (just below the sewer roof).
    const floorY = puddleSpot(x, 150, this.level).y;
    const warning = this.add.ellipse(x, floorY - 4, 160, 24, 0xef4444, 0.5);
    this.tweens.add({ targets: warning, alpha: 0.15, duration: 250, yoyo: true, repeat: -1 });
    const label = this.add
      .text(x, floorY - 50, '', { fontSize: '32px', color: '#ef4444', fontStyle: 'bold', stroke: '#000000', strokeThickness: 5 })
      .setOrigin(0.5)
      .setDepth(5);
    const cheese = this.add.text(x, 160, '🧀', { fontSize: '80px' }).setOrigin(0.5).setDepth(5);
    cheese.setTint(0x3b82f6);
    this.bigDrops.push({ x, floorY, dropAt: this.time.now + BIG_CHEESE_WARNING_MS, falling: false, cheese, warning, label });
  }

  /** Count down each big drop, then let it fall. */
  private updateBigDrops(now: number): void {
    for (const drop of this.bigDrops) {
      if (drop.falling) continue;
      if (now < drop.dropAt) {
        drop.label.setText(String(fuseSecondsLeft(BIG_CHEESE_WARNING_MS - (drop.dropAt - now), BIG_CHEESE_WARNING_MS)));
        drop.cheese.x = drop.x + Math.sin(now / 30) * 3; // wobble on the ceiling
        continue;
      }
      // DROP!
      drop.falling = true;
      drop.label.setText('');
      drop.cheese.x = drop.x;
      this.tweens.add({
        targets: drop.cheese,
        y: drop.floorY - 30,
        duration: 250,
        ease: 'Quad.In',
        onComplete: () => this.explodeBigDrop(drop),
      });
    }
  }

  private explodeBigDrop(drop: BigDrop): void {
    this.removeBigDrop(drop);
    const spot = { x: drop.x, y: drop.floorY - 30 };
    const boom = this.add.text(spot.x, spot.y, '💥', { fontSize: '96px' }).setOrigin(0.5).setDepth(5);
    this.tweens.add({ targets: boom, scale: 3, alpha: 0, duration: 500, onComplete: () => boom.destroy() });
    this.shake(350, 0.025);

    // It can hit the mouse too! (The mouse is big, so it reaches a bit further.)
    if (this.boss && bigCheeseHits(spot, this.boss.sprite, 40)) this.hurtBoss();
    if (bigCheeseHits(spot, this.player)) this.splat();
  }

  private removeBigDrop(drop: BigDrop): void {
    for (const thing of [drop.cheese, drop.warning, drop.label]) {
      this.tweens.killTweensOf(thing);
      thing.destroy();
    }
    this.bigDrops = this.bigDrops.filter((d) => d !== drop);
  }

  private clearBigDrops(): void {
    for (const drop of [...this.bigDrops]) this.removeBigDrop(drop);
  }

  /** Shake the screen, unless it's turned off in the settings. */
  private shake(duration: number, strength: number): void {
    if (getSettings().screenShake) this.cameras.main.shake(duration, strength);
  }

  private onResize(): void {
    this.fitCamera();
    this.hudText.setPosition(this.scale.width - 16, 16);
    // Smaller words on narrow screens (like an upright phone), so it all fits.
    this.hudText.setFontSize(this.scale.width < 600 ? 13 : 20);
    this.phoneButtons?.layout();
  }

  /** Draws a box and gives it a solid physics body. */
  private makeBox(box: Box, color: number): Phaser.GameObjects.Rectangle {
    // Rectangles are placed by their middle, so add half the size.
    return this.add.rectangle(box.x + box.w / 2, box.y + box.h / 2, box.w, box.h, color);
  }

  /** Make the camera show the course, with sky above it on tall screens. */
  private fitCamera(): void {
    const viewHeight = Math.max(this.scale.height, WORLD_HEIGHT);
    this.cameras.main.setBounds(0, WORLD_HEIGHT - viewHeight, this.level.width, viewHeight);
  }

  /** Ouch! Back to the start (or the boss arena, if you got that far). */
  private splat(): void {
    if (this.finished) return;
    this.splats += 1;
    this.makePuddle();
    (this.player.body as Phaser.Physics.Arcade.Body).reset(this.respawn.x, this.respawn.y);
    this.shake(150, 0.01);
    this.spawnEnemies();
    this.clearBigDrops();
    this.boss?.reset();
  }

  /**
   * Leave a yellow cheese puddle where you splatted.
   * It stays until you finish the level (restarting the scene clears it).
   */
  private makePuddle(): void {
    const spot = puddleSpot(this.player.x, this.player.y, this.level);
    const puddle = this.add.ellipse(spot.x, spot.y - 2, 56, 14, 0xfacc15);
    // Splash outwards from thin to wide.
    puddle.setScale(0.2, 1);
    this.tweens.add({ targets: puddle, scaleX: 1, duration: 250, ease: 'Back.Out' });
  }

  /** Big level name in the middle of the screen that fades away. */
  private showLevelName(): void {
    this.showBanner(`Level ${this.levelIndex + 1}\n${this.level.name}`);

    // A reminder of the controls along the bottom, which fades away too.
    const help = this.add
      .text(this.scale.width / 2, this.scale.height - 24, '← → run    ↑ / Space jump    Shift / S / ↓ roll 🛞', {
        fontSize: '18px',
        color: '#ffffff',
        backgroundColor: '#000000aa',
        padding: { x: 12, y: 6 },
      })
      .setOrigin(0.5, 1)
      .setScrollFactor(0)
      .setDepth(10);
    this.tweens.add({ targets: help, alpha: 0, delay: 5000, duration: 1000, onComplete: () => help.destroy() });
  }

  /** Big words in the middle of the screen that fade away. */
  private showBanner(words: string): void {
    const title = this.add
      .text(this.scale.width / 2, this.scale.height / 3, words, {
        fontSize: '40px',
        color: '#ffffff',
        align: 'center',
        fontStyle: 'bold',
        stroke: '#000000',
        strokeThickness: 6,
      })
      .setOrigin(0.5)
      .setScrollFactor(0)
      .setDepth(10);
    this.tweens.add({ targets: title, alpha: 0, delay: 1500, duration: 800, onComplete: () => title.destroy() });
  }

  private win(): void {
    if (this.finished) return;
    this.finished = true;
    this.physics.pause();
    const levelMs = elapsedMs(this.time.now, this.startTime);
    const totalMs = this.totalMs + levelMs;
    const totalSplats = this.totalSplats + this.splats;
    const levelsBeaten = this.levelsBeaten + 1;
    const isLastLevel = this.levelIndex === LEVELS.length - 1;

    let words = `🧀 Level ${this.levelIndex + 1} done! 🧀\nTime: ${formatTime(levelMs)}   Splats: ${this.splats}`;
    if (isLastLevel) {
      // The end of the game: add up the final score!
      const score = calculateScore(levelsBeaten, totalMs, totalSplats);
      const beatThemAll = levelsBeaten === LEVELS.length;
      words =
        (beatThemAll ? `🧀 You beat all ${LEVELS.length} levels! 🧀\n\n` : `🧀 You beat the last level! 🧀\n\n`) +
        `Levels beaten (${levelsBeaten}):   +${score.levelPoints}\n` +
        `Speed bonus (${formatTime(totalMs)}):   +${score.timeBonus}\n` +
        `Splats (${totalSplats}):   -${score.splatPenalty}\n` +
        `━━━━━━━━━━━━━━━━\n` +
        `TOTAL SCORE: ${score.total}`;
    }
    const next = isLastLevel ? 'for the menu' : 'for the next level';
    const nextData = { level: this.levelIndex + 1, totalMs, totalSplats, levelsBeaten };
    // After the last level, go back to the menu. Otherwise, on to the next level!
    const goOn = () => (isLastLevel ? this.scene.start('MenuScene') : this.scene.restart(nextData));
    this.add
      .text(this.scale.width / 2, this.scale.height / 2, `${words}\n\nTap or press SPACE ${next}`, {
        fontSize: '28px',
        color: '#ffffff',
        align: 'center',
        backgroundColor: '#000000aa',
        padding: { x: 20, y: 16 },
      })
      .setOrigin(0.5)
      .setScrollFactor(0)
      .setDepth(10);

    // scene.restart() runs create() again, which also cleans up the puddles.
    // (A short wait so a held-down jump key doesn't restart right away.)
    this.time.delayedCall(500, () => {
      this.input.once('pointerdown', goOn);
      this.input.keyboard!.once('keydown-SPACE', goOn);
    });
  }
}
