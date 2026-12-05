/**
 * MottoBannerPuzzle — roberta-q1
 * "Our family motto — finish the words!" → "stays"
 *
 * Puzzle form: tap the missing word from 4 options.
 * Banner shows: "A family that prays together, ___ together."
 * Includes "Ask a Grown-up" side card.
 *
 * // TODO(puzzle-art): Replace placeholder banner with illustrated banner
 * // asset at public/game/puzzles/motto-banner.svg
 */
import React from 'react';
import { AskGrownUp } from './AskGrownUp';
import { usePuzzleAttempts } from './usePuzzleAttempts';
import type { PuzzleProps } from '../data/types';

const WORDS = [
  { id: 'stays', label: 'stays', correct: true },
  { id: 'plays', label: 'plays', correct: false },
  { id: 'laughs', label: 'laughs', correct: false },
  { id: 'grows', label: 'grows', correct: false },
] as const;

const ASK_GROWNUP_PROMPT =
  'Ask a grown-up: Do you know our family motto? It\'s been our guide for generations!';

export const MottoBannerPuzzle: React.FC<PuzzleProps> = ({ puzzleId, onSolved, onSkip }) => {
  const { wrongAttempts, solved, handleCorrect, handleWrong } = usePuzzleAttempts();

  const handleWordClick = (isCorrect: boolean) => {
    if (solved) return;
    if (isCorrect) {
      handleCorrect(puzzleId, onSolved);
    } else {
      handleWrong(puzzleId);
    }
  };

  return (
    <div className="flex flex-col gap-3 p-4">
      {/* Motto banner — placeholder, TODO(puzzle-art) */}
      <div className="rounded-xl bg-amber-100 border-2 border-amber-300 p-3 text-center">
        <p className="text-sm font-medium text-amber-900 leading-relaxed">
          "A family that <strong>prays together</strong>,
        </p>
        <p className="text-sm font-medium text-amber-900">
          <span className="inline-block px-3 py-0.5 mx-1 border-b-2 border-amber-500 text-amber-500">
            ___
          </span>
          together."
        </p>
        <p className="mt-1 text-xs text-amber-600">Tap the missing word!</p>
      </div>

      <AskGrownUp prompt={ASK_GROWNUP_PROMPT} />

      <div className="grid grid-cols-2 gap-3">
        {WORDS.map(({ id, label, correct }) => {
          const isShimmer = !solved && correct && wrongAttempts >= 2;
          const isCorrectSelected = solved && correct;
          return (
            <button
              key={id}
              type="button"
              data-word={id}
              aria-label={label}
              onClick={() => handleWordClick(correct)}
              disabled={solved}
              className={[
                'rounded-xl border-2 py-3 px-4 text-lg font-bold transition-all',
                'min-h-[56px] focus:outline-none focus-visible:ring-2 focus-visible:ring-amber-400',
                isShimmer
                  ? 'border-amber-400 bg-amber-100 text-amber-800 shimmer-hint glow hint'
                  : isCorrectSelected
                    ? 'border-green-500 bg-green-100 text-green-800 correct success selected'
                    : 'border-amber-200 bg-white text-amber-900 hover:bg-amber-50 hover:border-amber-400',
              ]
                .filter(Boolean)
                .join(' ')}
            >
              {label}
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
