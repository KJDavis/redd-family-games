/**
 * LiberiaMapPuzzle — patience-q1
 * "Where did our family sail to a long, long time ago?" → Liberia
 *
 * Puzzle form: tap the correct country on a small West Africa map (SVG shapes).
 * Includes "Ask a Grown-up" side card.
 *
 * // TODO(puzzle-art): Replace SVG placeholder rectangles with real illustrated
 * // country outlines in public/game/puzzles/liberia-map.svg
 */
import React from 'react';
import { AskGrownUp } from './AskGrownUp';
import { usePuzzleAttempts } from './usePuzzleAttempts';
import type { PuzzleProps } from '../data/types';

const COUNTRIES = [
  { id: 'sierra-leone', label: 'Sierra Leone', x: 10, y: 20, w: 60, h: 55, correct: false },
  { id: 'liberia', label: 'Liberia', x: 80, y: 55, w: 65, h: 60, correct: true },
  { id: 'guinea', label: 'Guinea', x: 75, y: 5, w: 80, h: 50, correct: false },
  { id: 'cote-divoire', label: "Côte d'Ivoire", x: 150, y: 40, w: 80, h: 65, correct: false },
] as const;

const PROMPT = 'Where did our family sail to a long, long time ago?';
const ASK_GROWNUP_PROMPT =
  'Ask a grown-up: Do you know anyone who was born in West Africa or Liberia?';

export const LiberiaMapPuzzle: React.FC<PuzzleProps> = ({ puzzleId, onSolved, onSkip }) => {
  const { wrongAttempts, solved, handleCorrect, handleWrong } = usePuzzleAttempts();

  const handleCountryClick = (isCorrect: boolean) => {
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

      {/* SVG placeholder map — TODO(puzzle-art) */}
      <div className="relative mx-auto" style={{ width: 240, height: 140 }}>
        <svg
          viewBox="0 0 240 140"
          className="w-full h-full"
          role="img"
          aria-label="West Africa map"
        >
          {/* Map background */}
          <rect x="0" y="0" width="240" height="140" fill="#d4e8b0" rx="6" />
          {/* Country shapes (placeholder rectangles) */}
          {COUNTRIES.map(({ id, label, x, y, w, h, correct }) => {
            const isShimmer = !solved && correct && wrongAttempts >= 2;
            const isCorrectSelected = solved && correct;
            return (
              <g key={id}>
                <rect
                  x={x}
                  y={y}
                  width={w}
                  height={h}
                  fill={isCorrectSelected ? '#22c55e' : '#86efac'}
                  stroke={isShimmer ? '#f59e0b' : '#4ade80'}
                  strokeWidth={isShimmer ? 3 : 1.5}
                  rx="4"
                  className={isShimmer ? 'shimmer-hint' : ''}
                />
                <text
                  x={x + w / 2}
                  y={y + h / 2 + 4}
                  textAnchor="middle"
                  fontSize="9"
                  fill="#166534"
                  pointerEvents="none"
                >
                  {label}
                </text>
              </g>
            );
          })}
        </svg>

        {/* Invisible overlay buttons for each country (accessible tap targets) */}
        {COUNTRIES.map(({ id, label, x, y, w, h, correct }) => {
          const isShimmer = !solved && correct && wrongAttempts >= 2;
          const isCorrectSelected = solved && correct;
          const pct = (v: number, total: number) => `${(v / total) * 100}%`;
          return (
            <button
              key={id}
              type="button"
              data-country={id}
              aria-label={label}
              onClick={() => handleCountryClick(correct)}
              disabled={solved}
              style={{
                position: 'absolute',
                left: pct(x, 240),
                top: pct(y, 140),
                width: pct(w, 240),
                height: pct(h, 140),
                minWidth: 44,
                minHeight: 44,
              }}
              className={[
                'rounded focus:outline-none focus-visible:ring-2 focus-visible:ring-amber-400',
                isShimmer ? 'shimmer-hint glow' : '',
                isCorrectSelected ? 'correct selected success' : '',
              ]
                .filter(Boolean)
                .join(' ')}
            />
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
