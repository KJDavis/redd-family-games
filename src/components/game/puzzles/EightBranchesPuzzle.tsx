/**
 * EightBranchesPuzzle — patience-q3
 * "How many branches grew from our family tree?" → 8
 *
 * Puzzle form: tap the tree → 8 branches light up one-by-one → tap the
 * matching number tile (6, 7, or 8).
 *
 * // TODO(puzzle-art): Replace placeholder SVG tree with real illustrated
 * // tree asset at public/game/puzzles/family-tree.svg
 */
import React, { useState, useEffect } from 'react';
import { usePuzzleAttempts } from './usePuzzleAttempts';
import type { PuzzleProps } from '../data/types';

const CORRECT_COUNT = 8;
const NUMBER_OPTIONS = [6, 7, 8] as const;
const PROMPT = 'Tap the tree to count the branches, then pick the right number!';

export const EightBranchesPuzzle: React.FC<PuzzleProps> = ({ puzzleId, onSolved, onSkip }) => {
  const { wrongAttempts, solved, handleCorrect, handleWrong } = usePuzzleAttempts();
  const [treeClicked, setTreeClicked] = useState(false);
  const [litBranches, setLitBranches] = useState(0);

  // Animate branches lighting up after tree is tapped
  useEffect(() => {
    if (!treeClicked || litBranches >= CORRECT_COUNT) return;
    const timer = setTimeout(() => {
      setLitBranches((n) => n + 1);
    }, 150);
    return () => clearTimeout(timer);
  }, [treeClicked, litBranches]);

  const handleNumberClick = (n: number) => {
    if (solved || !treeClicked) return;
    if (n === CORRECT_COUNT) {
      handleCorrect(puzzleId, onSolved);
    } else {
      handleWrong(puzzleId);
    }
  };

  return (
    <div className="flex flex-col gap-3 p-4">
      <p className="text-center font-semibold text-base text-amber-900">{PROMPT}</p>

      {/* Placeholder SVG tree — TODO(puzzle-art) */}
      <div className="mx-auto">
        <button
          type="button"
          aria-label="Tap the tree"
          onClick={() => setTreeClicked(true)}
          disabled={treeClicked}
          className="focus:outline-none focus-visible:ring-2 focus-visible:ring-amber-400"
        >
          <svg viewBox="0 0 120 140" width="120" height="140" aria-hidden="true">
            {/* Trunk */}
            <rect x="50" y="90" width="20" height="45" fill="#92400e" rx="3" />
            {/* Tree crown */}
            <ellipse cx="60" cy="60" rx="50" ry="55" fill="#15803d" />
            {/* Branches (light up sequentially) */}
            {Array.from({ length: CORRECT_COUNT }).map((_, i) => {
              const angle = (i / CORRECT_COUNT) * Math.PI * 2 - Math.PI / 2;
              const r = 35;
              const x2 = 60 + Math.cos(angle) * r;
              const y2 = 60 + Math.sin(angle) * r;
              const lit = i < litBranches;
              return (
                <line
                  key={i}
                  x1="60"
                  y1="60"
                  x2={x2}
                  y2={y2}
                  stroke={lit ? '#fbbf24' : '#166534'}
                  strokeWidth={lit ? 3 : 2}
                  strokeLinecap="round"
                />
              );
            })}
          </svg>
        </button>
      </div>

      {/* Number tiles — appear after tree is tapped */}
      {treeClicked && (
        <div className="flex justify-center gap-4">
          {NUMBER_OPTIONS.map((n) => {
            const isCorrect = n === CORRECT_COUNT;
            const isShimmer = !solved && isCorrect && wrongAttempts >= 2;
            const isCorrectSelected = solved && isCorrect;
            return (
              <button
                key={n}
                type="button"
                data-number={n}
                aria-label={String(n)}
                onClick={() => handleNumberClick(n)}
                disabled={solved}
                className={[
                  'flex h-16 w-16 items-center justify-center rounded-2xl text-3xl font-bold',
                  'border-2 transition-all focus:outline-none focus-visible:ring-2 focus-visible:ring-amber-400',
                  'min-h-[44px] min-w-[44px]',
                  isShimmer
                    ? 'border-amber-400 bg-amber-100 shimmer-hint glow hint'
                    : isCorrectSelected
                      ? 'border-green-500 bg-green-100 text-green-800 correct success selected'
                      : 'border-amber-300 bg-white text-amber-900 hover:bg-amber-50',
                ]
                  .filter(Boolean)
                  .join(' ')}
              >
                {n}
              </button>
            );
          })}
        </div>
      )}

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
