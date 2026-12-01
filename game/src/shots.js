// Kebun Puspa — the screenshot scenes behind ?shot=cover|plant|harvest|autumn.
// One file, one job: playing the real rules forward from a fresh garden with a
// fixed seed, so each shot is what a short game really looks like — and the same
// seed always gives the same frame.
import { CROP_ORDER } from './config.js';
import { createRandom } from './random.js';
import { endDay, harvestPlot, hoePlot, plantSeed, waterPlot } from './rules.js';
import { SCREEN_PLAY } from './render.js';
import { resetState } from './state.js';

/** Till every plot, then plant the given crop ids in reading order. */
function plantPattern(state, crops) {
  state.plots.forEach((_, i) => hoePlot(state, i));
  crops.forEach((cropId, i) => {
    state.seed = cropId;
    state.tool = 'seeds';
    plantSeed(state, i);
  });
}

/** Water every planted plot once. */
function waterAll(state) {
  state.tool = 'can';
  state.plots.forEach((_, i) => waterPlot(state, i));
}

/** Advance `days` days, watering every morning like a careful gardener. */
function playDays(state, rng, days) {
  for (let d = 0; d < days; d += 1) {
    waterAll(state);
    endDay(state, rng);
  }
}

/**
 * Stage `name` on a fresh state and return the screen to draw over it.
 * Unknown names stage the title screen over a fresh spring morning.
 */
export function stageShot(name, state, seed) {
  resetState(state);
  const rng = createRandom(seed);
  if (name === 'plant') {
    state.day = 1;
    state.weather = 'cerah';
    plantPattern(state, ['tomat', 'tomat', 'wortel', 'wortel', 'stroberi', 'jagung', 'cabai', 'labu']);
    state.tool = 'seeds';
    state.seed = 'tomat';
    state.cursor = 8;
    state.message = 'Hari 1 Semi: gali, tanam, siram — kebun baru dimulai!';
    return { screen: SCREEN_PLAY };
  }
  if (name === 'harvest') {
    state.day = 1;
    state.weather = 'cerah';
    state.seeds = { tomat: 8, wortel: 8, labu: 8, stroberi: 8, jagung: 8, cabai: 8 };
    plantPattern(state, CROP_ORDER.concat(CROP_ORDER, CROP_ORDER, CROP_ORDER));
    playDays(state, rng, 11);
    state.tool = 'basket';
    state.cursor = 2;
    state.message = 'Hari 12 Panas: tomat dan jagung matang — panen sekarang!';
    return { screen: SCREEN_PLAY };
  }
  if (name === 'autumn') {
    state.day = 1;
    state.weather = 'berawan';
    state.seeds = { tomat: 8, wortel: 9, labu: 8, stroberi: 8, jagung: 8, cabai: 8 };
    plantPattern(state, ['labu', 'labu', 'labu', 'wortel', 'wortel', 'tomat', 'cabai', 'stroberi', 'jagung', 'labu', 'wortel', 'tomat']);
    playDays(state, rng, 16);
    state.coins = 148;
    state.harvested = 21;
    state.harvest = { tomat: 5, wortel: 6, labu: 4, stroberi: 2, jagung: 2, cabai: 2 };
    state.sold = 132;
    // A late second sowing, so sprouts share the frame with ripe pumpkins.
    state.tool = 'seeds';
    ['wortel', 'tomat', 'stroberi', 'jagung', 'cabai', 'labu'].forEach((cropId, i) => {
      state.seed = cropId;
      plantSeed(state, 12 + i);
    });
    state.tool = 'can';
    state.cursor = 0;
    state.message = 'Hari 17 Gugur: labu musimnya — harga jual x2!';
    return { screen: SCREEN_PLAY };
  }
  // Cover: a busy spring garden, crops at every stage, can in hand.
  state.day = 1;
  state.weather = 'cerah';
  state.seeds = { tomat: 8, wortel: 8, labu: 8, stroberi: 8, jagung: 8, cabai: 8 };
  plantPattern(state, ['tomat', 'wortel', 'stroberi', 'jagung', 'cabai', 'labu', 'tomat', 'wortel', 'stroberi', 'jagung', 'cabai', 'labu']);
  playDays(state, rng, 3);
  // A late sowing in the third row, so sprouts share the frame with ripe crops.
  state.tool = 'seeds';
  ['wortel', 'tomat', 'stroberi', 'jagung', 'cabai', 'labu'].forEach((cropId, i) => {
    state.seed = cropId;
    plantSeed(state, 12 + i);
  });
  state.seed = 'wortel';
  plantSeed(state, 18);
  plantSeed(state, 19);
  state.tool = 'can';
  state.cursor = 5;
  state.message = 'Hari 4 Semi: bedengan tumbuh di semua tahap — gembor di tangan!';
  return { screen: SCREEN_PLAY };
}

/** A harvest-time scene used by the cover when it wants the basket out. */
export function stageHarvestDemo(state, seed) {
  const scene = stageShot('harvest', state, seed);
  harvestPlot(state, 1);
  state.message = 'Panen tomat! +18 koin di musim Panas.';
  return scene;
}
