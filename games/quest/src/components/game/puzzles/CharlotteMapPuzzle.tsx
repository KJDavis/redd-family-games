/**
 * CharlotteMapPuzzle — kj-q3
 * "Where is the 2026 family reunion?" → Charlotte, NC
 *
 * Puzzle form: tap Charlotte on a small US map with 4–5 city pins.
 *
 * // TODO(puzzle-art): Replace placeholder SVG with illustrated US map at
 * // public/game/puzzles/us-map.svg
 */
import React from 'react';
import { usePuzzleAttempts } from './usePuzzleAttempts';
import type { PuzzleProps } from '../data/types';

/** Approximate SVG positions (viewBox 0 0 300 200) */
const CITIES = [
  { id: 'charlotte', label: 'Charlotte, NC', x: 195, y: 100, correct: true },
  { id: 'atlanta', label: 'Atlanta, GA', x: 190, y: 125, correct: false },
  { id: 'philadelphia', label: 'Philadelphia, PA', x: 225, y: 75, correct: false },
  { id: 'houston', label: 'Houston, TX', x: 140, y: 140, correct: false },
  { id: 'chicago', label: 'Chicago, IL', x: 180, y: 70, correct: false },
] as const;

const PROMPT = 'Where is the 2026 family reunion? Tap the right city!';

export const CharlotteMapPuzzle: React.FC<PuzzleProps> = ({ puzzleId, onSolved, onSkip }) => {
  const { wrongAttempts, solved, handleCorrect, handleWrong } = usePuzzleAttempts();

  const handleCityClick = (isCorrect: boolean) => {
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

      {/* SVG placeholder US map — TODO(puzzle-art) */}
      <div className="relative mx-auto" style={{ width: 280, height: 185 }}>
        <svg viewBox="0 0 300 200" className="w-full h-full" aria-label="US map" role="img">
          {/* Map background */}
          <rect x="0" y="0" width="300" height="200" fill="#dbeafe" rx="8" />
          {/* Rough US shape placeholder */}
          <polygon
            points="30,60 270,50 280,80 270,140 240,160 120,165 60,155 30,120 20,90"
            fill="#bfdbfe"
            stroke="#93c5fd"
            strokeWidth="2"
          />
          {/* City pins */}
          {CITIES.map(({ id, label, x, y, correct }) => {
            const isShimmer = !solved && correct && wrongAttempts >= 2;
            const isCorrectSelected = solved && correct;
            return (
              <g key={id}>
                <circle
                  cx={x}
                  cy={y}
                  r={8}
                  fill={isCorrectSelected ? '#22c55e' : isShimmer ? '#fbbf24' : '#ef4444'}
                  stroke="#fff"
                  strokeWidth="2"
                />
                <text
                  x={x + 10}
                  y={y + 4}
                  fontSize="8"
                  fill="#1e3a5f"
                  pointerEvents="none"
                >
                  {label.split(',')[0]}
                </text>
              </g>
            );
          })}
        </svg>

        {/* Accessible overlay buttons on city pins */}
        {CITIES.map(({ id, label, x, y, correct }) => {
          const isShimmer = !solved && correct && wrongAttempts >= 2;
          const isCorrectSelected = solved && correct;
          // Approximate % positions in SVG coordinate space scaled to container
          const leftPct = ((x - 12) / 300) * 100;
          const topPct = ((y - 12) / 200) * 100;
          return (
            <button
              key={id}
              type="button"
              data-city={id}
              aria-label={label}
              onClick={() => handleCityClick(correct)}
              disabled={solved}
              style={{
                position: 'absolute',
                left: `${leftPct}%`,
                top: `${topPct}%`,
                width: 44,
                height: 44,
              }}
              className={[
                'rounded-full focus:outline-none focus-visible:ring-2 focus-visible:ring-amber-400',
                isShimmer ? 'shimmer-hint glow hint' : '',
                isCorrectSelected ? 'correct success selected' : '',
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
