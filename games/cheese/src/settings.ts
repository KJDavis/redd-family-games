import type { Device } from './touchLayout';

/*
 * The player's settings, saved in the browser so they're remembered
 * next time. (Only on this device. Nothing gets sent anywhere.)
 */

/** auto = only show phone buttons on touch screens. */
export type PhoneButtons = 'auto' | 'on' | 'off';

export interface Settings {
  phoneButtons: PhoneButtons;
  showTimer: boolean;
  screenShake: boolean;
  /** Phone or iPad? null = we haven't asked yet. */
  device: Device | null;
}

export const DEFAULT_SETTINGS: Settings = {
  phoneButtons: 'auto',
  showTimer: true,
  screenShake: true,
  device: null,
};

/** The name we save the settings under in the browser. */
const STORAGE_KEY = 'cheese-settings';

/**
 * Turns saved text back into settings. If anything is missing or broken,
 * that setting just goes back to its default.
 */
export function parseSettings(text: string | null): Settings {
  let saved: Record<string, unknown> = {};
  try {
    const parsed: unknown = JSON.parse(text ?? '{}');
    if (parsed && typeof parsed === 'object') saved = parsed as Record<string, unknown>;
  } catch {
    // Broken text: use the defaults.
  }
  const phoneButtons = ['auto', 'on', 'off'].includes(saved['phoneButtons'] as string)
    ? (saved['phoneButtons'] as PhoneButtons)
    : DEFAULT_SETTINGS.phoneButtons;
  return {
    phoneButtons,
    showTimer: typeof saved['showTimer'] === 'boolean' ? saved['showTimer'] : DEFAULT_SETTINGS.showTimer,
    screenShake: typeof saved['screenShake'] === 'boolean' ? saved['screenShake'] : DEFAULT_SETTINGS.screenShake,
    device: saved['device'] === 'phone' || saved['device'] === 'tablet' ? saved['device'] : DEFAULT_SETTINGS.device,
  };
}

/** Tapping the phone buttons setting goes auto → on → off → auto. */
export function nextPhoneButtons(mode: PhoneButtons): PhoneButtons {
  if (mode === 'auto') return 'on';
  if (mode === 'on') return 'off';
  return 'auto';
}

export function shouldShowPhoneButtons(mode: PhoneButtons, isTouchScreen: boolean): boolean {
  if (mode === 'auto') return isTouchScreen;
  return mode === 'on';
}

let current: Settings | null = null;

/** The settings right now. */
export function getSettings(): Settings {
  if (!current) {
    let text: string | null = null;
    try {
      text = window.localStorage.getItem(STORAGE_KEY);
    } catch {
      // Some browsers block saving. That's OK, we'll use the defaults.
    }
    current = parseSettings(text);
  }
  return current;
}

/** Change some settings and save them. */
export function updateSettings(change: Partial<Settings>): Settings {
  current = { ...getSettings(), ...change };
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(current));
  } catch {
    // Couldn't save. The change still works until the page is closed.
  }
  return current;
}
