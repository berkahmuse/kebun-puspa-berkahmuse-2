// Kebun Puspa — the rules: tilling, planting, watering, harvesting, days and seasons.
// One file, one job: every change to the garden state goes through here.
import { CROPS, CROP_ORDER, DAYS_PER_SEASON, GOAL_COINS, SEASONS, WEATHERS } from './config.js';
import { pickRandom } from './random.js';

export const EVENT_NONE = 0;
export const EVENT_PLANTED = 1;
export const EVENT_WATERED = 2;
export const EVENT_HARVESTED = 4;
export const EVENT_PEST = 8;
export const EVENT_DAY = 16;
export const EVENT_OVER = 32;

/** Which season a day belongs to: 0 Semi, 1 Panas, 2 Gugur, 3 Dingin. */
export function seasonOf(day) {
  return Math.min(SEASONS.length - 1, Math.floor((day - 1) / DAYS_PER_SEASON));
}

/** Day number inside its season, 1-based, for the calendar panel. */
export function dayInSeason(day) {
  return ((day - 1) % DAYS_PER_SEASON) + 1;
}

/** Growth stage of a plot: 0 seed, 1 sprout, 2 growing, 3 mature and ready. */
export function stageOf(plot) {
  if (!plot.crop) return 0;
  if (plot.growth >= 85) return 3;
  if (plot.growth >= 55) return 2;
  if (plot.growth >= 25) return 1;
  return 0;
}

/** True when the plot holds a mature crop waiting for the basket. */
export function isReady(plot) {
  return plot.crop !== null && stageOf(plot) === 3;
}

/** Sell price of a crop today: doubled when the crop loves this season. */
export function sellPrice(cropId, day) {
  const crop = CROPS[cropId];
  return crop.season === seasonOf(day) ? crop.sell * 2 : crop.sell;
}

/** Hoe a plot: untilled soil becomes a bed. Planted soil cannot be hoed. */
export function hoePlot(state, index) {
  const plot = state.plots[index];
  if (!plot || plot.crop || plot.tilled) return EVENT_NONE;
  plot.tilled = true;
  return EVENT_NONE;
}

/** Plant the selected seed in a tilled, empty plot; costs one seed from the pouch. */
export function plantSeed(state, index) {
  const plot = state.plots[index];
  const cropId = state.seed;
  if (!plot || !plot.tilled || plot.crop || (state.seeds[cropId] ?? 0) <= 0) return EVENT_NONE;
  plot.crop = cropId;
  plot.growth = 0;
  plot.water = Math.max(plot.water, 20);
  state.seeds[cropId] -= 1;
  state.planted += 1;
  state.message = `Menanam ${CROPS[cropId].name}. Siram tiap hari!`;
  return EVENT_PLANTED;
}

/** Water a planted plot: the soil holds up to 100, and watering is what grows crops. */
export function waterPlot(state, index) {
  const plot = state.plots[index];
  if (!plot || !plot.crop) return EVENT_NONE;
  if (plot.water >= 100) return EVENT_NONE;
  plot.water = Math.min(100, plot.water + 45);
  state.watered += 1;
  return EVENT_WATERED;
}

/** Harvest a mature crop into the basket and sell it at once for coins. */
export function harvestPlot(state, index) {
  const plot = state.plots[index];
  if (!plot || !isReady(plot)) return EVENT_NONE;
  const cropId = plot.crop;
  const price = sellPrice(cropId, state.day);
  state.harvest[cropId] += 1;
  state.harvested += 1;
  state.coins += price;
  state.sold += price;
  state.message = `Panen ${CROPS[cropId].name}! +${price} koin${CROPS[cropId].season === seasonOf(state.day) ? ' (musimnya! x2)' : ''}.`;
  plot.crop = null;
  plot.growth = 0;
  plot.water = 30;
  return EVENT_HARVESTED;
}

/** Pick the caterpillar off a plot so its crop can grow again. */
export function clearPest(state, index) {
  const plot = state.plots[index];
  if (!plot || !plot.pest) return EVENT_NONE;
  plot.pest = false;
  state.message = 'Ulat dibuang. Tanaman bisa tumbuh lagi.';
  return EVENT_PEST;
}

/** Use the currently selected tool on a plot; pests are cleared first, whatever the tool. */
export function useToolOn(state, index) {
  if (state.plots[index]?.pest) return clearPest(state, index);
  if (state.tool === 'hoe') return hoePlot(state, index);
  if (state.tool === 'can') return waterPlot(state, index);
  if (state.tool === 'basket') return harvestPlot(state, index);
  if (state.tool === 'seeds') return plantSeed(state, index);
  return EVENT_NONE;
}

/** Buy one seed pouch of a crop for its seed price, when the coins cover it. */
export function buySeed(state, cropId) {
  const crop = CROPS[cropId];
  if (!crop || state.coins < crop.seedPrice) {
    state.message = 'Koin tidak cukup untuk benih itu.';
    return false;
  }
  state.coins -= crop.seedPrice;
  state.seeds[cropId] += 1;
  state.message = `Beli benih ${crop.name} (-${crop.seedPrice} koin).`;
  return true;
}

/**
 * End the day: crops drink and grow, the soil dries, the weather rolls for
 * tomorrow, and now and then a caterpillar moves in. Winter grows at half speed.
 */
export function endDay(state, rng) {
  const season = seasonOf(state.day);
  const winter = season === 3;
  for (const plot of state.plots) {
    if (!plot.crop) continue;
    if (plot.pest) {
      plot.water = Math.max(0, plot.water - 10);
      continue;
    }
    if (plot.water > 0) {
      const crop = CROPS[plot.crop];
      const thirsty = plot.water >= 50 ? 1 : 0.6;
      plot.growth = Math.min(100, plot.growth + crop.grow * thirsty * (winter ? 0.5 : 1));
    }
    plot.water = Math.max(0, plot.water - 30);
  }
  state.day += 1;
  if (state.day > state.totalDays) {
    state.over = true;
    state.won = state.coins >= GOAL_COINS;
    state.message = state.won
      ? `Panen raya! ${state.coins} koin — Kebun Puspa makmur!`
      : `Musim berakhir dengan ${state.coins} koin. Target ${GOAL_COINS} belum tercapai.`;
    return EVENT_DAY | EVENT_OVER;
  }
  const weather = pickRandom(rng, WEATHERS);
  state.weather = weather.id;
  if (weather.rain > 0) {
    for (const plot of state.plots) {
      if (plot.crop) plot.water = Math.min(100, plot.water + weather.rain);
    }
  }
  if (rng() < 0.18) {
    const planted = state.plots.map((plot, i) => (plot.crop ? i : -1)).filter((i) => i >= 0);
    if (planted.length > 0) {
      const target = planted[Math.floor(rng() * planted.length)];
      state.plots[target].pest = true;
      state.message = `Hujan ${weather.name.toLowerCase()} membasahi kebun — ulat muncul di satu bedengan!`;
      return EVENT_DAY | EVENT_PEST;
    }
  }
  state.message = `Hari ${state.day}: cuaca ${weather.name}. ${SEASONS[seasonOf(state.day)].name} hari ke-${dayInSeason(state.day)}.`;
  return EVENT_DAY;
}

/** How many plots are planted, for the toolbar's quick counts. */
export function plantedCount(state) {
  return state.plots.filter((plot) => plot.crop).length;
}

/** How many mature crops wait for the basket right now. */
export function readyCount(state) {
  return state.plots.filter(isReady).length;
}

/** The crop ids in the order the toolbar shows them. */
export function cropOrder() {
  return [...CROP_ORDER];
}
