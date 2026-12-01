// Kebun Puspa — garden state: the plots, the pantry, the calendar.
// One file, one job: creating and resetting the state, nothing else.
import { COLS, PLOT_COUNT, ROWS, START_COINS, START_SEEDS, TOTAL_DAYS } from './config.js';

/** One empty plot: untilled soil, nothing planted, no water, no pest. */
export function emptyPlot() {
  return { tilled: false, crop: null, growth: 0, water: 0, pest: false };
}

/** A fresh garden on day one: 24 plots, a starter pouch of seeds, 20 coins. */
export function createState() {
  const plots = [];
  for (let index = 0; index < PLOT_COUNT; index += 1) plots.push(emptyPlot());
  return {
    plots,
    cols: COLS,
    rows: ROWS,
    day: 1,
    totalDays: TOTAL_DAYS,
    coins: START_COINS,
    seeds: { ...START_SEEDS },
    harvest: { tomat: 0, wortel: 0, labu: 0, stroberi: 0, jagung: 0, cabai: 0 },
    sold: 0,
    harvested: 0,
    planted: 0,
    watered: 0,
    weather: 'cerah',
    cursor: 0,
    tool: 'can',
    seed: 'tomat',
    message: 'Selamat datang di Kebun Puspa!',
    over: false,
    won: false,
    muted: false,
  };
}

/** Put a fresh garden back into `state`, keeping nothing from the old one. */
export function resetState(state) {
  const fresh = createState();
  for (const key of Object.keys(fresh)) state[key] = fresh[key];
}
