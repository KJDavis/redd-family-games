import { describe, it, expect } from 'vitest';
import { REUNION_ZONES } from '../data/zones';
import { REUNION_NPCS } from '../data/npcs';
import { REUNION_COLLECTIBLES } from '../data/collectibles';
import { MAP_CONFIG } from '../data/map-config';

describe('Zone definitions', () => {
  it('has exactly 6 zones', () => {
    expect(REUNION_ZONES).toHaveLength(6);
  });

  it('all zones have unique IDs', () => {
    const ids = REUNION_ZONES.map((z) => z.id);
    expect(new Set(ids).size).toBe(ids.length);
  });

  it('all zones have a name and description', () => {
    for (const zone of REUNION_ZONES) {
      expect(zone.name.length).toBeGreaterThan(0);
      expect(zone.description.length).toBeGreaterThan(0);
    }
  });

  it('all zone bounds are within the map', () => {
    for (const zone of REUNION_ZONES) {
      const { x, y, width, height } = zone.bounds;
      expect(x).toBeGreaterThanOrEqual(0);
      expect(y).toBeGreaterThanOrEqual(0);
      expect(x + width).toBeLessThanOrEqual(MAP_CONFIG.widthPx);
      expect(y + height).toBeLessThanOrEqual(MAP_CONFIG.heightPx);
    }
  });

  it('all zone bounds have positive dimensions', () => {
    for (const zone of REUNION_ZONES) {
      expect(zone.bounds.width).toBeGreaterThan(0);
      expect(zone.bounds.height).toBeGreaterThan(0);
    }
  });

  it('all referenced npcIds exist in REUNION_NPCS', () => {
    const npcIds = new Set(REUNION_NPCS.map((n) => n.id));
    for (const zone of REUNION_ZONES) {
      for (const npcId of zone.npcIds) {
        expect(npcIds.has(npcId)).toBe(true);
      }
    }
  });

  it('all referenced memoryIds exist in REUNION_COLLECTIBLES', () => {
    const memoryIds = new Set(REUNION_COLLECTIBLES.map((c) => c.id));
    for (const zone of REUNION_ZONES) {
      for (const memoryId of zone.memoryIds) {
        expect(memoryIds.has(memoryId)).toBe(true);
      }
    }
  });

  it('every NPC is assigned to exactly one zone', () => {
    for (const npc of REUNION_NPCS) {
      const zones = REUNION_ZONES.filter((z) => z.npcIds.includes(npc.id));
      expect(zones).toHaveLength(1);
    }
  });

  it('every collectible is assigned to exactly one zone', () => {
    for (const c of REUNION_COLLECTIBLES) {
      const zones = REUNION_ZONES.filter((z) => z.memoryIds.includes(c.id));
      expect(zones).toHaveLength(1);
    }
  });

  it('zone npcIds match NPC zoneId assignments', () => {
    for (const zone of REUNION_ZONES) {
      const npcsInZone = REUNION_NPCS.filter((n) => n.zoneId === zone.id);
      const npcIdsFromZone = new Set(zone.npcIds);
      const npcIdsFromNpcs = new Set(npcsInZone.map((n) => n.id));
      expect(npcIdsFromZone).toEqual(npcIdsFromNpcs);
    }
  });

  it('zone memoryIds match collectible zoneId assignments', () => {
    for (const zone of REUNION_ZONES) {
      const memoriesInZone = REUNION_COLLECTIBLES.filter(
        (c) => c.zoneId === zone.id
      );
      const memoryIdsFromZone = new Set(zone.memoryIds);
      const memoryIdsFromCollectibles = new Set(memoriesInZone.map((c) => c.id));
      expect(memoryIdsFromZone).toEqual(memoryIdsFromCollectibles);
    }
  });
});
