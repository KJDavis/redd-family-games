import Phaser from 'phaser';
import { LEVELS } from './levels';
import { makeTitle, redrawOnResize, stackButtons } from './ui';

/** Pick any level to play. */
export class LevelsScene extends Phaser.Scene {
  constructor() {
    super('LevelsScene');
  }

  create(): void {
    this.cameras.main.setBackgroundColor('#7dd3fc');
    redrawOnResize(this);

    const top = makeTitle(this, '🗺️ Levels');

    // One button for each level. If you add a level to levels.ts, it shows up here too!
    const levelButtons = LEVELS.map((level, i) => ({
      label: `${i + 1}. ${level.name}${level.boss ? ' 🐁' : ''}`,
      onClick: () => this.scene.start('PlayScene', { level: i }),
    }));
    stackButtons(this, top, [...levelButtons, { label: '← Back', onClick: () => this.scene.start('MenuScene') }], 360);

    this.input.keyboard!.once('keydown-ESC', () => this.scene.start('MenuScene'));
  }
}
