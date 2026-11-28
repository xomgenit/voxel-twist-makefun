// Every tuning number of Blockbound in one place: the size of the canvas, the block grid, the
// blocks themselves, the player's body, the gravity cycle and the palette.
// Tiles are the unit of length; seconds are the unit of time.

/** The fixed simulation step, in seconds. */
export const STEP = 1 / 60;
/** The drawing surface, in pixels; the canvas is scaled to the window. */
export const VIEW = { width: 1280, height: 720 };
/** One tile on screen, in pixels. */
export const TILE = 32;
/**
 * The world in tiles. The floor half is generated first and then mirrored across the middle line,
 * so the ceiling terrain is the floor turned upside down; the top and bottom `voidRows` are the
 * gaps a fall can drop you through.
 */
export const WORLD = { width: 80, height: 56, floor: 36, voidRows: 2 };
/** How many gems a world hides, and how many are buried in each half. */
export const GEMS = 6;
export const GEMS_PER_SIDE = 3;
/** Lives before the run is over. */
export const LIVES = 3;
/** Gravity holds one way this long before it turns over, and warns this long before it does. */
export const FLIP_PERIOD = 18;
export const WARNING = 3;
/** Every this many seconds each loose block falls one tile in the current gravity. */
export const FALL_EVERY = 0.12;
/** How long a held dig or a placed block waits before the next one. */
export const DIG_COOLDOWN = 0.16;
export const PLACE_COOLDOWN = 0.18;

export const AIR = 0;
export const VOID = 1;
export const GRASS = 2;
export const MOSS = 3;
export const DIRT = 4;
export const STONE = 5;
export const SAND = 6;
export const WOOD = 7;
export const LEAF = 8;
export const GEM = 9;

/**
 * Every block kind: its name, the two flat colours the renderer shades it from (base and trim),
 * whether it stops the player, whether it falls when nothing holds it, and what digging it yields
 * (AIR when it yields nothing the player can keep).
 */
export const BLOCKS = [
  { name: 'Air', base: null, trim: null, solid: false, loose: false, drop: AIR },
  { name: 'Void', base: '#05060e', trim: '#0b0a1c', solid: false, loose: false, drop: AIR },
  { name: 'Grass', base: '#4f9a3f', trim: '#7ad25c', solid: true, loose: false, drop: DIRT },
  { name: 'Moss', base: '#3b8a72', trim: '#5cc9a3', solid: true, loose: false, drop: DIRT },
  { name: 'Dirt', base: '#845634', trim: '#a06b42', solid: true, loose: false, drop: DIRT },
  { name: 'Stone', base: '#6b7280', trim: '#8b93a1', solid: true, loose: false, drop: STONE },
  { name: 'Sand', base: '#d7bf78', trim: '#efdda1', solid: true, loose: true, drop: SAND },
  { name: 'Wood', base: '#75502f', trim: '#95683e', solid: true, loose: false, drop: WOOD },
  { name: 'Leaf', base: '#377a45', trim: '#4fa35b', solid: false, loose: false, drop: AIR },
  { name: 'Gem', base: '#3fd8c6', trim: '#bdfff6', solid: true, loose: false, drop: GEM },
];

/** The blocks the player carries in the hotbar, in slot order (keys 1 to 4). */
export const HOTBAR = [DIRT, SAND, STONE, WOOD];
/** What a fresh run starts with. */
export const STARTING_BLOCKS = { [DIRT]: 12, [SAND]: 6, [STONE]: 4, [WOOD]: 4 };

export const PLAYER = { width: 0.78, height: 1.7, speed: 6.4, jump: 12.4, gravity: 34, reach: 5, maxFall: 30 };

/** The palette the renderer paints with, kept here so the whole look is one file. */
export const PALETTE = {
  skyTop: '#0a1024',
  skyMiddle: '#161a3d',
  skyBottom: '#070a16',
  star: 'rgba(190, 220, 255, 0.55)',
  hudPanel: 'rgba(8, 12, 24, 0.72)',
  hudEdge: 'rgba(140, 170, 220, 0.22)',
  text: '#eef3ff',
  muted: '#94a3c4',
  accent: '#4fe3d0',
  warn: '#ffb347',
  danger: '#ff6b6b',
  suit: '#f0b357',
  suitDark: '#c98a3a',
  helmet: '#2f3a52',
  visor: '#6ff0e0',
  boot: '#24304a',
  scarf: '#e2574c',
};

export const BEST_TIME_KEY = 'blockbound-best-time';
