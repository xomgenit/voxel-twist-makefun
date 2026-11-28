// The gravity clock: which way is down, how long until it turns over, and the warning that plays
// before it does. The rest of the game only ever reads `state.dir` (+1 down, -1 up) and `warning()`.
import { FLIP_PERIOD, WARNING } from './config.js';

export function createGravity() {
  const state = { dir: 1, timer: FLIP_PERIOD, flash: 0, flips: 0 };

  /** Turn gravity over and restart the clock; the renderer fades `flash` out. */
  function flip() {
    state.dir *= -1;
    state.timer += FLIP_PERIOD;
    state.flash = 0.5;
    state.flips += 1;
  }

  function step(dt) {
    state.timer -= dt;
    if (state.timer <= 0) flip();
    if (state.flash > 0) state.flash = Math.max(0, state.flash - dt);
  }

  /** True in the last seconds before a flip: the HUD counts down and the screen pulses. */
  function warning() {
    return state.timer <= WARNING;
  }

  function reset() {
    state.dir = 1;
    state.timer = FLIP_PERIOD;
    state.flash = 0;
    state.flips = 0;
  }

  return { state, step, flip, warning, reset };
}
