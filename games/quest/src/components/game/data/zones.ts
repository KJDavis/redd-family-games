import type { MapZone } from './types';

/**
 * Zone definitions for the Reunion Grounds map.
 *
 * The map is 35x28 tiles (1120x896px) organized into 6 themed zones
 * that mirror the Redd Family Reunion experience and history.
 *
 * Layout:
 *   Top-left:     Heritage Grove (1830s Liberia)
 *   Top-right:    Family Tree Garden (8 children)
 *   Center:       Faith Chapel (spiritual center)
 *   Bottom-left:  Reunion Pavilion (meetings, founding)
 *   Bottom-right: Charlotte Waterfront (2026 reunion)
 *   Bottom-center: Celebration Stage (awards, party)
 *
 * WS-B: memoryIds updated to use the 6 PhotoFrameCollectible IDs (puzzle IDs).
 */
export const REUNION_ZONES: readonly MapZone[] = [
  {
    id: 'heritage-grove',
    name: 'Heritage Grove',
    description: 'Where the Redd family story begins — the 1830s voyage to Liberia.',
    bounds: { x: 32, y: 32, width: 512, height: 352 },
    npcIds: ['elder-patience'],
    memoryIds: ['patience-q1', 'patience-q4'],
  },
  {
    id: 'family-tree-garden',
    name: 'Family Tree Garden',
    description: 'A garden honoring the eight children of David and Patience Redd.',
    bounds: { x: 608, y: 32, width: 480, height: 352 },
    npcIds: ['elder-david'],
    memoryIds: ['patience-q3'],
  },
  {
    id: 'faith-chapel',
    name: 'Faith Chapel',
    description: 'The spiritual heart of the reunion — a family that prays together, stays together.',
    bounds: { x: 352, y: 320, width: 416, height: 288 },
    npcIds: ['chaplain-roberta'],
    memoryIds: ['roberta-q1'],
  },
  {
    id: 'reunion-pavilion',
    name: 'Reunion Pavilion',
    description: 'Where the family gathers for meetings and fellowship.',
    bounds: { x: 32, y: 448, width: 384, height: 384 },
    npcIds: [],
    memoryIds: [],
  },
  {
    id: 'charlotte-waterfront',
    name: 'Charlotte Waterfront',
    description: 'The 2026 reunion destination — boat ride brunch on the water!',
    bounds: { x: 704, y: 448, width: 384, height: 384 },
    npcIds: ['president-kj'],
    memoryIds: ['kj-q3', 'kj-q4'],
  },
  {
    id: 'celebration-stage',
    name: 'Celebration Stage',
    description: 'Where the family celebrates achievements, awards, and togetherness.',
    bounds: { x: 352, y: 640, width: 416, height: 224 },
    npcIds: [],
    memoryIds: [],
  },
];
