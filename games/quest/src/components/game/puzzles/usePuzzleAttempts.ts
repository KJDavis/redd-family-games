/**
 * usePuzzleAttempts — shared hook for WS-C mini-puzzle wrong-attempt tracking.
 *
 * - Calls `recordPuzzleWrongAttempt` in the game store on each wrong tap.
 * - Returns `wrongAttempts` count so puzzle UI can conditionally show the
 *   hint shimmer after ≥2 wrong attempts.
 * - `solved` flag prevents additional interactions once a correct answer fires.
 */
import { useState, useCallback } from 'react';
import { useGameStore } from '../../../stores/gameStore';

export interface UsePuzzleAttemptsReturn {
  wrongAttempts: number;
  solved: boolean;
  handleCorrect: (puzzleId: string, onSolved: (id: string) => void, delayMs?: number) => void;
  handleWrong: (puzzleId: string) => void;
}

/**
 * @param delayMs - celebratory animation delay before calling onSolved (default 600ms)
 */
export function usePuzzleAttempts(): UsePuzzleAttemptsReturn {
  const [wrongAttempts, setWrongAttempts] = useState(0);
  const [solved, setSolved] = useState(false);
  const recordPuzzleWrongAttempt = useGameStore((s) => s.recordPuzzleWrongAttempt);

  const handleCorrect = useCallback(
    (puzzleId: string, onSolved: (id: string) => void, delayMs = 600) => {
      if (solved) return;
      setSolved(true);
      setTimeout(() => {
        onSolved(puzzleId);
      }, delayMs);
    },
    [solved]
  );

  const handleWrong = useCallback(
    (puzzleId: string) => {
      if (solved) return;
      recordPuzzleWrongAttempt(puzzleId);
      setWrongAttempts((n) => n + 1);
    },
    [solved, recordPuzzleWrongAttempt]
  );

  return { wrongAttempts, solved, handleCorrect, handleWrong };
}
