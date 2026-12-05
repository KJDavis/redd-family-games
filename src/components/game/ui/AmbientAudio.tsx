/**
 * WS-D — AmbientAudio
 *
 * Subtle bird/breeze loop. Starts on the first user gesture (subscribes to
 * `pointerdown`/`keydown` once), fades to a quieter level while the album
 * grid is open, fades back on close. Pauses entirely while muted.
 *
 * Asset: `public/game/audio/ambient-loop.mp3` (CC0, OpenGameArt "Forest Ambience"
 * by Rick Hoppmann — see `ambient-loop.license.json` sidecar for attribution).
 */
import React, { useEffect, useRef } from 'react';
import { useGameStore } from '../../../stores/gameStore';
import { logger } from '../../../utils/logger';
import { assetUrl } from '../../../utils/assetUrl';

const AMBIENT_PATH = assetUrl('game/audio/ambient-loop.mp3');
const AMBIENT_DEFAULT_VOLUME = 0.15;
const AMBIENT_LOWERED_VOLUME = 0.05;

export interface AmbientAudioProps {
  /** When true (album grid open) the loop fades to a quieter level. */
  lowered: boolean;
}

export const AmbientAudio: React.FC<AmbientAudioProps> = ({ lowered }) => {
  const audioMuted = useGameStore((s) => s.audioMuted);
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const startedRef = useRef(false);

  // Lazy-create the audio element on mount, but do not autoplay.
  useEffect(() => {
    try {
      const audio = new Audio(AMBIENT_PATH);
      audio.loop = true;
      audio.volume = AMBIENT_DEFAULT_VOLUME;
      audio.preload = 'auto';
      audioRef.current = audio;
    } catch (err) {
      logger.warn('[AmbientAudio] failed to create audio element', err);
    }

    return () => {
      const audio = audioRef.current;
      if (audio) {
        audio.pause();
        audio.src = '';
      }
      audioRef.current = null;
      startedRef.current = false;
    };
  }, []);

  // First user gesture starts the loop.
  useEffect(() => {
    const start = () => {
      if (startedRef.current) return;
      const audio = audioRef.current;
      if (!audio) return;
      startedRef.current = true;
      // Skip when muted — but still mark started so we never auto-resume.
      if (audioMuted) return;
      const playPromise = audio.play();
      if (playPromise && typeof playPromise.catch === 'function') {
        playPromise.catch((err: unknown) => {
          logger.debug('[AmbientAudio] autoplay blocked:', err);
        });
      }
    };

    window.addEventListener('pointerdown', start, { once: true });
    window.addEventListener('keydown', start, { once: true });
    window.addEventListener('touchstart', start, { once: true });

    return () => {
      window.removeEventListener('pointerdown', start);
      window.removeEventListener('keydown', start);
      window.removeEventListener('touchstart', start);
    };
  }, [audioMuted]);

  // React to mute toggle.
  useEffect(() => {
    const audio = audioRef.current;
    if (!audio) return;
    if (audioMuted) {
      audio.pause();
    } else if (startedRef.current) {
      const playPromise = audio.play();
      if (playPromise && typeof playPromise.catch === 'function') {
        playPromise.catch(() => {
          /* fine — needs a fresh user gesture */
        });
      }
    }
  }, [audioMuted]);

  // React to `lowered` prop — adjust gain without restarting.
  useEffect(() => {
    const audio = audioRef.current;
    if (!audio) return;
    audio.volume = lowered ? AMBIENT_LOWERED_VOLUME : AMBIENT_DEFAULT_VOLUME;
  }, [lowered]);

  return null;
};
