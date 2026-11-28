// The screenshot scenes behind ?shot=start|play|end. Each one starts from the seed's world and then
// stages the frame: the title screen; a run part-way through with gravity already inverted and sand
// climbing past the climber; the win screen. The same seed always gives the same frame.
import { AIR, GEMS, SAND, STEP, WOOD } from './config.js';
import { MODE_PLAY, MODE_TITLE, MODE_WON } from './game.js';

/** Hold one set of controls for `seconds` of play. */
function play(game, seconds, controls = {}) {
  const held = { move: 0, jump: false, slot: -1, dig: false, place: 0, mouse: { x: 640, y: 360 }, ...controls };
  for (let t = 0; t < seconds; t += STEP) game.step(STEP, held);
}

/** Cut a shaft into the floor two tiles wide and `depth` deep, with sand settled at its bottom. */
function stageShaft(game, column, depth) {
  const { world } = game;
  const top = world.floorTopAt(column);
  for (let dy = 0; dy < depth; dy += 1) {
    for (let dx = 0; dx < 2; dx += 1) world.set(column + dx, top + dy, AIR);
  }
  for (let dx = 0; dx < 2; dx += 1) world.set(column + dx, top + depth - 1, SAND);
  return top;
}

export function stageShot(name, game) {
  game.reset();
  if (name !== 'play' && name !== 'end') {
    game.run.mode = MODE_TITLE;
    return 0;
  }

  game.run.mode = MODE_PLAY;
  play(game, 0.4);
  const body = game.player.body;
  const column = Math.floor(body.x) + 4;
  const top = stageShaft(game, column, 4);

  // A short stack of built blocks beside the shaft, and sand already slipping into the hole.
  game.world.set(column - 2, top - 1, WOOD);
  game.world.set(column - 2, top - 2, WOOD);
  game.world.set(column + 3, top - 1, SAND);
  game.world.set(column + 4, top - 1, SAND);

  Object.assign(game.run, {
    time: 63,
    gems: 2,
    lives: 3,
    dug: 14,
    placed: 6,
  });
  play(game, 0.3);

  if (name === 'end') {
    Object.assign(game.run, { time: 212, gems: GEMS, lives: 2, dug: 51, placed: 23 });
    game.run.mode = MODE_WON;
    return 0;
  }

  // The twist at work: gravity has just turned over, so the loose sand and the climber climb.
  game.gravity.flip();
  for (let dx = 0; dx < 3; dx += 1) game.world.set(column + dx, top - 3, SAND);
  for (let dx = 0; dx < 2; dx += 1) game.world.set(column - 3 + dx, top - 2, SAND);
  play(game, 0.55);
  game.run.message = 'GRAVITY INVERTED — THE SANDS RISE';
  game.run.messageLeft = 99;
  return 0;
}

