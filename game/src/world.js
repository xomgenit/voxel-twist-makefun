// The block grid. A seed rolls the floor's profile, its sand and its trees; the ceiling is that
// same half mirrored across the middle line, so the world is an island hanging over itself. Caves
// are cut into both halves and six gems buried in them. This module also owns the twist's physics:
// loose blocks (sand) fall one tile at a time in whichever direction gravity points.
import {
  AIR,
  BLOCKS,
  DIRT,
  FALL_EVERY,
  GEM,
  GEMS_PER_SIDE,
  GRASS,
  LEAF,
  MOSS,
  SAND,
  STONE,
  VOID,
  WOOD,
  WORLD,
} from './config.js';

const MIDDLE = (WORLD.height - 1) / 2;

export function createWorld(random) {
  const w = WORLD.width;
  const h = WORLD.height;
  const cells = new Uint8Array(w * h);
  const state = {
    cells,
    gems: [],
    floorTop: new Int16Array(w),
    ceilBottom: new Int16Array(w),
    fallClock: 0,
  };

  const index = (x, y) => y * w + x;
  const inside = (x, y) => x >= 0 && y >= 0 && x < w && y < h;
  const get = (x, y) => (inside(x, y) ? cells[index(x, y)] : STONE);
  const set = (x, y, id) => {
    if (inside(x, y)) cells[index(x, y)] = id;
  };
  const solid = (x, y) => BLOCKS[get(x, y)].solid;

  const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));

  /** Cut a rounded hollow out of a half, never through the void or an already placed gem. */
  function carve(cx, cy, rx, ry) {
    for (let dy = -ry; dy <= ry; dy += 1) {
      for (let dx = -rx; dx <= rx; dx += 1) {
        if (Math.abs(dx) / rx + Math.abs(dy) / ry > 1.35) continue;
        const x = cx + dx;
        const y = cy + dy;
        if (!inside(x, y)) continue;
        const id = get(x, y);
        if (id === VOID || id === GEM) continue;
        set(x, y, AIR);
      }
    }
  }

  /** A trunk of wood and a ragged cap of leaves standing on the floor at column x. */
  function growTree(x, height) {
    const top = state.floorTop[x];
    for (let i = 1; i <= height; i += 1) set(x, top - i, WOOD);
    const crown = top - height - 1;
    for (let dy = -2; dy <= 1; dy += 1) {
      for (let dx = -2; dx <= 2; dx += 1) {
        if (Math.abs(dx) + Math.abs(dy) > 2 && random() < 0.55) continue;
        const y = crown + dy;
        if (y < MIDDLE + 1) continue;
        if (get(x + dx, y) === AIR) set(x + dx, y, LEAF);
      }
    }
  }

  function generate() {
    cells.fill(AIR);
    state.gems.length = 0;
    state.fallClock = 0;

    // 1. The floor: a rolling surface, a thin crust and stone beneath it, over two rows of void.
    let ground = WORLD.floor;
    for (let x = 0; x < w; x += 1) {
      ground += Math.round((random() - 0.5) * 1.8);
      ground = clamp(ground, WORLD.floor - 3, WORLD.floor + 3);
      state.floorTop[x] = ground;
      for (let y = ground; y < h; y += 1) {
        if (y >= h - WORLD.voidRows) set(x, y, VOID);
        else if (y === ground) set(x, y, GRASS);
        else if (y < ground + 4) set(x, y, DIRT);
        else set(x, y, STONE);
      }
    }

    // 2. Sand where the crust breaks the surface: a few beaches that will slide when dug under.
    for (let patch = 0; patch < 4; patch += 1) {
      const cx = 4 + Math.floor(random() * (w - 8));
      const half = 1 + Math.floor(random() * 3);
      for (let dx = -half; dx <= half; dx += 1) {
        const x = cx + dx;
        if (!inside(x, 0)) continue;
        const top = state.floorTop[x];
        for (let y = top; y < top + 3; y += 1) {
          const id = get(x, y);
          if (id === GRASS || id === DIRT) set(x, y, SAND);
        }
      }
    }

    // 3. Sand pockets sealed inside the stone.
    for (let pocket = 0; pocket < 8; pocket += 1) {
      const cx = 3 + Math.floor(random() * (w - 6));
      const cy = state.floorTop[cx] + 4 + Math.floor(random() * 7);
      for (let dy = -1; dy <= 1; dy += 1) {
        for (let dx = -2; dx <= 2; dx += 1) {
          if (Math.abs(dx) === 2 && random() < 0.4) continue;
          if (get(cx + dx, cy + dy) === STONE) set(cx + dx, cy + dy, SAND);
        }
      }
    }

    // 4. Trees on the surface, only where the crown still sits in the lower half.
    for (let tree = 0; tree < 7; tree += 1) {
      const x = clamp(Math.round(((tree + 0.5) / 7) * w + (random() - 0.5) * 6), 4, w - 5);
      const room = state.floorTop[x] - 3 - (MIDDLE + 1);
      const height = clamp(Math.floor(room), 2, 5);
      if (height < 2) continue;
      growTree(x, height);
    }

    // 5. The mirror: every row of the lower half becomes a row of the upper half, with grass turning
    //    into moss, so the trees hang from the ceiling and the sand pockets sit upside down.
    for (let y = 0; y <= MIDDLE; y += 1) {
      const src = h - 1 - y;
      for (let x = 0; x < w; x += 1) {
        const id = cells[index(x, src)];
        set(x, y, id === GRASS ? MOSS : id);
      }
    }
    for (let x = 0; x < w; x += 1) state.ceilBottom[x] = h - 1 - state.floorTop[x];

    // 6. Gem caves, three in the floor and three in the ceiling, spread along the width.
    const placeGems = (side) => {
      for (let i = 0; i < GEMS_PER_SIDE; i += 1) {
        const spread = ((i + 0.6) / GEMS_PER_SIDE) * w;
        const x = clamp(Math.round(spread + (random() - 0.5) * 8), 5, w - 6);
        const depth = 5 + Math.floor(random() * 5);
        let y;
        if (side > 0) y = clamp(state.floorTop[x] + depth, 5, h - WORLD.voidRows - 3);
        else y = clamp(state.ceilBottom[x] - depth, WORLD.voidRows + 2, h - 6);
        carve(x, y, 3, 2);
        // A pillar of untouched stone under the gem keeps the cave reading as a pocket.
        set(x, y, GEM);
        state.gems.push([x, y, side]);
      }
    };
    placeGems(1);
    placeGems(-1);
  }

  /** Dig a cell out; returns the block it held, or AIR when there was nothing to dig. */
  function dig(x, y) {
    const id = get(x, y);
    if (!inside(x, y) || id === AIR || id === VOID) return AIR;
    set(x, y, AIR);
    return BLOCKS[id].drop;
  }

  /** Put block `id` into an empty cell; false when the cell is taken or outside the world. */
  function place(x, y, id) {
    if (!inside(x, y) || get(x, y) !== AIR) return false;
    set(x, y, id);
    return true;
  }

  /**
   * The twist, in block form: every loose block with air in the gravity direction moves one tile
   * that way. Sand that reaches the void is gone. Returns how many blocks moved.
   */
  function settle(dt, dir) {
    state.fallClock += dt;
    if (state.fallClock < FALL_EVERY) return 0;
    state.fallClock -= FALL_EVERY;
    let fell = 0;
    for (let step = 0; step < h - 1; step += 1) {
      const y = dir > 0 ? h - 2 - step : 1 + step;
      for (let x = 0; x < w; x += 1) {
        const id = get(x, y);
        if (!BLOCKS[id].loose) continue;
        const below = get(x, y + dir);
        if (below !== AIR && below !== VOID) continue;
        set(x, y, AIR);
        set(x, y + dir, below === VOID ? VOID : id);
        fell += 1;
      }
    }
    return fell;
  }

  /** The topmost solid row of the floor in column x (used to stand the player back up). */
  function floorTopAt(x) {
    for (let y = Math.ceil(MIDDLE) + 1; y < h; y += 1) if (solid(x, y)) return y;
    return h - 1;
  }

  /** The lowest solid row of the ceiling in column x (used when gravity hangs the player there). */
  function ceilBottomAt(x) {
    for (let y = Math.floor(MIDDLE); y >= 0; y -= 1) if (solid(x, y)) return y;
    return 0;
  }

  generate();
  return {
    state,
    get,
    set,
    solid,
    inside,
    dig,
    place,
    settle,
    floorTopAt,
    ceilBottomAt,
    generate,
    width: w,
    height: h,
  };
}
