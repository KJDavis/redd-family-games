import React, { useCallback, useState } from 'react';
import { RotateCcw } from 'lucide-react';
import { useGameStore } from '../../../stores/gameStore';
import { REUNION_COLLECTIBLES } from '../data/collectibles';
import { REUNION_ZONES } from '../data/zones';

interface ScoreDisplayProps {
  onReset?: () => void;
}

/**
 * Fixed HUD in the top-right of the game area showing score,
 * collected memories count, and a reset button.
 */
export const ScoreDisplay: React.FC<ScoreDisplayProps> = ({ onReset }) => {
  const score = useGameStore((s) => s.score);
  const collectedCount = useGameStore((s) => s.collectedMemories.length);
  const zonesDiscovered = useGameStore((s) => s.discoveredZones.length);
  const totalMemories = REUNION_COLLECTIBLES.length;
  const totalZones = REUNION_ZONES.length;
  const [confirming, setConfirming] = useState(false);

  const handleReset = useCallback(() => {
    if (!confirming) {
      setConfirming(true);
      return;
    }
    onReset?.();
    setConfirming(false);
  }, [confirming, onReset]);

  const handleCancel = useCallback(() => {
    setConfirming(false);
  }, []);

  return (
    <div className="absolute top-3 right-3 z-10 rounded-lg border border-border bg-surface-1/90 px-4 py-2 shadow-md backdrop-blur-sm">
      <div className="flex items-center gap-4 text-sm">
        <div>
          <span className="text-text-tertiary">Score: </span>
          <span className="font-semibold text-brand">{score}</span>
        </div>
        <div className="h-4 w-px bg-border" />
        <div>
          <span className="text-text-tertiary">Zones: </span>
          <span className="font-semibold text-brand">
            {zonesDiscovered}/{totalZones}
          </span>
        </div>
        <div className="h-4 w-px bg-border" />
        <div>
          <span className="text-text-tertiary">Memories: </span>
          <span className="font-semibold text-accent-warm">
            {collectedCount}/{totalMemories}
          </span>
        </div>
        <div className="h-4 w-px bg-border" />
        {confirming ? (
          <div className="flex items-center gap-2">
            <span className="text-xs text-text-tertiary">Reset?</span>
            <button
              onClick={handleReset}
              className="text-xs font-medium text-red-500 hover:text-red-400 transition-colors"
            >
              Yes
            </button>
            <button
              onClick={handleCancel}
              className="text-xs font-medium text-text-secondary hover:text-text-primary transition-colors"
            >
              No
            </button>
          </div>
        ) : (
          <button
            onClick={handleReset}
            className="text-text-tertiary hover:text-text-primary transition-colors"
            aria-label="Reset game"
            title="Start over"
          >
            <RotateCcw className="w-3.5 h-3.5" />
          </button>
        )}
      </div>
    </div>
  );
};
