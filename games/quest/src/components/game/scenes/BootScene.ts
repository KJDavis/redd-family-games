import Phaser from 'phaser';
import mapUrl from '../../../../assets/maps/reunion-grounds.json?url';
import tilesUrl from '../../../../assets/tilesets/outdoor-tiles.png';
import playerUrl from '../../../../assets/sprites/player.png';
import elder1Url from '../../../../assets/sprites/npc-elder-1.png';
import elder2Url from '../../../../assets/sprites/npc-elder-2.png';
import elder3Url from '../../../../assets/sprites/npc-elder-3.png';
import elder4Url from '../../../../assets/sprites/npc-elder-4.png';
import collectibleUrl from '../../../../assets/sprites/collectible.png';

/**
 * BootScene — loads all game assets and shows a heritage-themed loading bar.
 * Transitions to ReunionGroundsScene when loading is complete.
 */
export class BootScene extends Phaser.Scene {
  constructor() {
    super({ key: 'BootScene' });
  }

  preload(): void {
    this.createLoadingBar();

    // Tilemap
    this.load.tilemapTiledJSON('reunion-grounds', mapUrl);
    this.load.image('outdoor-tiles', tilesUrl);

    // Player spritesheet: 4 columns (frames per direction) × 4 rows (down, left, right, up)
    this.load.spritesheet('player', playerUrl, {
      frameWidth: 32,
      frameHeight: 32,
    });

    // NPC spritesheets (same layout as player, or single-frame)
    this.load.spritesheet('npc-elder-1', elder1Url, {
      frameWidth: 32,
      frameHeight: 32,
    });
    this.load.spritesheet('npc-elder-2', elder2Url, {
      frameWidth: 32,
      frameHeight: 32,
    });
    this.load.spritesheet('npc-elder-3', elder3Url, {
      frameWidth: 32,
      frameHeight: 32,
    });
    this.load.spritesheet('npc-elder-4', elder4Url, {
      frameWidth: 32,
      frameHeight: 32,
    });

    // Collectible sprite (small animated sprite)
    this.load.spritesheet('collectible', collectibleUrl, {
      frameWidth: 32,
      frameHeight: 32,
    });
  }

  create(): void {
    this.createPlayerAnimations();
    this.createCollectibleAnimations();
    this.scene.start('ReunionGroundsScene');
  }

  private createLoadingBar(): void {
    const { width, height } = this.cameras.main;
    const barWidth = width * 0.6;
    const barHeight = 20;
    const x = (width - barWidth) / 2;
    const y = height / 2;

    // Background bar
    const bgBar = this.add.graphics();
    bgBar.fillStyle(0xe8dcc8, 1);
    bgBar.fillRoundedRect(x, y, barWidth, barHeight, 4);

    // Progress bar
    const progressBar = this.add.graphics();

    // Title text
    this.add
      .text(width / 2, y - 40, 'Redd Reunion Quest', {
        fontFamily: 'Georgia, serif',
        fontSize: '24px',
        color: '#8b4513',
      })
      .setOrigin(0.5);

    // Subtitle
    this.add
      .text(width / 2, y + 40, 'Loading...', {
        fontFamily: 'Inter, sans-serif',
        fontSize: '14px',
        color: '#8b6914',
      })
      .setOrigin(0.5);

    this.load.on('progress', (value: number) => {
      progressBar.clear();
      progressBar.fillStyle(0xc87533, 1);
      progressBar.fillRoundedRect(x, y, barWidth * value, barHeight, 4);
    });

    this.load.on('complete', () => {
      bgBar.destroy();
      progressBar.destroy();
    });
  }

  private createPlayerAnimations(): void {
    // Walk animations: 4 frames per direction
    // Row 0: face down (frames 0-3)
    // Row 1: face left (frames 4-7)
    // Row 2: face right (frames 8-11)
    // Row 3: face up (frames 12-15)
    const directions = [
      { key: 'player-walk-down', start: 0, end: 3 },
      { key: 'player-walk-left', start: 4, end: 7 },
      { key: 'player-walk-right', start: 8, end: 11 },
      { key: 'player-walk-up', start: 12, end: 15 },
    ];

    for (const dir of directions) {
      this.anims.create({
        key: dir.key,
        frames: this.anims.generateFrameNumbers('player', {
          start: dir.start,
          end: dir.end,
        }),
        frameRate: 8,
        repeat: -1,
      });
    }

    // Idle frames (first frame of each direction)
    this.anims.create({ key: 'player-idle-down', frames: [{ key: 'player', frame: 0 }], frameRate: 1 });
    this.anims.create({ key: 'player-idle-left', frames: [{ key: 'player', frame: 4 }], frameRate: 1 });
    this.anims.create({ key: 'player-idle-right', frames: [{ key: 'player', frame: 8 }], frameRate: 1 });
    this.anims.create({ key: 'player-idle-up', frames: [{ key: 'player', frame: 12 }], frameRate: 1 });
  }

  private createCollectibleAnimations(): void {
    this.anims.create({
      key: 'collectible-glow',
      frames: this.anims.generateFrameNumbers('collectible', { start: 0, end: 3 }),
      frameRate: 6,
      repeat: -1,
    });
  }
}
