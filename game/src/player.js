// The climber: a box that walks and jumps through the block grid and is stopped by solid cells on
// each axis in turn. Gravity is a parameter, not a constant: `dir` +1 pulls down, -1 pulls up, and
// jumping always pushes against it. The body also reports when its middle is inside the void.
import { PLAYER, VOID } from './config.js';

export function createPlayer(world) {
  const body = { x: 0, y: 0, vx: 0, vy: 0, onGround: false, facing: 1, walking: 0 };

  /** Stand the body on the floor (dir +1) or hang it under the ceiling (dir -1). */
  function spawn(x, dir = 1) {
    const column = Math.max(1, Math.min(world.width - 2, Math.round(x)));
    body.x = column + 0.5 - PLAYER.width / 2;
    body.y = dir > 0 ? world.floorTopAt(column) - PLAYER.height - 0.01 : world.ceilBottomAt(column) + 1 + 0.01;
    body.vx = 0;
    body.vy = 0;
    body.onGround = false;
    body.facing = 1;
    body.walking = 0;
  }

  function blocked(x, y) {
    const x0 = Math.floor(x);
    const x1 = Math.floor(x + PLAYER.width - 1e-4);
    const y0 = Math.floor(y);
    const y1 = Math.floor(y + PLAYER.height - 1e-4);
    for (let cy = y0; cy <= y1; cy += 1) for (let cx = x0; cx <= x1; cx += 1) if (world.solid(cx, cy)) return true;
    return false;
  }

  /** Whether the body's middle is inside the void or out of the world: a fall, and a lost life. */
  function inVoid() {
    const cx = Math.floor(body.x + PLAYER.width / 2);
    const cy = Math.floor(body.y + PLAYER.height / 2);
    if (cy < 0 || cy >= world.height) return true;
    return world.get(cx, cy) === VOID;
  }

  /**
   * Advance one step. `move` is -1, 0 or 1, `jump` a held key and `dir` the gravity direction.
   * Returns true when the body has fallen into the void.
   */
  function update(dt, move, jump, dir) {
    body.vx = move * PLAYER.speed;
    if (move !== 0) {
      body.facing = move;
      body.walking += dt * 9;
    } else {
      body.walking = 0;
    }
    if (jump && body.onGround) body.vy = -dir * PLAYER.jump;
    body.vy = Math.max(-PLAYER.maxFall, Math.min(PLAYER.maxFall, body.vy + dir * PLAYER.gravity * dt));

    const nx = body.x + body.vx * dt;
    if (!blocked(nx, body.y)) body.x = nx;
    else body.vx = 0;

    const ny = body.y + body.vy * dt;
    body.onGround = false;
    if (!blocked(body.x, ny)) {
      body.y = ny;
    } else if (body.vy * dir > 0) {
      // Moving with gravity: this is the surface the body stands on.
      if (dir > 0) body.y = Math.floor(ny + PLAYER.height) - PLAYER.height - 0.001;
      else body.y = Math.ceil(ny) + 0.001;
      body.onGround = true;
      body.vy = 0;
    } else {
      // Moving against gravity: a ceiling or a floor over the head.
      if (dir > 0) body.y = Math.ceil(ny) + 0.001;
      else body.y = Math.floor(ny + PLAYER.height) - PLAYER.height - 0.001;
      body.vy = 0;
    }

    // A block that slid into the body (sand landing on it): step out against gravity, far enough to
    // clear a whole tile if that is what it takes, rather than stay stuck inside it.
    if (blocked(body.x, body.y)) {
      for (let d = 0.25; d <= 1.75; d += 0.25) {
        const out = body.y - dir * d;
        if (!blocked(body.x, out)) {
          body.y = out;
          body.vy = 0;
          break;
        }
      }
    }
    return inVoid();
  }

  /** Whether a cell is within reach of the body's middle. */
  function reaches(cx, cy) {
    const mx = body.x + PLAYER.width / 2;
    const my = body.y + PLAYER.height / 2;
    return Math.hypot(cx + 0.5 - mx, cy + 0.5 - my) <= PLAYER.reach;
  }

  /** Whether a cell overlaps the body (so a block cannot be built inside it). */
  function overlaps(cx, cy) {
    return cx + 1 > body.x && cx < body.x + PLAYER.width && cy + 1 > body.y && cy < body.y + PLAYER.height;
  }

  return { body, spawn, update, reaches, overlaps, inVoid, blocked };
}
