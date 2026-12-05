import type { PhotoFrameCollectible } from './types';

/**
 * WS-B: Photo-frame collectibles for ReunionQuest v2.
 *
 * Exactly 6 entries — one per keeper puzzle question (§4 of spec).
 * Each id matches a puzzleId so EventBus wiring can correlate
 * puzzle:solved → album card unlocked.
 *
 * Positions are pixel coordinates on the 35×28 tile map (32px tiles).
 * All positions verified collision-safe and within zone bounds.
 *
 * Caption constraint: ≤120 chars each.
 */
export const REUNION_COLLECTIBLES: readonly PhotoFrameCollectible[] = [
  {
    id: 'patience-q1',
    puzzleId: 'patience-q1',
    title: 'Voyage to Liberia',
    caption: 'The Redd family sailed to Liberia in the 1830s–40s, planting roots that span the world today.',
    artKey: 'patience-q1',
    position: { x: 256, y: 128 },
    zoneId: 'heritage-grove',
  },
  {
    id: 'patience-q3',
    puzzleId: 'patience-q3',
    title: 'Eight Branches',
    caption: 'David and Patience raised 8 children in Liberia. Every Redd alive today descends from one of them.',
    artKey: 'patience-q3',
    position: { x: 832, y: 160 },
    zoneId: 'family-tree-garden',
  },
  {
    id: 'patience-q4',
    puzzleId: 'patience-q4',
    title: 'Home in Bexley',
    caption: 'The Redd family called Bexley, Grand Bassa County, Liberia their home for generations.',
    artKey: 'patience-q4',
    position: { x: 160, y: 256 },
    zoneId: 'heritage-grove',
  },
  {
    id: 'roberta-q1',
    puzzleId: 'roberta-q1',
    title: 'Family Motto',
    caption: '"A family that prays together, stays together." These words guide every Redd reunion.',
    artKey: 'roberta-q1',
    position: { x: 512, y: 448 },
    zoneId: 'faith-chapel',
  },
  {
    id: 'kj-q3',
    puzzleId: 'kj-q3',
    title: 'Charlotte 2026',
    caption: 'The 2026 Redd Family Reunion heads to Charlotte, NC — the Queen City welcomes the family!',
    artKey: 'kj-q3',
    position: { x: 832, y: 576 },
    zoneId: 'charlotte-waterfront',
  },
  {
    id: 'kj-q4',
    puzzleId: 'kj-q4',
    title: 'Boat Ride Brunch',
    caption: 'Something brand new at 2026: a boat ride brunch on the Charlotte waterfront. All aboard!',
    artKey: 'kj-q4',
    position: { x: 800, y: 672 },
    zoneId: 'charlotte-waterfront',
  },
];
