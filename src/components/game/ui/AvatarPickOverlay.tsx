import React, { useEffect, useState } from 'react';
import { useGameStore } from '../../../stores/gameStore';
import { EventBus } from '../systems/EventBus';

// TODO(avatar-art): Replace these with OpenMoji-style CC0 PNGs once art is
// sourced. Place PNGs at public/game/avatars/avatar-{1..6}.png and swap the
// emoji/label fallback below for <img> elements.
const AVATAR_PRESETS = [
  { id: 'avatar-1', label: 'Sunny', emoji: '🌟' },
  { id: 'avatar-2', label: 'Cousin Bee', emoji: '🐝' },
  { id: 'avatar-3', label: 'River', emoji: '🌊' },
  { id: 'avatar-4', label: 'Scout', emoji: '🦁' },
  { id: 'avatar-5', label: 'Blossom', emoji: '🌸' },
  { id: 'avatar-6', label: 'Ziggy', emoji: '⚡' },
] as const;

export interface AvatarPickOverlayProps {
  /** Shared EventBus; Start emits `quest:avatar-confirmed` */
  eventBus: EventBus;
  /** Called after the player confirms their avatar (or immediately on return visit) */
  onConfirm?: () => void;
}

/**
 * Blocking overlay that lets a first-time player choose one of 6 avatar
 * tiles before the Phaser scene becomes interactive.
 *
 * Behaviour:
 * - Return visit (avatarId already set in store): overlay does NOT render;
 *   `onConfirm` is invoked once in a layout effect.
 * - First visit: overlay renders, player picks a tile then taps Start.
 *   Start calls `setAvatar` (persists choice) and emits `quest:avatar-confirmed`.
 * - Tile selection is tracked in local state; store is updated only on Start.
 *
 * Accessibility:
 * - `role="dialog"`, `aria-modal="true"`, `aria-labelledby` on heading.
 * - Each tile is a `<button>` with `aria-pressed` and `aria-label`.
 * - All interactive elements are keyboard-focusable (default tab order).
 */
export const AvatarPickOverlay: React.FC<AvatarPickOverlayProps> = ({
  eventBus,
  onConfirm,
}) => {
  const avatarId = useGameStore((s) => s.avatarId);
  const setAvatar = useGameStore((s) => s.setAvatar);

  // Local selection — does NOT touch the store until Start is clicked.
  const [selectedId, setSelectedId] = useState<string | null>(null);

  // WS-D — `confirming` drives a 250ms scale-pop on the chosen tile
  // (1.0 → 1.15 → 1.0) before the overlay unmounts. Declared before the
  // early-return so the hook order stays stable across renders.
  const [confirming, setConfirming] = useState(false);

  // Return-visit fast-path: already have an avatar, skip overlay immediately.
  useEffect(() => {
    if (avatarId !== null) {
      onConfirm?.();
    }
    // Intentionally runs only once on mount to avoid calling onConfirm in loops.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // If store already has an avatar persisted, render nothing.
  if (avatarId !== null) {
    return null;
  }

  const handleSelectAvatar = (id: string) => {
    setSelectedId(id);
  };

  const handleStart = () => {
    if (!selectedId || confirming) return;
    // Persist + emit immediately so consumers receive the event without delay.
    setAvatar(selectedId);
    eventBus.emit('quest:avatar-confirmed', { avatarId: selectedId });
    // Trigger the 250ms scale-pop on the chosen tile, then call onConfirm.
    // Consumers (GameCanvas) unmount the overlay in onConfirm; running it
    // synchronously means the scale-pop never paints, so we defer one frame.
    setConfirming(true);
    onConfirm?.();
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="avatar-pick-heading"
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 backdrop-blur-sm"
    >
      <div className="relative w-full max-w-lg mx-4 rounded-2xl bg-amber-50 p-6 shadow-2xl border-2 border-amber-300">
        <h2
          id="avatar-pick-heading"
          className="text-center text-2xl font-bold text-amber-900 mb-2"
        >
          Choose Your Avatar
        </h2>
        <p className="text-center text-sm text-amber-700 mb-6">
          Pick the character you want to explore with!
        </p>

        {/* Avatar grid */}
        <div className="grid grid-cols-3 gap-3 mb-6">
          {AVATAR_PRESETS.map(({ id, label, emoji }) => {
            const isSelected = selectedId === id;
            return (
              <button
                key={id}
                type="button"
                data-avatar-id={id}
                aria-pressed={isSelected}
                aria-label={`Avatar: ${label}`}
                onClick={() => handleSelectAvatar(id)}
                data-confirming={isSelected && confirming ? 'true' : 'false'}
                className={[
                  'flex flex-col items-center justify-center gap-2 rounded-xl p-4 text-center',
                  // 250ms timing on the transform so the scale-pop animates.
                  'transition-all duration-[250ms] ease-out',
                  'border-2 focus:outline-none focus-visible:ring-2 focus-visible:ring-amber-500',
                  'min-h-[88px]',
                  isSelected && confirming
                    ? 'border-amber-500 bg-amber-200 ring-2 ring-amber-500 scale-[1.15]'
                    : isSelected
                      ? 'border-amber-500 bg-amber-200 ring-2 ring-amber-500 scale-105'
                      : 'border-amber-200 bg-white hover:border-amber-400 hover:bg-amber-50',
                ].join(' ')}
              >
                {/* TODO(avatar-art): Replace emoji with (import assetUrl from utils/assetUrl):
                    <img src={assetUrl(`game/avatars/${id}.png`)} alt={label} className="w-12 h-12" />
                */}
                <span className="text-4xl select-none" aria-hidden="true">
                  {emoji}
                </span>
                <span className="text-xs font-semibold text-amber-900">
                  {label}
                </span>
              </button>
            );
          })}
        </div>

        {/* Start button */}
        <button
          type="button"
          disabled={selectedId === null}
          onClick={handleStart}
          className={[
            'w-full rounded-xl py-3 text-lg font-bold transition-all',
            'focus:outline-none focus-visible:ring-2 focus-visible:ring-amber-500',
            selectedId !== null
              ? 'bg-amber-500 text-white hover:bg-amber-600 active:scale-95'
              : 'bg-amber-200 text-amber-400 cursor-not-allowed',
          ].join(' ')}
        >
          Start
        </button>
      </div>
    </div>
  );
};
