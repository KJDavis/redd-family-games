/**
 * WS-D — useSfx hook
 *
 * Lazy-loads HTMLAudioElements on first user interaction (handles the
 * iOS Safari autoplay block) and exposes a single `play(name)` API.
 *
 * - `audioMuted` is read from the Zustand `gameStore`; mute persists via
 *   the existing `setAudioMuted` action (do NOT re-implement persistence).
 * - `play()` is a no-op when muted, when the SFX name is unknown, or
 *   when the audio element has not yet been unlocked by a user gesture.
 * - First call to `play()` after a user gesture triggers a one-time
 *   "unlock" that primes every <audio> element by attempting to play
 *   then immediately pause — required for iOS Safari.
 *
 * Audio files live in `games/quest/assets/audio/` and are imported so Vite
 * bundles them. CC0 from
 * Kenney.nl (interface-sounds pack). Missing files fall back to a no-op
 * + a single debug log so the UI never throws.
 */
import { useCallback, useEffect, useMemo, useRef } from 'react';
import { useGameStore } from '../stores/gameStore';
import { logger } from '@shared/logger';
import footstepUrl from '../../assets/audio/footstep.ogg';
import frameApproachUrl from '../../assets/audio/frame-approach.ogg';
import puzzleCorrectUrl from '../../assets/audio/puzzle-correct.ogg';
import puzzleIncorrectUrl from '../../assets/audio/puzzle-incorrect.ogg';
import albumAddUrl from '../../assets/audio/album-add.ogg';
import albumUnlockFinalUrl from '../../assets/audio/album-unlock-final.ogg';
import avatarConfirmUrl from '../../assets/audio/avatar-confirm.ogg';

export type SfxName =
  | 'footstep'
  | 'frame-approach'
  | 'puzzle-correct'
  | 'puzzle-incorrect'
  | 'album-add'
  | 'album-unlock-final'
  | 'avatar-confirm';

const SFX_FILES: Readonly<Record<SfxName, string>> = {
  'footstep': footstepUrl,
  'frame-approach': frameApproachUrl,
  'puzzle-correct': puzzleCorrectUrl,
  'puzzle-incorrect': puzzleIncorrectUrl,
  'album-add': albumAddUrl,
  'album-unlock-final': albumUnlockFinalUrl,
  'avatar-confirm': avatarConfirmUrl,
};

/** Per-SFX gain. Footstep is quietest to avoid fatigue. */
const SFX_VOLUMES: Readonly<Record<SfxName, number>> = {
  'footstep': 0.25,
  'frame-approach': 0.4,
  'puzzle-correct': 0.55,
  'puzzle-incorrect': 0.4,
  'album-add': 0.5,
  'album-unlock-final': 0.7,
  'avatar-confirm': 0.45,
};

export interface UseSfxApi {
  /** Play a sound effect. No-op when muted or when name is unknown. */
  play: (name: SfxName) => void;
  /** Is audio currently muted (mirror of gameStore.audioMuted). */
  isMuted: boolean;
}

/**
 * Hook that returns a stable `play(name)` function plus the current mute state.
 *
 * Audio elements are created lazily on the FIRST `play()` call, then primed
 * by attempting to play+pause each one — this satisfies iOS Safari's
 * autoplay gate (which requires a user gesture before any audio decodes).
 */
export function useSfx(): UseSfxApi {
  const audioMuted = useGameStore((s) => s.audioMuted);
  // Refs persist the <audio> elements across renders without re-creating them.
  const audioRefs = useRef<Partial<Record<SfxName, HTMLAudioElement>>>({});
  const unlockedRef = useRef(false);
  // Latest `audioMuted` value, read inside `play()` without re-creating it.
  const audioMutedRef = useRef(audioMuted);
  audioMutedRef.current = audioMuted;

  const lazyLoad = useCallback((name: SfxName): HTMLAudioElement | null => {
    const existing = audioRefs.current[name];
    if (existing) return existing;

    const path = SFX_FILES[name];
    if (!path) return null;

    try {
      const audio = new Audio(path);
      audio.preload = 'auto';
      audio.volume = SFX_VOLUMES[name];
      audioRefs.current = {
        ...audioRefs.current,
        [name]: audio,
      };
      return audio;
    } catch (err) {
      logger.warn(`[useSfx] Failed to create Audio for "${name}":`, err);
      return null;
    }
  }, []);

  const unlock = useCallback(() => {
    if (unlockedRef.current) return;
    unlockedRef.current = true;
    // Prime each SFX so iOS Safari decodes them on this gesture.
    for (const name of Object.keys(SFX_FILES) as SfxName[]) {
      const audio = lazyLoad(name);
      if (!audio) continue;
      const previousVolume = audio.volume;
      audio.volume = 0;
      const playPromise = audio.play();
      if (playPromise && typeof playPromise.then === 'function') {
        playPromise
          .then(() => {
            audio.pause();
            audio.currentTime = 0;
            audio.volume = previousVolume;
          })
          .catch(() => {
            // Autoplay still blocked — restore volume so the next gesture works.
            audio.volume = previousVolume;
          });
      }
    }
  }, [lazyLoad]);

  const play = useCallback(
    (name: SfxName) => {
      if (audioMutedRef.current) return;
      if (!unlockedRef.current) {
        // First-ever play call: unlock everything, then play this one.
        unlock();
      }
      const audio = lazyLoad(name);
      if (!audio) return;
      try {
        // Restart from beginning so rapid repeats don't queue up.
        audio.currentTime = 0;
        const result = audio.play();
        if (result && typeof result.catch === 'function') {
          result.catch((err: unknown) => {
            // Autoplay blocked or other transient error — swallow but log once.
            logger.debug(`[useSfx] play("${name}") rejected:`, err);
          });
        }
      } catch (err) {
        logger.warn(`[useSfx] play("${name}") threw:`, err);
      }
    },
    [lazyLoad, unlock]
  );

  // Detach + free audio elements on unmount. Browser will GC them anyway,
  // but doing it explicitly avoids "audio kept playing" surprises in tests.
  useEffect(() => {
    const refs = audioRefs.current;
    return () => {
      for (const key of Object.keys(refs) as SfxName[]) {
        const audio = refs[key];
        if (audio) {
          audio.pause();
          audio.src = '';
        }
      }
      audioRefs.current = {};
      unlockedRef.current = false;
    };
  }, []);

  return useMemo<UseSfxApi>(
    () => ({ play, isMuted: audioMuted }),
    [play, audioMuted]
  );
}
