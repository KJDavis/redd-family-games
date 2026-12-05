import { describe, it, expect } from 'vitest';
import { REUNION_NPCS } from '../data/npcs';
import { REUNION_COLLECTIBLES } from '../data/collectibles';
import { REUNION_ZONES } from '../data/zones';
import { MAP_CONFIG } from '../data/map-config';
import mapData from '../../../../public/assets/game/maps/reunion-grounds.json';
import type { PhotoFrameCollectible } from '../data/types';

describe('Game data validation', () => {
  describe('NPCs', () => {
    it('has at least one NPC', () => {
      expect(REUNION_NPCS.length).toBeGreaterThan(0);
    });

    it('all NPCs have unique IDs', () => {
      const ids = REUNION_NPCS.map((npc) => npc.id);
      expect(new Set(ids).size).toBe(ids.length);
    });

    it('all NPCs have at least one dialog line', () => {
      for (const npc of REUNION_NPCS) {
        expect(npc.dialog.length).toBeGreaterThan(0);
      }
    });

    it('all NPCs have at least one trivia question', () => {
      for (const npc of REUNION_NPCS) {
        expect(npc.triviaQuestions.length).toBeGreaterThan(0);
      }
    });

    it('all trivia questions have unique IDs across all NPCs', () => {
      const ids = REUNION_NPCS.flatMap((npc) =>
        npc.triviaQuestions.map((q) => q.id)
      );
      expect(new Set(ids).size).toBe(ids.length);
    });

    it('all trivia questions have valid correctIndex', () => {
      for (const npc of REUNION_NPCS) {
        for (const q of npc.triviaQuestions) {
          expect(q.correctIndex).toBeGreaterThanOrEqual(0);
          expect(q.correctIndex).toBeLessThan(q.options.length);
        }
      }
    });

    it('all trivia questions have at least 2 options', () => {
      for (const npc of REUNION_NPCS) {
        for (const q of npc.triviaQuestions) {
          expect(q.options.length).toBeGreaterThanOrEqual(2);
        }
      }
    });

    it('all trivia questions have positive points', () => {
      for (const npc of REUNION_NPCS) {
        for (const q of npc.triviaQuestions) {
          expect(q.points).toBeGreaterThan(0);
        }
      }
    });

    it('all NPCs have a name and title', () => {
      for (const npc of REUNION_NPCS) {
        expect(npc.name.length).toBeGreaterThan(0);
        expect(npc.title.length).toBeGreaterThan(0);
      }
    });

    it('all NPCs have a sprite key', () => {
      for (const npc of REUNION_NPCS) {
        expect(npc.spriteKey.length).toBeGreaterThan(0);
      }
    });
  });

  /**
   * WS-B: Collectibles updated to PhotoFrameCollectible shape.
   * Exactly 6 entries, each keyed to a keeper puzzle ID.
   */
  describe('Collectibles', () => {
    const KEEPER_PUZZLE_IDS = [
      'patience-q1',
      'patience-q3',
      'patience-q4',
      'roberta-q1',
      'kj-q3',
      'kj-q4',
    ] as const;

    it('has exactly 6 collectibles (one per keeper puzzle)', () => {
      expect(REUNION_COLLECTIBLES).toHaveLength(6);
    });

    it('all collectibles have unique IDs', () => {
      const ids = REUNION_COLLECTIBLES.map((c) => c.id);
      expect(new Set(ids).size).toBe(ids.length);
    });

    it('all collectible IDs match the 6 keeper puzzle IDs', () => {
      const collectibleIds = new Set(REUNION_COLLECTIBLES.map((c) => c.id));
      for (const keeperId of KEEPER_PUZZLE_IDS) {
        expect(collectibleIds.has(keeperId)).toBe(true);
      }
    });

    it('each collectible has id === puzzleId', () => {
      for (const c of REUNION_COLLECTIBLES as readonly PhotoFrameCollectible[]) {
        expect(c.puzzleId).toBe(c.id);
      }
    });

    it('all collectibles have a title (≤40 chars)', () => {
      for (const c of REUNION_COLLECTIBLES as readonly PhotoFrameCollectible[]) {
        expect(c.title.length).toBeGreaterThan(0);
        expect(c.title.length).toBeLessThanOrEqual(40);
      }
    });

    it('all collectibles have a caption (≤120 chars)', () => {
      for (const c of REUNION_COLLECTIBLES as readonly PhotoFrameCollectible[]) {
        expect(c.caption.length).toBeGreaterThan(0);
        expect(c.caption.length).toBeLessThanOrEqual(120);
      }
    });

    it('all collectibles have an artKey', () => {
      for (const c of REUNION_COLLECTIBLES as readonly PhotoFrameCollectible[]) {
        expect(c.artKey.length).toBeGreaterThan(0);
      }
    });

    it('no ID collisions between NPCs and collectibles', () => {
      const npcIds = new Set(REUNION_NPCS.map((n) => n.id));
      for (const c of REUNION_COLLECTIBLES) {
        expect(npcIds.has(c.id)).toBe(false);
      }
    });

    it('all collectibles have a valid zoneId', () => {
      const zoneIds = new Set(REUNION_ZONES.map((z) => z.id));
      for (const c of REUNION_COLLECTIBLES) {
        expect(zoneIds.has(c.zoneId)).toBe(true);
      }
    });
  });

  describe('Zone associations', () => {
    it('all NPCs have a valid zoneId', () => {
      const zoneIds = new Set(REUNION_ZONES.map((z) => z.id));
      for (const npc of REUNION_NPCS) {
        expect(zoneIds.has(npc.zoneId)).toBe(true);
      }
    });

    it('NPC positions fall within their assigned zone bounds', () => {
      for (const npc of REUNION_NPCS) {
        const zone = REUNION_ZONES.find((z) => z.id === npc.zoneId);
        expect(zone).toBeDefined();
        if (!zone) continue;
        const { x, y, width, height } = zone.bounds;
        expect(npc.position.x).toBeGreaterThanOrEqual(x);
        expect(npc.position.x).toBeLessThanOrEqual(x + width);
        expect(npc.position.y).toBeGreaterThanOrEqual(y);
        expect(npc.position.y).toBeLessThanOrEqual(y + height);
      }
    });

    it('collectible positions fall within their assigned zone bounds', () => {
      for (const c of REUNION_COLLECTIBLES) {
        const zone = REUNION_ZONES.find((z) => z.id === c.zoneId);
        expect(zone).toBeDefined();
        if (!zone) continue;
        const { x, y, width, height } = zone.bounds;
        expect(c.position.x).toBeGreaterThanOrEqual(x);
        expect(c.position.x).toBeLessThanOrEqual(x + width);
        expect(c.position.y).toBeGreaterThanOrEqual(y);
        expect(c.position.y).toBeLessThanOrEqual(y + height);
      }
    });
  });

  describe('Collision safety', () => {
    const collisionLayer = mapData.layers.find(
      (l: { name: string }) => l.name === 'Collisions'
    );
    const COLLISION_TILE = 24;
    const tileSize = MAP_CONFIG.tileSize;

    it('no NPC position overlaps a collision tile', () => {
      expect(collisionLayer).toBeDefined();
      if (!collisionLayer) return;
      for (const npc of REUNION_NPCS) {
        const col = Math.floor(npc.position.x / tileSize);
        const row = Math.floor(npc.position.y / tileSize);
        const idx = row * mapData.width + col;
        expect(collisionLayer.data[idx]).not.toBe(COLLISION_TILE);
      }
    });

    it('no collectible position overlaps a collision tile', () => {
      expect(collisionLayer).toBeDefined();
      if (!collisionLayer) return;
      for (const c of REUNION_COLLECTIBLES) {
        const col = Math.floor(c.position.x / tileSize);
        const row = Math.floor(c.position.y / tileSize);
        const idx = row * mapData.width + col;
        expect(collisionLayer.data[idx]).not.toBe(COLLISION_TILE);
      }
    });

    it('all content positions have at least one adjacent non-collision tile', () => {
      expect(collisionLayer).toBeDefined();
      if (!collisionLayer) return;
      const allPositions = [
        ...REUNION_NPCS.map((n) => n.position),
        ...REUNION_COLLECTIBLES.map((c) => c.position),
      ];
      for (const pos of allPositions) {
        const col = Math.floor(pos.x / tileSize);
        const row = Math.floor(pos.y / tileSize);
        const neighbors = [
          [row - 1, col],
          [row + 1, col],
          [row, col - 1],
          [row, col + 1],
        ];
        const hasWalkableNeighbor = neighbors.some(([nr, nc]) => {
          if (nr! < 0 || nr! >= mapData.height || nc! < 0 || nc! >= mapData.width) return false;
          return collisionLayer.data[nr! * mapData.width + nc!] !== COLLISION_TILE;
        });
        expect(hasWalkableNeighbor).toBe(true);
      }
    });

    it('all positions are within map bounds with margin', () => {
      const margin = tileSize;
      const maxX = MAP_CONFIG.widthPx - margin;
      const maxY = MAP_CONFIG.heightPx - margin;
      const allPositions = [
        ...REUNION_NPCS.map((n) => n.position),
        ...REUNION_COLLECTIBLES.map((c) => c.position),
      ];
      for (const pos of allPositions) {
        expect(pos.x).toBeGreaterThanOrEqual(margin);
        expect(pos.x).toBeLessThanOrEqual(maxX);
        expect(pos.y).toBeGreaterThanOrEqual(margin);
        expect(pos.y).toBeLessThanOrEqual(maxY);
      }
    });
  });

  /**
   * WS-C contract: the 6 keeper puzzle IDs must be stable — WS-B (collectibles)
   * and WS-D (audio/SFX) depend on them. This test fails if a puzzle is renamed
   * or removed without updating the registry.
   */
  describe('WS-C puzzle registry contract', () => {
    const KEEPER_PUZZLE_IDS = [
      'patience-q1',
      'patience-q3',
      'patience-q4',
      'roberta-q1',
      'kj-q3',
      'kj-q4',
    ] as const;

    it('has exactly 6 keeper puzzle IDs', () => {
      expect(KEEPER_PUZZLE_IDS).toHaveLength(6);
    });

    it('all keeper IDs are unique', () => {
      expect(new Set(KEEPER_PUZZLE_IDS).size).toBe(KEEPER_PUZZLE_IDS.length);
    });

    it('keeper IDs follow the NPC-id + question-number pattern', () => {
      for (const id of KEEPER_PUZZLE_IDS) {
        expect(id).toMatch(/^[a-z]+-q\d+$/);
      }
    });

    it('all 6 keeper puzzle IDs exist as NPC trivia question IDs', () => {
      const allTriviaIds = new Set(
        REUNION_NPCS.flatMap((npc) => npc.triviaQuestions.map((q) => q.id))
      );
      for (const keeperId of KEEPER_PUZZLE_IDS) {
        expect(allTriviaIds.has(keeperId)).toBe(true);
      }
    });
  });
});
