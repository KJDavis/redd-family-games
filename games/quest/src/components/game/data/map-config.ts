/**
 * Map configuration for the Reunion Grounds.
 *
 * The map is 35 tiles wide by 28 tiles tall at 32x32 pixels per tile,
 * giving a 1120x896 pixel world with 6 themed zones.
 */
export const MAP_CONFIG = {
  /** Tile dimensions in pixels */
  tileSize: 32,

  /** Map dimensions in tiles */
  widthInTiles: 35,
  heightInTiles: 28,

  /** Computed pixel dimensions */
  get widthPx() {
    return this.widthInTiles * this.tileSize;
  },
  get heightPx() {
    return this.heightInTiles * this.tileSize;
  },

  /** Player start position (pixels) — bottom-center, facing the Faith Chapel */
  playerStart: { x: 560, y: 832 },

  /** Player movement speed (pixels per second) */
  playerSpeed: 160,

  /** NPC interaction range (pixels) — how close the player must be to interact */
  interactionRange: 48,

  /** Asset keys used in Phaser's loader and scene */
  assets: {
    tileset: 'outdoor-tiles',
    tilemap: 'reunion-grounds',
    player: 'player',
    collectible: 'collectible',
  },

  /** Animation frame rates */
  animationFps: {
    playerWalk: 8,
    playerIdle: 4,
    collectibleGlow: 6,
  },
} as const;
