import React, { useCallback, useEffect, useRef, useState } from 'react';
import { Maximize2, Minimize2 } from 'lucide-react';
import { EventBus } from './systems/EventBus';
import { useGameStore } from '../../stores/gameStore';
import { ScoreDisplay } from './ui/ScoreDisplay';
import { TouchControls } from './ui/TouchControls';
import { ZoneAnnouncement } from './ui/ZoneAnnouncement';
import { AvatarPickOverlay } from './ui/AvatarPickOverlay';
import { PuzzleHost } from './ui/PuzzleHost';
import { AlbumButton } from './ui/AlbumButton';
import { AlbumGrid } from './ui/AlbumGrid';
import { MuteButton } from './ui/MuteButton';
import { SfxBridge } from './ui/SfxBridge';
import { AmbientAudio } from './ui/AmbientAudio';
import { NpcSpeechBubble, type NpcSpeech } from './ui/NpcSpeechBubble';
import { MAP_CONFIG } from './data/map-config';
import { REUNION_COLLECTIBLES } from './data/collectibles';
import type { TouchDirection } from './ui/TouchControls';

/**
 * React wrapper that mounts the Phaser game and renders UI overlays.
 *
 * - Dynamically imports Phaser to keep it out of the main bundle.
 * - Communicates with Phaser scenes via a shared EventBus.
 * - Score and zone-announcement UI is rendered in React, not Phaser.
 * - WS-A: AvatarPickOverlay gates scene interaction until avatar confirmed.
 * - WS-C: PuzzleHost listens to puzzle:open and renders mini-puzzle scenes.
 *
 * Removed in WS-C:
 * - DialogSystem (MCQ gauntlet) — deleted
 * - DialogOverlay / TriviaOverlay — deleted
 * - MemoryViewer — deleted (WS-B will replace with Album)
 * - CompletionOverlay — deleted (WS-B album IS the completion state)
 */
interface GameCanvasProps {
  isFullscreen?: boolean;
  onToggleFullscreen?: () => void;
}

const GameCanvas: React.FC<GameCanvasProps> = ({
  isFullscreen = false,
  onToggleFullscreen,
}) => {
  const containerRef = useRef<HTMLDivElement>(null);
  const gameRef = useRef<Phaser.Game | null>(null);
  const eventBusRef = useRef(new EventBus());

  const [loading, setLoading] = useState(true);
  const [hasNearbyNpc, setHasNearbyNpc] = useState(false);
  const [announcedZone, setAnnouncedZone] = useState<string | null>(null);
  // WS-A: Avatar gate — true once player has confirmed (or on return visit)
  const [avatarConfirmed, setAvatarConfirmed] = useState(false);
  // WS-B: Album modal open state
  const [albumOpen, setAlbumOpen] = useState(false);
  // NPC greeting bubble (non-blocking; replaces the deleted DialogSystem)
  const [npcSpeech, setNpcSpeech] = useState<NpcSpeech | null>(null);

  const {
    collectMemory,
    discoverZone,
    recordNPCInteraction,
    resetGame,
    collectedMemories,
  } = useGameStore();

  // Keep a ref so the puzzle:solved handler always sees the current value
  // without needing to be re-subscribed every time collectedMemories changes.
  const collectedMemoriesRef = useRef(collectedMemories);
  collectedMemoriesRef.current = collectedMemories;

  // Mount Phaser game
  useEffect(() => {
    if (!containerRef.current) return;

    const eventBus = eventBusRef.current;
    let game: Phaser.Game | null = null;

    const init = async () => {
      const Phaser = await import('phaser');
      const { createGameConfig } = await import('./config/game-config');

      if (!containerRef.current) return;

      const config = createGameConfig(
        containerRef.current,
        MAP_CONFIG.widthPx,
        MAP_CONFIG.heightPx,
        eventBus
      );

      game = new Phaser.Game(config);
      gameRef.current = game;
    };

    init();

    return () => {
      if (game) {
        game.destroy(true);
        gameRef.current = null;
      }
      eventBus.removeAll();
    };
  }, []);

  // Listen for Phaser events
  useEffect(() => {
    const eventBus = eventBusRef.current;

    const onSceneReady = () => {
      setLoading(false);
    };

    const onNpcInteract = (npc: unknown) => {
      const npcData = npc as {
        id: string;
        name: string;
        dialog?: Array<{ speaker: string; text: string }>;
      };
      recordNPCInteraction(npcData.id);
      // Non-blocking greeting bubble. Strips the legacy `{{name}}` placeholder
      // (and any leading comma) since the v2 game has no per-player name.
      const line = npcData.dialog?.[0];
      if (line) {
        const cleaned = line.text
          .replace(/,?\s*\{\{name\}\}/g, '')
          .replace(/\s+/g, ' ')
          .trim();
        setNpcSpeech({ speaker: line.speaker, text: cleaned, key: Date.now() });
      }
    };

    const onMemoryCollected = (collectible: unknown) => {
      const data = collectible as { id: string };
      if (!collectedMemoriesRef.current.includes(data.id)) {
        collectMemory(data.id);
      }
    };

    // WS-B: puzzle:solved → collectMemory + emit album:unlocked
    const onPuzzleSolved = (payload: unknown) => {
      const { puzzleId } = payload as { puzzleId: string };
      if (!collectedMemoriesRef.current.includes(puzzleId)) {
        collectMemory(puzzleId);
      }
      // Compute total AFTER adding this card; useGameStore.getState() gives
      // the freshest snapshot including the just-dispatched collectMemory.
      const updatedMemories = useGameStore.getState().collectedMemories;
      const total = updatedMemories.filter((id) =>
        REUNION_COLLECTIBLES.some((c) => c.id === id)
      ).length;
      eventBus.emit('album:unlocked', { puzzleId, total });
    };

    const onNearbyNpcChanged = (hasNearby: unknown) => {
      setHasNearbyNpc(hasNearby as boolean);
    };

    const onZoneEntered = (zone: unknown) => {
      const { id, name } = zone as { id: string; name: string };
      discoverZone(id);
      setAnnouncedZone(name);
    };

    eventBus.on('scene-ready', onSceneReady);
    eventBus.on('npc-interact', onNpcInteract);
    eventBus.on('memory-collected', onMemoryCollected);
    eventBus.on('puzzle:solved', onPuzzleSolved);
    eventBus.on('nearby-npc-changed', onNearbyNpcChanged);
    eventBus.on('zone-entered', onZoneEntered);

    return () => {
      eventBus.off('scene-ready', onSceneReady);
      eventBus.off('npc-interact', onNpcInteract);
      eventBus.off('memory-collected', onMemoryCollected);
      eventBus.off('puzzle:solved', onPuzzleSolved);
      eventBus.off('nearby-npc-changed', onNearbyNpcChanged);
      eventBus.off('zone-entered', onZoneEntered);
    };
  }, [collectMemory, discoverZone, recordNPCInteraction]);

  // Keyboard handler for fullscreen exit (Escape)
  useEffect(() => {
    const handler = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && isFullscreen && onToggleFullscreen) {
        onToggleFullscreen();
      }
    };

    window.addEventListener('keydown', handler);
    return () => window.removeEventListener('keydown', handler);
  }, [isFullscreen, onToggleFullscreen]);

  const handleTouchMove = useCallback((dir: TouchDirection) => {
    eventBusRef.current.emit('touch-move', dir);
  }, []);

  const handleTouchInteract = useCallback(() => {
    eventBusRef.current.emit('touch-interact');
  }, []);

  const handleReset = useCallback(() => {
    resetGame();
    // Restart the Phaser scene so collectibles and NPC state refresh
    const game = gameRef.current;
    if (game) {
      game.scene.getScene('ReunionGroundsScene')?.scene.restart();
    }
    setHasNearbyNpc(false);
    setAnnouncedZone(null);
    // WS-A: resetGame wipes avatarId; show avatar pick overlay again
    setAvatarConfirmed(false);
  }, [resetGame]);

  return (
    <div className="relative w-full h-full bg-surface-0 overflow-hidden">
      {/* WS-A: Avatar pick overlay — blocks scene until confirmed */}
      {!avatarConfirmed && (
        <AvatarPickOverlay
          eventBus={eventBusRef.current}
          onConfirm={() => setAvatarConfirmed(true)}
        />
      )}

      {loading && (
        <div className="absolute inset-0 z-20 flex items-center justify-center bg-surface-0">
          <div className="text-center">
            <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-brand mx-auto mb-3" />
            <p className="text-text-secondary font-medium">Loading Reunion Quest...</p>
          </div>
        </div>
      )}

      <div ref={containerRef} className="w-full h-full" />

      {/* WS-C: Puzzle overlay host — listens to puzzle:open on EventBus */}
      <PuzzleHost eventBus={eventBusRef.current} />

      <ScoreDisplay onReset={handleReset} />

      {onToggleFullscreen && (
        <button
          onClick={onToggleFullscreen}
          className="absolute top-3 left-3 z-10 rounded-lg border border-border bg-surface-1/90 p-2 text-text-secondary hover:text-text-primary hover:bg-surface-2 transition-colors backdrop-blur-sm"
          aria-label={isFullscreen ? 'Exit fullscreen' : 'Enter fullscreen'}
          title={isFullscreen ? 'Exit fullscreen' : 'Fullscreen'}
        >
          {isFullscreen ? (
            <Minimize2 className="w-4 h-4" />
          ) : (
            <Maximize2 className="w-4 h-4" />
          )}
        </button>
      )}

      <ZoneAnnouncement zoneName={announcedZone} />

      <NpcSpeechBubble speech={npcSpeech} />

      {/* WS-B: Album button and AlbumGrid modal */}
      {/* WS-D: Mute button sits beside the album button */}
      {/* Sits below ScoreDisplay (which is at top-3 right-3) to avoid covering its reset button. */}
      <div className="absolute top-16 right-3 z-10 flex items-center gap-2">
        <MuteButton />
        <AlbumButton onOpen={() => setAlbumOpen(true)} />
      </div>

      <AlbumGrid isOpen={albumOpen} onClose={() => setAlbumOpen(false)} />

      {/* WS-D: SFX bridge + ambient audio. SfxBridge subscribes to EventBus
          so puzzle/album components don't have to. AmbientAudio fades on
          album open. */}
      <SfxBridge eventBus={eventBusRef.current} />
      <AmbientAudio lowered={albumOpen} />

      <TouchControls
        onMove={handleTouchMove}
        onInteract={handleTouchInteract}
        showInteract={hasNearbyNpc}
      />
    </div>
  );
};

export default GameCanvas;
