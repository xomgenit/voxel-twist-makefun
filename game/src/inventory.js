// What the player is carrying and which hotbar slot is in hand. Digging adds blocks here and
// placing spends them, so the only way to build is to have dug first (or started with stock).
import { HOTBAR, STARTING_BLOCKS } from './config.js';

export function createInventory() {
  const state = { slot: 0, counts: { ...STARTING_BLOCKS } };

  function reset() {
    state.slot = 0;
    state.counts = { ...STARTING_BLOCKS };
  }

  function add(id) {
    if (!(id in state.counts)) return false;
    state.counts[id] += 1;
    return true;
  }

  function take(id) {
    if (!state.counts[id]) return false;
    state.counts[id] -= 1;
    return true;
  }

  function select(slot) {
    if (slot >= 0 && slot < HOTBAR.length) state.slot = slot;
  }

  /** The block the player would place right now, and how many of it are left. */
  function selected() {
    const id = HOTBAR[state.slot];
    return { id, count: state.counts[id] ?? 0 };
  }

  return { state, reset, add, take, select, selected };
}
