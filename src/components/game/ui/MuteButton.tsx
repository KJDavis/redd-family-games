/**
 * WS-D — MuteButton
 *
 * Small toggle next to the AlbumButton. Flips the persisted `audioMuted`
 * flag in the game store. Icon swaps between speaker-on and speaker-off.
 */
import React from 'react';
import { useGameStore } from '../../../stores/gameStore';

export const MuteButton: React.FC = () => {
  const audioMuted = useGameStore((s) => s.audioMuted);
  const setAudioMuted = useGameStore((s) => s.setAudioMuted);

  const handleToggle = () => {
    setAudioMuted(!audioMuted);
  };

  return (
    <button
      type="button"
      onClick={handleToggle}
      aria-label={audioMuted ? 'Unmute sound' : 'Mute sound'}
      aria-pressed={audioMuted}
      data-testid="mute-button"
      className={[
        'flex items-center justify-center rounded-xl border-2 border-amber-400 bg-amber-50/90',
        'h-10 w-10 text-amber-900 shadow-md backdrop-blur-sm',
        'focus:outline-none focus-visible:ring-2 focus-visible:ring-amber-500',
        'transition-all hover:bg-amber-100',
      ].join(' ')}
    >
      {audioMuted ? (
        <svg
          aria-hidden="true"
          data-testid="mute-icon-off"
          className="w-5 h-5 text-amber-700"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth={2}
          strokeLinecap="round"
          strokeLinejoin="round"
        >
          <polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5" />
          <line x1="23" y1="9" x2="17" y2="15" />
          <line x1="17" y1="9" x2="23" y2="15" />
        </svg>
      ) : (
        <svg
          aria-hidden="true"
          data-testid="mute-icon-on"
          className="w-5 h-5 text-amber-700"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth={2}
          strokeLinecap="round"
          strokeLinejoin="round"
        >
          <polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5" />
          <path d="M15.54 8.46a5 5 0 0 1 0 7.07" />
          <path d="M19.07 4.93a10 10 0 0 1 0 14.14" />
        </svg>
      )}
    </button>
  );
};
