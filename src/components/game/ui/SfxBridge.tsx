/**
 * WS-D — SfxBridge
 *
 * Subscribes to EventBus events and dispatches SFX so puzzle/album
 * components never need to import `useSfx` directly. Maps:
 *   puzzle:solved          → puzzle-correct
 *   puzzle:incorrect       → puzzle-incorrect (emitted by puzzle components)
 *   album:unlocked         → album-add (total < 6) or album-unlock-final (total === 6)
 *   quest:avatar-confirmed → avatar-confirm
 *   frame:approached       → frame-approach (emitted by Phaser scene)
 *   footstep               → footstep (emitted by Phaser scene, already throttled)
 *
 * Rendered once inside `GameCanvas`.
 */
import React, { useEffect } from 'react';
import { useSfx } from '../../../hooks/useSfx';
import { EventBus } from '../systems/EventBus';

export interface SfxBridgeProps {
  eventBus: EventBus;
}

export const SfxBridge: React.FC<SfxBridgeProps> = ({ eventBus }) => {
  const sfx = useSfx();

  useEffect(() => {
    const onPuzzleSolved = () => sfx.play('puzzle-correct');
    const onPuzzleIncorrect = () => sfx.play('puzzle-incorrect');
    const onAlbumUnlocked = (payload: unknown) => {
      const { total } = payload as { total: number };
      if (total >= 6) {
        sfx.play('album-unlock-final');
      } else {
        sfx.play('album-add');
      }
    };
    const onAvatarConfirmed = () => sfx.play('avatar-confirm');
    const onFrameApproach = () => sfx.play('frame-approach');
    const onFootstep = () => sfx.play('footstep');

    eventBus.on('puzzle:solved', onPuzzleSolved);
    eventBus.on('puzzle:incorrect', onPuzzleIncorrect);
    eventBus.on('album:unlocked', onAlbumUnlocked);
    eventBus.on('quest:avatar-confirmed', onAvatarConfirmed);
    eventBus.on('frame:approached', onFrameApproach);
    eventBus.on('footstep', onFootstep);

    return () => {
      eventBus.off('puzzle:solved', onPuzzleSolved);
      eventBus.off('puzzle:incorrect', onPuzzleIncorrect);
      eventBus.off('album:unlocked', onAlbumUnlocked);
      eventBus.off('quest:avatar-confirmed', onAvatarConfirmed);
      eventBus.off('frame:approached', onFrameApproach);
      eventBus.off('footstep', onFootstep);
    };
  }, [eventBus, sfx]);

  return null;
};
