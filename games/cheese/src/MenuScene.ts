import Phaser from 'phaser';
import { isShortScreen, makeTitle, redrawOnResize, stackButtons } from './ui';

/** The first screen: the title and the Play / Levels / Settings buttons. */
export class MenuScene extends Phaser.Scene {
  constructor() {
    super('MenuScene');
  }

  create(): void {
    this.cameras.main.setBackgroundColor('#7dd3fc');
    redrawOnResize(this);
    const { width } = this.scale;
    const short = isShortScreen(this);

    let top = makeTitle(this, '🧀 CHEESE 🧀', 64);
    this.add
      .text(width / 2, top, 'A parkour game. Get to the 🏁!', { fontSize: short ? '16px' : '22px', color: '#0f172a' })
      .setOrigin(0.5, 0);
    top += short ? 28 : 40;

    // A cheese that bounces up and down, just for fun. (Skipped on short screens to save room.)
    if (!short) {
      const cheese = this.add.text(width / 2, top + 50, '🧀', { fontSize: '72px' }).setOrigin(0.5);
      this.tweens.add({ targets: cheese, y: cheese.y - 30, angle: 15, duration: 500, yoyo: true, repeat: -1, ease: 'Sine.InOut' });
      top += 120;
    }

    const play = () => this.scene.start('PlayScene', { level: 0 });
    stackButtons(this, top, [
      { label: '▶  Play', onClick: play },
      { label: '🗺️  Levels', onClick: () => this.scene.start('LevelsScene') },
      { label: '⚙️  Settings', onClick: () => this.scene.start('SettingsScene') },
    ]);

    // Press Enter or Space to play right away.
    this.input.keyboard!.once('keydown-ENTER', play);
    this.input.keyboard!.once('keydown-SPACE', play);
  }
}
