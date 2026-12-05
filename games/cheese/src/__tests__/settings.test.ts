import { describe, it, expect } from 'vitest';
import { DEFAULT_SETTINGS, nextPhoneButtons, parseSettings, shouldShowPhoneButtons } from '../settings';

describe('parseSettings', () => {
  it('uses the defaults when nothing is saved yet', () => {
    expect(parseSettings(null)).toEqual(DEFAULT_SETTINGS);
  });

  it('remembers saved settings', () => {
    const saved = JSON.stringify({ phoneButtons: 'off', showTimer: false, screenShake: false, device: 'phone' });
    expect(parseSettings(saved)).toEqual({ phoneButtons: 'off', showTimer: false, screenShake: false, device: 'phone' });
  });

  it('uses the defaults for broken or weird saved settings', () => {
    expect(parseSettings('this is not settings')).toEqual(DEFAULT_SETTINGS);
    expect(parseSettings(JSON.stringify({ phoneButtons: 'banana', showTimer: 'yes', device: 'toaster' }))).toEqual(
      DEFAULT_SETTINGS,
    );
  });
});

describe('phone buttons setting', () => {
  it('goes auto → on → off → auto', () => {
    expect(nextPhoneButtons('auto')).toBe('on');
    expect(nextPhoneButtons('on')).toBe('off');
    expect(nextPhoneButtons('off')).toBe('auto');
  });

  it('on "auto", only shows buttons on touch screens', () => {
    expect(shouldShowPhoneButtons('auto', true)).toBe(true);
    expect(shouldShowPhoneButtons('auto', false)).toBe(false);
  });

  it('"on" and "off" do what they say', () => {
    expect(shouldShowPhoneButtons('on', false)).toBe(true);
    expect(shouldShowPhoneButtons('off', true)).toBe(false);
  });
});
