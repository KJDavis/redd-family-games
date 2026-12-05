/**
 * PuzzleHost — WS-C
 *
 * Listens to EventBus `puzzle:open` and mounts the corresponding puzzle
 * component inside the shared Modal. Emits `puzzle:solved` or `puzzle:skipped`
 * back on the EventBus when the puzzle resolves.
 *
 * Phaser input is paused while the Modal is open (handled by the caller — the
 * scene pauses on puzzle:open and resumes on puzzle:solved / puzzle:skipped).
 */
import React, { useState, useEffect, useCallback } from 'react';
import { Modal } from '../../ui/Modal';
import { EventBus } from '../systems/EventBus';
import { LiberiaMapPuzzle } from '../puzzles/LiberiaMapPuzzle';
import { EightBranchesPuzzle } from '../puzzles/EightBranchesPuzzle';
import { BexleyVillagePuzzle } from '../puzzles/BexleyVillagePuzzle';
import { MottoBannerPuzzle } from '../puzzles/MottoBannerPuzzle';
import { CharlotteMapPuzzle } from '../puzzles/CharlotteMapPuzzle';
import { BoatBrunchPuzzle } from '../puzzles/BoatBrunchPuzzle';
import { logger } from '../../../utils/logger';
import type { PuzzleProps } from '../data/types';

type PuzzleId =
  | 'patience-q1'
  | 'patience-q3'
  | 'patience-q4'
  | 'roberta-q1'
  | 'kj-q3'
  | 'kj-q4';

type PuzzleComponent = React.FC<PuzzleProps>;

const PUZZLE_REGISTRY: Record<PuzzleId, PuzzleComponent> = {
  'patience-q1': LiberiaMapPuzzle,
  'patience-q3': EightBranchesPuzzle,
  'patience-q4': BexleyVillagePuzzle,
  'roberta-q1': MottoBannerPuzzle,
  'kj-q3': CharlotteMapPuzzle,
  'kj-q4': BoatBrunchPuzzle,
};

const PUZZLE_TITLES: Record<PuzzleId, string> = {
  'patience-q1': 'Memory Puzzle',
  'patience-q3': 'Family Tree',
  'patience-q4': 'Village Map',
  'roberta-q1': 'Family Motto',
  'kj-q3': 'Reunion City',
  'kj-q4': '2026 Surprise',
};

export interface PuzzleHostProps {
  eventBus: EventBus;
}

export const PuzzleHost: React.FC<PuzzleHostProps> = ({ eventBus }) => {
  const [activePuzzleId, setActivePuzzleId] = useState<PuzzleId | null>(null);

  useEffect(() => {
    const handleOpen = (payload: unknown) => {
      const { puzzleId } = payload as { puzzleId: string };
      if (!(puzzleId in PUZZLE_REGISTRY)) {
        logger.warn(`[PuzzleHost] Unknown puzzleId: ${puzzleId}`);
        return;
      }
      setActivePuzzleId(puzzleId as PuzzleId);
    };

    eventBus.on('puzzle:open', handleOpen);
    return () => {
      eventBus.off('puzzle:open', handleOpen);
    };
  }, [eventBus]);

  const handleSolved = useCallback(
    (puzzleId: string) => {
      eventBus.emit('puzzle:solved', { puzzleId });
      setActivePuzzleId(null);
    },
    [eventBus]
  );

  const handleSkip = useCallback(() => {
    if (!activePuzzleId) return;
    eventBus.emit('puzzle:skipped', { puzzleId: activePuzzleId });
    setActivePuzzleId(null);
  }, [activePuzzleId, eventBus]);

  if (!activePuzzleId) return null;

  const PuzzleComponent = PUZZLE_REGISTRY[activePuzzleId];
  const title = PUZZLE_TITLES[activePuzzleId];

  return (
    <Modal
      isOpen={true}
      onClose={handleSkip}
      title={title}
      size="md"
      aria-labelledby="puzzle-title"
    >
      <PuzzleComponent
        puzzleId={activePuzzleId}
        onSolved={handleSolved}
        onSkip={handleSkip}
      />
    </Modal>
  );
};
