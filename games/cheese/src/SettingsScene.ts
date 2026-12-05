import Phaser from 'phaser';
import { getSettings, nextPhoneButtons, updateSettings, type PhoneButtons } from './settings';
import { makeTitle, redrawOnResize, stackButtons } from './ui';

const DEVICE_WORDS = { phone: 'Phone', tablet: 'iPad / Tablet' };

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
    const settings = getSettings();
    const onOff = (on: boolean) => (on ? 'ON' : 'OFF');

    const top = makeTitle(this, '⚙️ Settings');

    // Each button changes its setting, then restart() redraws the screen with the new words.
    const change = (newSettings: Parameters<typeof updateSettings>[0]) => {
      updateSettings(newSettings);
      this.scene.restart();
    };
    const deviceWords = settings.device ? DEVICE_WORDS[settings.device] : 'Ask me';
    stackButtons(
      this,
      top,
      [
        {
          label: `📱 Phone buttons: ${PHONE_BUTTON_WORDS[settings.phoneButtons]}`,
          onClick: () => change({ phoneButtons: nextPhoneButtons(settings.phoneButtons) }),
        },
        // Phone or iPad: switches between the two (controls are sized to fit).
        {
          label: `📲 Device: ${deviceWords}`,
          onClick: () => change({ device: settings.device === 'phone' ? 'tablet' : 'phone' }),
        },
        { label: `⏱️ Show timer: ${onOff(settings.showTimer)}`, onClick: () => change({ showTimer: !settings.showTimer }) },
        {
          label: `💥 Screen shake: ${onOff(settings.screenShake)}`,
          onClick: () => change({ screenShake: !settings.screenShake }),
        },
        { label: '← Back', onClick: () => this.scene.start('MenuScene') },
      ],
      440,
    );

    this.input.keyboard!.once('keydown-ESC', () => this.scene.start('MenuScene'));
  }
}
