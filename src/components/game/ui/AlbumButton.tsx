/**
 * WS-B — AlbumButton
 *
 * Persistent top-right button showing n/6 collected album cards.
 * Pulses gently when all 6 are collected.
 * Clicking opens the AlbumGrid modal.
 */
import React from 'react';
import { useGameStore } from '../../../stores/gameStore';
import { REUNION_COLLECTIBLES } from '../data/collectibles';

export interface AlbumButtonProps {
  onOpen: () => void;
}

const TOTAL = REUNION_COLLECTIBLES.length;

export const AlbumButton: React.FC<AlbumButtonProps> = ({ onOpen }) => {
  const collectedMemories = useGameStore((s) => s.collectedMemories);
  const count = collectedMemories.filter((id) =>
    REUNION_COLLECTIBLES.some((c) => c.id === id)
  ).length;
  const isComplete = count >= TOTAL;

  return (
    <button
      type="button"
      onClick={onOpen}
      aria-label={`Photo Album: ${count} of ${TOTAL} collected`}
      className={[
        'flex items-center gap-1.5 rounded-xl border-2 border-amber-400 bg-amber-50/90',
        'px-3 py-2 text-sm font-bold text-amber-900 shadow-md backdrop-blur-sm',
        'focus:outline-none focus-visible:ring-2 focus-visible:ring-amber-500',
        'transition-all hover:bg-amber-100',
        isComplete ? 'animate-pulse' : '',
      ]
        .filter(Boolean)
        .join(' ')}
    >
      {/* Album icon */}
      <svg
        aria-hidden="true"
        className="w-5 h-5 text-amber-600"
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth={2}
        strokeLinecap="round"
        strokeLinejoin="round"
      >
        <rect x="3" y="3" width="18" height="18" rx="2" />
        <path d="M3 9h18M9 21V9" />
      </svg>

      <span aria-hidden="true">
        {count}/{TOTAL}
      </span>
    </button>
  );
};
