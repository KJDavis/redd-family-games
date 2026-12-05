import Phaser from 'phaser';
import { getSettings, nextPhoneButtons, updateSettings, type PhoneButtons } from './settings';
import { makeButton, makeTitle, redrawOnResize } from './ui';

const PHONE_BUTTON_WORDS: Record<PhoneButtons, string> = {
  auto: 'Automatic',
  on: 'Always',
  off: 'Never',
};

/** Tap a setting to change it. Changes are saved right away. */
export class SettingsScene extends Phaser.Scene {
  constructor() {
    super('SettingsScene');
  }

  create(): void {
    this.cameras.main.setBackgroundColor('#7dd3fc');
    redrawOnResize(this);
    const { width, height } = this.scale;
    const settings = getSettings();
    const onOff = (on: boolean) => (on ? 'ON' : 'OFF');

    makeTitle(this, '⚙️ Settings');

    const top = Math.max(160, height * 0.32);
    // Each button changes its setting, then restart() redraws the screen with the new words.
    makeButton(this, width / 2, top, `📱 Phone buttons: ${PHONE_BUTTON_WORDS[settings.phoneButtons]}`, () => {
      updateSettings({ phoneButtons: nextPhoneButtons(settings.phoneButtons) });
      this.scene.restart();
    }, 440);
    makeButton(this, width / 2, top + 80, `⏱️ Show timer: ${onOff(settings.showTimer)}`, () => {
      updateSettings({ showTimer: !settings.showTimer });
      this.scene.restart();
    }, 440);
    makeButton(this, width / 2, top + 160, `💥 Screen shake: ${onOff(settings.screenShake)}`, () => {
      updateSettings({ screenShake: !settings.screenShake });
      this.scene.restart();
    }, 440);

    makeButton(this, width / 2, top + 260, '← Back', () => this.scene.start('MenuScene'), 200);
    this.input.keyboard!.once('keydown-ESC', () => this.scene.start('MenuScene'));
  }
}
