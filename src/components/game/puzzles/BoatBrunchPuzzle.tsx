/**
 * BoatBrunchPuzzle — kj-q4
 * "What's the brand-new thing at the 2026 reunion?" → Boat ride brunch
 *
 * Puzzle form: tap the boat icon among 4 illustrated event icons.
 * Icons: boat (correct), basketball, tent, microphone.
 *
 * // TODO(puzzle-art): Replace placeholder SVG icons with illustrated PNGs at
 * // public/game/puzzles/events-{boat,basketball,tent,microphone}.svg
 */
import React from 'react';
import { usePuzzleAttempts } from './usePuzzleAttempts';
import type { PuzzleProps } from '../data/types';

const EVENTS = [
  {
    id: 'boat',
    label: 'Boat ride brunch',
    correct: true,
    icon: (
      // Simple SVG boat
      <svg viewBox="0 0 48 36" width="48" height="36" aria-hidden="true">
        <path d="M4 24 L44 24 L38 32 L10 32 Z" fill="#3b82f6" />
        <path d="M20 8 L20 24" stroke="#92400e" strokeWidth="2.5" />
        <path d="M20 8 L36 18 L20 22 Z" fill="#ef4444" />
      </svg>
    ),
  },
  {
    id: 'basketball',
    label: 'Basketball tournament',
    correct: false,
    icon: (
      <svg viewBox="0 0 40 40" width="40" height="40" aria-hidden="true">
        <circle cx="20" cy="20" r="18" fill="#f97316" />
        <path d="M2 20 Q20 6 38 20" fill="none" stroke="#000" strokeWidth="1.5" />
        <path d="M2 20 Q20 34 38 20" fill="none" stroke="#000" strokeWidth="1.5" />
        <line x1="20" y1="2" x2="20" y2="38" stroke="#000" strokeWidth="1.5" />
      </svg>
    ),
  },
  {
    id: 'tent',
    label: 'Camping trip',
    correct: false,
    icon: (
      <svg viewBox="0 0 48 40" width="48" height="40" aria-hidden="true">
        <polygon points="24,4 2,36 46,36" fill="#10b981" stroke="#065f46" strokeWidth="2" />
        <polygon points="24,12 14,36 34,36" fill="#6ee7b7" />
      </svg>
    ),
  },
  {
    id: 'microphone',
    label: 'Talent show',
    correct: false,
    icon: (
      <svg viewBox="0 0 32 48" width="32" height="48" aria-hidden="true">
        <rect x="10" y="2" width="12" height="22" rx="6" fill="#a855f7" />
        <path d="M6 20 Q6 32 16 32 Q26 32 26 20" fill="none" stroke="#7c3aed" strokeWidth="2.5" />
        <line x1="16" y1="32" x2="16" y2="44" stroke="#7c3aed" strokeWidth="2.5" />
        <line x1="10" y1="44" x2="22" y2="44" stroke="#7c3aed" strokeWidth="2.5" />
      </svg>
    ),
  },
] as const;

const PROMPT = 'What brand-new thing is happening at the 2026 reunion? Tap it!';

export const BoatBrunchPuzzle: React.FC<PuzzleProps> = ({ puzzleId, onSolved, onSkip }) => {
  const { wrongAttempts, solved, handleCorrect, handleWrong } = usePuzzleAttempts();

  const handleEventClick = (isCorrect: boolean) => {
    if (solved) return;
    if (isCorrect) {
      handleCorrect(puzzleId, onSolved);
    } else {
      handleWrong(puzzleId);
    }
  };

  return (
    <div className="flex flex-col gap-3 p-4">
      <p className="text-center font-semibold text-base text-amber-900">{PROMPT}</p>

      <div className="grid grid-cols-2 gap-4 mx-auto max-w-xs">
        {EVENTS.map(({ id, label, correct, icon }) => {
          const isShimmer = !solved && correct && wrongAttempts >= 2;
          const isCorrectSelected = solved && correct;
          return (
            <button
              key={id}
              type="button"
              data-event={id}
              aria-label={label}
              onClick={() => handleEventClick(correct)}
              disabled={solved}
              className={[
                'flex flex-col items-center gap-2 rounded-2xl border-2 p-4',
                'min-h-[88px] min-w-[88px] transition-all',
                'focus:outline-none focus-visible:ring-2 focus-visible:ring-amber-400',
                isShimmer
                  ? 'border-amber-400 bg-amber-50 shimmer-hint glow hint'
                  : isCorrectSelected
                    ? 'border-green-500 bg-green-50 correct success selected'
                    : 'border-amber-200 bg-white hover:border-amber-400 hover:bg-amber-50',
              ]
                .filter(Boolean)
                .join(' ')}
            >
              {icon}
              <span className="text-xs font-medium text-amber-800 text-center leading-tight">
                {label}
              </span>
            </button>
          );
        })}
      </div>

      <button
        type="button"
        onClick={onSkip}
        className="mt-1 text-xs text-amber-600 underline self-center focus:outline-none focus-visible:ring-2 focus-visible:ring-amber-400"
        aria-label="Skip this puzzle"
      >
        Skip
      </button>
    </div>
  );
};
