/*
 * ALL THE LEVELS! Each one is an obstacle course.
 * Change the numbers to move things around, or copy a level to make a new one.
 *
 * The course is 600 pixels tall. y = 0 is the TOP, y = 560 is the floor.
 * So a SMALLER y means HIGHER UP.
 *
 *   ground    = the floor pieces (the spaces between them are pits)
 *   platforms = floating ledges, in the order you jump on them
 *   ceilings  = solid roofs to hide under (blue cheese can't see through them)
 *   spikes    = x position of each spike, and the y of the floor it sits on
 *   enemies   = where each blue cheese floats, waiting to spot you
 *   goal      = where the finish flag is
 *   boss      = (optional) a boss you must beat before the flag appears
 *
 * Every level starts with the cheese at the far left, so the first ground
 * piece should start at x: 0.
 */

/** A box: x and y are its TOP-LEFT corner. */
export interface Box {
  x: number;
  y: number;
  w: number;
  h: number;
}

export interface Point {
  x: number;
  y: number;
}

/** The colors of a level. */
export interface Theme {
  sky: string;
  ground: number;
  platform: number;
}

const OUTDOORS: Theme = { sky: '#7dd3fc', ground: 0x65a30d, platform: 0x92400e };
const CAVE: Theme = { sky: '#334155', ground: 0x57534e, platform: 0x78716c };
const SEWER: Theme = { sky: '#1a2e1a', ground: 0x4b5563, platform: 0x3f6212 };

/** A boss fight! The boss stays between arenaStart and arenaEnd. */
export interface Boss {
  x: number;
  arenaStart: number;
  arenaEnd: number;
}

export interface Level {
  name: string;
  theme: Theme;
  width: number;
  ground: Box[];
  platforms: Box[];
  ceilings: Box[];
  spikes: Point[];
  enemies: Point[];
  goal: Point;
  /** Only boss levels have this. The goal flag shows up after you win. */
  boss?: Boss;
}

/** Makes a row of spikes: how many, where the first one is, and the floor height. */
function spikeRow(count: number, firstX: number, y = 560): Point[] {
  return Array.from({ length: count }, (_, i) => ({ x: firstX + i * 45, y }));
}

export const LEVELS: Level[] = [
  // ---------- Level 1 ----------
  {
    name: 'Cheese Hills',
    theme: OUTDOORS,
    width: 3100,
    ground: [
      { x: 0, y: 560, w: 700, h: 40 },
      { x: 820, y: 560, w: 500, h: 40 },
      { x: 1450, y: 560, w: 250, h: 40 },
      { x: 2100, y: 560, w: 1000, h: 40 },
    ],
    platforms: [
      { x: 380, y: 460, w: 120, h: 20 },
      // A bridge of ledges over the big pit
      { x: 1750, y: 480, w: 120, h: 20 },
      { x: 1920, y: 400, w: 120, h: 20 },
      // Stairs up to the finish
      { x: 2400, y: 470, w: 100, h: 20 },
      { x: 2560, y: 380, w: 100, h: 20 },
      { x: 2720, y: 290, w: 160, h: 20 },
    ],
    ceilings: [],
    spikes: [
      { x: 560, y: 560 },
      { x: 1000, y: 560 },
      { x: 1040, y: 560 },
      { x: 1580, y: 560 },
      { x: 2250, y: 560 },
      // A whole row of spikes under the stairs
      ...spikeRow(12, 2540),
    ],
    enemies: [
      { x: 950, y: 380 },
      { x: 1650, y: 300 },
      { x: 2350, y: 250 },
    ],
    goal: { x: 2830, y: 290 },
  },

  // ---------- Level 2 ----------
  {
    name: 'Spike Valley',
    theme: OUTDOORS,
    width: 5000,
    ground: [
      { x: 0, y: 560, w: 500, h: 40 },
      { x: 650, y: 560, w: 400, h: 40 },
      { x: 1200, y: 560, w: 300, h: 40 },
      { x: 1650, y: 560, w: 1450, h: 40 },
      // Part 2: more pits!
      { x: 3250, y: 560, w: 300, h: 40 },
      { x: 3700, y: 560, w: 250, h: 40 },
      { x: 4100, y: 560, w: 900, h: 40 },
    ],
    platforms: [
      // Up and down over a long valley of spikes
      { x: 1800, y: 470, w: 100, h: 20 },
      { x: 1960, y: 390, w: 100, h: 20 },
      { x: 2120, y: 470, w: 100, h: 20 },
      { x: 2280, y: 390, w: 100, h: 20 },
      { x: 2440, y: 310, w: 100, h: 20 },
      { x: 2600, y: 390, w: 100, h: 20 },
      { x: 2760, y: 470, w: 100, h: 20 },
      // A second, shorter spike valley at the end
      { x: 4300, y: 470, w: 100, h: 20 },
      { x: 4460, y: 390, w: 100, h: 20 },
      { x: 4620, y: 390, w: 100, h: 20 },
      { x: 4780, y: 470, w: 100, h: 20 },
    ],
    ceilings: [],
    spikes: [
      { x: 300, y: 560 },
      { x: 800, y: 560 },
      { x: 840, y: 560 },
      ...spikeRow(3, 1300),
      ...spikeRow(22, 1900),
      { x: 3400, y: 560 },
      { x: 3800, y: 560 },
      { x: 3845, y: 560 },
      ...spikeRow(8, 4400),
    ],
    enemies: [
      { x: 900, y: 350 },
      { x: 2300, y: 200 },
      { x: 3600, y: 300 },
      { x: 4500, y: 200 },
    ],
    goal: { x: 4950, y: 560 },
  },

  // ---------- Level 3 ----------
  {
    name: 'Sky Steps',
    theme: OUTDOORS,
    width: 5200,
    ground: [
      { x: 0, y: 560, w: 400, h: 40 },
      // A little island to rest on halfway
      { x: 2700, y: 560, w: 300, h: 40 },
      { x: 4800, y: 560, w: 400, h: 40 },
    ],
    platforms: [
      // No floor here! Don't look down...
      { x: 480, y: 480, w: 120, h: 20 },
      { x: 680, y: 400, w: 120, h: 20 },
      { x: 880, y: 320, w: 120, h: 20 },
      { x: 1080, y: 400, w: 100, h: 20 },
      { x: 1260, y: 480, w: 100, h: 20 },
      { x: 1440, y: 400, w: 100, h: 20 },
      { x: 1620, y: 320, w: 100, h: 20 },
      { x: 1800, y: 240, w: 120, h: 20 },
      { x: 2000, y: 320, w: 100, h: 20 },
      { x: 2180, y: 400, w: 100, h: 20 },
      { x: 2360, y: 480, w: 100, h: 20 },
      { x: 2540, y: 480, w: 100, h: 20 },
      // Part 2: even higher, with smaller ledges
      { x: 3080, y: 480, w: 100, h: 20 },
      { x: 3260, y: 400, w: 100, h: 20 },
      { x: 3440, y: 320, w: 100, h: 20 },
      { x: 3620, y: 240, w: 100, h: 20 },
      { x: 3800, y: 240, w: 80, h: 20 },
      { x: 3960, y: 320, w: 80, h: 20 },
      { x: 4120, y: 240, w: 80, h: 20 },
      { x: 4280, y: 200, w: 100, h: 20 },
      { x: 4460, y: 240, w: 100, h: 20 },
      { x: 4640, y: 320, w: 100, h: 20 },
    ],
    ceilings: [],
    spikes: [{ x: 2780, y: 560 }, { x: 4950, y: 560 }],
    enemies: [
      { x: 1100, y: 200 },
      { x: 2000, y: 150 },
      { x: 2500, y: 300 },
      { x: 3500, y: 150 },
      { x: 4200, y: 100 },
    ],
    goal: { x: 5100, y: 560 },
  },

  // ---------- Level 4 ----------
  {
    name: 'Blue Cheese Cave',
    theme: CAVE,
    width: 3200,
    ground: [
      { x: 0, y: 560, w: 900, h: 40 },
      { x: 1000, y: 560, w: 900, h: 40 },
      { x: 2000, y: 560, w: 1200, h: 40 },
    ],
    platforms: [],
    // Hide under these roofs: the blue cheese above can't see you!
    ceilings: [
      { x: 300, y: 380, w: 400, h: 20 },
      { x: 1100, y: 380, w: 500, h: 20 },
      { x: 2200, y: 380, w: 500, h: 20 },
    ],
    spikes: [{ x: 800, y: 560 }, { x: 1700, y: 560 }, { x: 1740, y: 560 }, { x: 2850, y: 560 }],
    enemies: [
      { x: 500, y: 250 },
      { x: 1350, y: 250 },
      { x: 1950, y: 350 },
      { x: 2450, y: 250 },
      { x: 2950, y: 300 },
    ],
    goal: { x: 3100, y: 560 },
  },

  // ---------- Level 5 ----------
  {
    name: 'The Sewer',
    theme: SEWER,
    width: 4400,
    ground: [
      { x: 0, y: 560, w: 400, h: 40 },
      { x: 550, y: 560, w: 300, h: 40 },
      { x: 1000, y: 560, w: 200, h: 40 },
      { x: 1350, y: 560, w: 250, h: 40 },
      // The mouse's lair
      { x: 3200, y: 560, w: 1200, h: 40 },
    ],
    platforms: [
      // The great climb over the final pit
      { x: 1680, y: 480, w: 100, h: 20 },
      { x: 1840, y: 400, w: 100, h: 20 },
      { x: 2000, y: 320, w: 100, h: 20 },
      { x: 2160, y: 240, w: 100, h: 20 },
      { x: 2340, y: 320, w: 100, h: 20 },
      { x: 2520, y: 400, w: 100, h: 20 },
      { x: 2700, y: 480, w: 100, h: 20 },
      { x: 2880, y: 480, w: 100, h: 20 },
      { x: 3060, y: 480, w: 100, h: 20 },
    ],
    // The roof of the mouse's lair
    ceilings: [{ x: 3360, y: 100, w: 1040, h: 30 }],
    spikes: [
      { x: 250, y: 560 },
      { x: 700, y: 560 },
      { x: 740, y: 560 },
      { x: 1160, y: 560 },
      { x: 1500, y: 560 },
    ],
    enemies: [
      { x: 800, y: 300 },
      { x: 1500, y: 250 },
      { x: 2160, y: 100 },
      { x: 2700, y: 250 },
    ],
    boss: { x: 4000, arenaStart: 3400, arenaEnd: 4350 },
    goal: { x: 4300, y: 560 },
  },
];
