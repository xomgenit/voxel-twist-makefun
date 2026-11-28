// The rules of a run: the world, the climber, the gravity clock, the inventory, the six gems and
// the three lives. This module owns the mode machine (title, play, paused, won, lost) and the one
// step that advances a frame of play: the gravity clock, the falling blocks, the body, a dig or a
// build, and the camera. Everything else either draws this state or feeds it input.
import {
  AIR,
  BLOCKS,
  DIG_COOLDOWN,
  GEM,
  GEMS,
  LIVES,
  PLACE_COOLDOWN,
  PLAYER,
  TILE,
  VIEW,
} from './config.js';
import { createGravity } from './gravity.js';
import { createInventory } from './inventory.js';
import { createPlayer } from './player.js';
import { createWorld } from './world.js';

export const MODE_TITLE = 'title';
export const MODE_PLAY = 'play';
export const MODE_PAUSED = 'paused';
export const MODE_WON = 'won';
export const MODE_LOST = 'lost';

export function createGame(random) {
  const world = createWorld(random);
  const player = createPlayer(world);
  const gravity = createGravity();
  const inventory = createInventory();
  const camera = { x: 0, y: 0 };
  const run = {
    mode: MODE_TITLE,
    time: 0,
    gems: 0,
    lives: LIVES,
    dug: 0,
    placed: 0,
    message: '',
    messageLeft: 0,
    shake: 0,
  };
  let digClock = 0;
  let placeClock = 0;

  function toast(text, seconds = 2.4) {
    run.message = text;
    run.messageLeft = seconds;
  }

  /** The middle column that has a surface to stand on, searching outward; used for every respawn. */
  function safeColumn(dir) {
    const middle = Math.floor(world.width / 2);
    for (let off = 0; off < middle; off += 1) {
      for (const x of off === 0 ? [middle] : [middle - off, middle + off]) {
        if (x < 2 || x >= world.width - 2) continue;
        const surface = dir > 0 ? world.floorTopAt(x) : world.ceilBottomAt(x);
        if (!BLOCKS[world.get(x, surface)].solid) continue;
        const near = world.get(x, surface - dir);
        const far = world.get(x, surface - dir * 2);
        if (!BLOCKS[near].solid && !BLOCKS[far].solid) return x;
      }
    }
    return middle;
  }

  function reset() {
    world.generate();
    gravity.reset();
    inventory.reset();
    player.spawn(world.width / 2, 1);
    Object.assign(run, {
      mode: MODE_TITLE,
      time: 0,
      gems: 0,
      lives: LIVES,
      dug: 0,
      placed: 0,
      message: '',
      messageLeft: 0,
      shake: 0,
    });
    digClock = 0;
    placeClock = 0;
    follow(1);
  }

  /** Ease the camera toward the body and keep it inside the world. */
  function follow(rate) {
    const b = player.body;
    const tx = (b.x + PLAYER.width / 2) * TILE - VIEW.width / 2;
    const ty = (b.y + PLAYER.height / 2) * TILE - VIEW.height / 2;
    camera.x += (tx - camera.x) * rate;
    camera.y += (ty - camera.y) * rate;
    camera.x = Math.max(0, Math.min(world.width * TILE - VIEW.width, camera.x));
    camera.y = Math.max(0, Math.min(world.height * TILE - VIEW.height, camera.y));
  }

  /** The cell under a point of the screen. */
  function cellAt(px, py) {
    return { x: Math.floor((px + camera.x) / TILE), y: Math.floor((py + camera.y) / TILE) };
  }

  /** Dig the cell; true when a block came out. A gem counts itself. */
  function digAt(cx, cy) {
    if (!player.reaches(cx, cy)) return false;
    const before = world.get(cx, cy);
    if (before === GEM) {
      world.dig(cx, cy);
      run.dug += 1;
      run.gems += 1;
      if (run.gems >= GEMS) {
        run.mode = MODE_WON;
        toast('The last gem!', 99);
      } else {
        toast(`Gem ${run.gems} of ${GEMS} — ${GEMS - run.gems} left`, 2.2);
      }
      return true;
    }
    const id = world.dig(cx, cy);
    if (id === AIR) return false;
    run.dug += 1;
    if (inventory.add(id)) {
      const block = BLOCKS[id].name;
      toast(`+1 ${block}`, 1.1);
    }
    return true;
  }

  /** Build the selected block in the aimed cell; true when it went down. */
  function placeAt(cx, cy) {
    const { id, count } = inventory.selected();
    if (count <= 0) {
      toast(`No ${BLOCKS[id].name.toLowerCase()} left — dig some`, 1.6);
      return false;
    }
    if (!player.reaches(cx, cy) || player.overlaps(cx, cy)) return false;
    if (!world.place(cx, cy, id)) return false;
    inventory.take(id);
    run.placed += 1;
    return true;
  }

  /** Lose one life to the void; respawn on the surface gravity points at, or end the run. */
  function loseLife() {
    run.lives -= 1;
    run.shake = 0.5;
    const dir = gravity.state.dir;
    if (run.lives <= 0) {
      run.mode = MODE_LOST;
      toast('The void took you', 99);
      return;
    }
    player.spawn(safeColumn(dir), dir);
    follow(1);
    toast(`Void fall — ${run.lives} ${run.lives === 1 ? 'life' : 'lives'} left`, 2.6);
  }

  /** One step of play, `dt` seconds long. */
  function step(dt, controls) {
    if (run.mode !== MODE_PLAY) return;
    run.time += dt;
    if (run.messageLeft > 0) {
      run.messageLeft -= dt;
      if (run.messageLeft <= 0) run.message = '';
    }
    if (run.shake > 0) run.shake = Math.max(0, run.shake - dt);

    gravity.step(dt);
    world.settle(dt, gravity.state.dir);
    if (player.update(dt, controls.move, controls.jump, gravity.state.dir)) {
      loseLife();
      if (run.mode !== MODE_PLAY) return;
    }

    if (controls.slot >= 0) inventory.select(controls.slot);

    digClock -= dt;
    placeClock -= dt;
    const cell = cellAt(controls.mouse.x, controls.mouse.y);
    if (controls.dig && digClock <= 0) {
      digAt(cell.x, cell.y);
      digClock = DIG_COOLDOWN;
    }
    if (controls.place > 0 && placeClock <= 0) {
      placeAt(cell.x, cell.y);
      placeClock = PLACE_COOLDOWN;
    }
    follow(0.14);
  }

  reset();
  return {
    world,
    player,
    gravity,
    inventory,
    run,
    camera,
    reset,
    step,
    follow,
    cellAt,
    digAt,
    placeAt,
    toast,
  };
}
