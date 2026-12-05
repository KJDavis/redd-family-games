/**
 * WS-B — AlbumGrid
 *
 * Modal content for the Photo Album. Shows 6 cards:
 * - Collected: illustrated answer + short caption (≤120 chars).
 * - Uncollected: silhouette + "?" with aria-label="Not yet collected".
 *
 * Uses the shared Modal component per CLAUDE.md requirements.
 * Completion state adds "Show your album!" CTA + Print/Screenshot hint.
 */
import React from 'react';
import { Modal } from '../../ui/Modal';
import { useGameStore } from '../../../stores/gameStore';
import { REUNION_COLLECTIBLES } from '../data/collectibles';
import type { PhotoFrameCollectible } from '../data/types';

export interface AlbumGridProps {
  isOpen: boolean;
  onClose: () => void;
}

const TOTAL = REUNION_COLLECTIBLES.length;

interface AlbumCardProps {
  collectible: PhotoFrameCollectible;
  isCollected: boolean;
}

const AlbumCard: React.FC<AlbumCardProps> = ({ collectible, isCollected }) => {
  if (!isCollected) {
    return (
      <div
        aria-label="Not yet collected"
        className="flex flex-col items-center justify-center rounded-xl border-2 border-dashed border-amber-200 bg-amber-50/50 p-4 min-h-[120px]"
      >
        <div className="text-3xl text-amber-300 select-none" aria-hidden="true">
          ?
        </div>
        <p className="mt-1 text-xs text-amber-300 font-medium">Undiscovered</p>
      </div>
    );
  }

  return (
    <div
      className="flex flex-col rounded-xl border-2 border-amber-300 bg-amber-50 p-3 min-h-[120px] shadow-sm"
    >
      {/* TODO(album-art): Replace placeholder with (import assetUrl from utils/assetUrl):
          <img src={assetUrl(`game/album/${collectible.artKey}.png`)} alt={collectible.title} className="w-full h-16 object-cover rounded-lg mb-2" />
      */}
      <div
        className="w-full h-14 rounded-lg bg-amber-200 mb-2 flex items-center justify-center"
        aria-hidden="true"
      >
        <span className="text-2xl">📷</span>
      </div>

      <p
        data-testid={`album-card-title-${collectible.id}`}
        className="text-xs font-bold text-amber-900 leading-tight mb-1"
      >
        {collectible.title}
      </p>

      <p
        data-testid={`album-card-caption-${collectible.id}`}
        className="text-xs text-amber-700 leading-snug"
      >
        {collectible.caption}
      </p>
    </div>
  );
};

export const AlbumGrid: React.FC<AlbumGridProps> = ({ isOpen, onClose }) => {
  const collectedMemories = useGameStore((s) => s.collectedMemories);
  const count = collectedMemories.filter((id) =>
    REUNION_COLLECTIBLES.some((c) => c.id === id)
  ).length;
  const isComplete = count >= TOTAL;

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title={`Photo Album — ${count}/${TOTAL}`}
      size="lg"
    >
      <div className="space-y-4">
        {isComplete && (
          <div className="rounded-xl bg-amber-100 border border-amber-300 p-3 text-center space-y-1">
            <p className="text-lg font-bold text-amber-900">Show your album!</p>
            <p className="text-sm text-amber-700">
              Print / Screenshot your completed album to share with your family!
            </p>
          </div>
        )}

        <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
          {REUNION_COLLECTIBLES.map((collectible) => {
            const isCollected = collectedMemories.includes(collectible.id);
            return (
              <AlbumCard
                key={collectible.id}
                collectible={collectible}
                isCollected={isCollected}
              />
            );
          })}
        </div>

        {!isComplete && (
          <p className="text-center text-xs text-amber-600">
            {count} of {TOTAL} frames discovered — keep exploring!
          </p>
        )}
      </div>
    </Modal>
  );
};
