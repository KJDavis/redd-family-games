import Phaser from 'phaser';
import { makeButton, makeTitle, redrawOnResize } from './ui';

/** The first screen: the title and the Play / Levels / Settings buttons. */
export class MenuScene extends Phaser.Scene {
  constructor() {
    super('MenuScene');
  }

  create(): void {
    this.cameras.main.setBackgroundColor('#7dd3fc');
    redrawOnResize(this);
    const { width, height } = this.scale;

    makeTitle(this, '🧀 CHEESE 🧀', 64);
    this.add
      .text(width / 2, Math.max(60, height * 0.15) + 60, 'A parkour game. Get to the 🏁!', {
        fontSize: '22px',
        color: '#0f172a',
      })
      .setOrigin(0.5);

    // A cheese that bounces up and down, just for fun.
    const cheese = this.add.text(width / 2, height * 0.42, '🧀', { fontSize: '72px' }).setOrigin(0.5);
    this.tweens.add({ targets: cheese, y: cheese.y - 30, angle: 15, duration: 500, yoyo: true, repeat: -1, ease: 'Sine.InOut' });

    const top = height * 0.58;
    makeButton(this, width / 2, top, '▶  Play', () => this.scene.start('PlayScene', { level: 0 }));
    makeButton(this, width / 2, top + 80, '🗺️  Levels', () => this.scene.start('LevelsScene'));
    makeButton(this, width / 2, top + 160, '⚙️  Settings', () => this.scene.start('SettingsScene'));

    // Press Enter or Space to play right away.
    this.input.keyboard!.once('keydown-ENTER', () => this.scene.start('PlayScene', { level: 0 }));
    this.input.keyboard!.once('keydown-SPACE', () => this.scene.start('PlayScene', { level: 0 }));
  }
}
