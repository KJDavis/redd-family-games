import Phaser from 'phaser';
import { LEVELS } from './levels';
import { makeButton, makeTitle, redrawOnResize } from './ui';

/** Pick any level to play. */
export class LevelsScene extends Phaser.Scene {
  constructor() {
    super('LevelsScene');
  }

  create(): void {
    this.cameras.main.setBackgroundColor('#7dd3fc');
    redrawOnResize(this);
    const { width, height } = this.scale;

    makeTitle(this, '🗺️ Levels');

    // One button for each level. If you add a level to levels.ts, it shows up here too!
    const top = Math.max(150, height * 0.28);
    const gap = Math.min(70, (height - top - 100) / LEVELS.length);
    LEVELS.forEach((level, i) => {
      makeButton(
        this,
        width / 2,
        top + i * gap,
        `${i + 1}. ${level.name}${level.boss ? ' 🐁' : ''}`,
        () => this.scene.start('PlayScene', { level: i }),
        360,
      );
    });

    makeButton(this, width / 2, top + LEVELS.length * gap + 20, '← Back', () => this.scene.start('MenuScene'), 200);
    this.input.keyboard!.once('keydown-ESC', () => this.scene.start('MenuScene'));
  }
}
