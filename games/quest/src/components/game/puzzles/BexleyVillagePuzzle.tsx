/**
 * BexleyVillagePuzzle — patience-q4
 * "Which town in Liberia did the Redds call home?" → Bexley
 *
 * Puzzle form: tap the right house in a 4-house illustrated village.
 * Houses have small name signs; "Bexley" is the correct one.
 * Includes "Ask a Grown-up" side card.
 *
 * // TODO(puzzle-art): Replace placeholder SVG houses with illustrated village
 * // asset at public/game/puzzles/bexley-village.svg
 */
import React from 'react';
import { AskGrownUp } from './AskGrownUp';
import { usePuzzleAttempts } from './usePuzzleAttempts';
import type { PuzzleProps } from '../data/types';

const HOUSES = [
  { id: 'monrovia', label: 'Monrovia', correct: false },
  { id: 'bexley', label: 'Bexley', correct: true },
  { id: 'buchanan', label: 'Buchanan', correct: false },
  { id: 'harper', label: 'Harper', correct: false },
] as const;

const PROMPT = 'Which house is in the town the Redds called home?';
const ASK_GROWNUP_PROMPT =
  'Ask a grown-up: Have you ever heard of Bexley, Liberia? It\'s where our family\'s roots are!';

// House icon as tiny SVG
const HouseIcon: React.FC<{ color: string }> = ({ color }) => (
  <svg viewBox="0 0 40 36" width="40" height="36" aria-hidden="true">
    <polygon points="20,2 38,18 2,18" fill={color} />
    <rect x="6" y="18" width="28" height="16" fill={color} opacity="0.85" />
    <rect x="14" y="22" width="12" height="12" fill="#fff" opacity="0.6" rx="1" />
  </svg>
);

export const BexleyVillagePuzzle: React.FC<PuzzleProps> = ({ puzzleId, onSolved, onSkip }) => {
  const { wrongAttempts, solved, handleCorrect, handleWrong } = usePuzzleAttempts();

  const handleHouseClick = (isCorrect: boolean) => {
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

      <AskGrownUp prompt={ASK_GROWNUP_PROMPT} />

      <div className="grid grid-cols-2 gap-4 mx-auto max-w-xs">
        {HOUSES.map(({ id, label, correct }) => {
          const isShimmer = !solved && correct && wrongAttempts >= 2;
          const isCorrectSelected = solved && correct;
          const houseColor = isCorrectSelected
            ? '#22c55e'
            : isShimmer
              ? '#fde68a'
              : '#fca5a5';
          return (
            <button
              key={id}
              type="button"
              data-house={id}
              aria-label={label}
              onClick={() => handleHouseClick(correct)}
              disabled={solved}
              className={[
                'flex flex-col items-center gap-1 rounded-xl border-2 p-3',
                'min-h-[88px] min-w-[88px] transition-all',
                'focus:outline-none focus-visible:ring-2 focus-visible:ring-amber-400',
                isShimmer
                  ? 'border-amber-400 bg-amber-50 shimmer-hint glow hint'
                  : isCorrectSelected
                    ? 'border-green-500 bg-green-50 correct success selected'
                    : 'border-red-200 bg-red-50 hover:border-red-400',
              ]
                .filter(Boolean)
                .join(' ')}
            >
              <HouseIcon color={houseColor} />
              <span className="text-xs font-semibold text-amber-900">{label}</span>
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
