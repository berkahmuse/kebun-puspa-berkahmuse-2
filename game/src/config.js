// Kebun Puspa — configuration: crops, seasons, weather, economy.
// One file, one job: every number the rules and the renderer share lives here.
export const VIEW_WIDTH = 1280;
export const VIEW_HEIGHT = 720;

export const COLS = 6;
export const ROWS = 4;
export const PLOT_COUNT = COLS * ROWS;
export const BED_X = 24;
export const BED_Y = 84;
export const PLOT_W = 148;
export const PLOT_H = 124;
export const PLOT_GAP_X = 10;
export const PLOT_GAP_Y = 12;

export const STEP = 1 / 60;
export const DAYS_PER_SEASON = 7;
export const SEASON_COUNT = 4;
export const TOTAL_DAYS = DAYS_PER_SEASON * SEASON_COUNT;
export const GOAL_COINS = 200;
export const START_COINS = 20;

export const SEASONS = [
  { id: 'semi', name: 'Semi', color: '#7ec850', leaf: '#8fd45e', sky: '#bfe8a8' },
  { id: 'panas', name: 'Panas', color: '#f2b705', leaf: '#5da244', sky: '#ffe9a8' },
  { id: 'gugur', name: 'Gugur', color: '#e07b39', leaf: '#c96a2e', sky: '#f6c89a' },
  { id: 'dingin', name: 'Dingin', color: '#7fb3d5', leaf: '#6f9fb8', sky: '#cfe6f2' },
];

export const WEATHERS = [
  { id: 'cerah', name: 'Cerah', rain: 0 },
  { id: 'berawan', name: 'Berawan', rain: 15 },
  { id: 'hujan', name: 'Hujan', rain: 45 },
];

// Crop: daysToGrow is the growth points needed in one good day's watering;
// price is the base sell price; season is the season that doubles the price.
export const CROPS = {
  tomat: { name: 'Tomat', seedPrice: 3, sell: 9, grow: 30, season: 1, sprout: '#4da34d', fruit: '#e23b2e', fruitShape: 'round' },
  wortel: { name: 'Wortel', seedPrice: 2, sell: 7, grow: 38, season: 3, sprout: '#3f9142', fruit: '#f07f13', fruitShape: 'root' },
  labu: { name: 'Labu', seedPrice: 5, sell: 16, grow: 20, season: 2, sprout: '#2f7d32', fruit: '#ef8f1f', fruitShape: 'pumpkin' },
  stroberi: { name: 'Stroberi', seedPrice: 4, sell: 12, grow: 25, season: 0, sprout: '#57a773', fruit: '#d81e4a', fruitShape: 'berry' },
  jagung: { name: 'Jagung', seedPrice: 4, sell: 11, grow: 24, season: 1, sprout: '#6aa84f', fruit: '#ffd23f', fruitShape: 'corn' },
  cabai: { name: 'Cabai', seedPrice: 3, sell: 10, grow: 28, season: 1, sprout: '#3e8e41', fruit: '#c62828', fruitShape: 'chili' },
};
export const CROP_ORDER = ['tomat', 'wortel', 'labu', 'stroberi', 'jagung', 'cabai'];

export const START_SEEDS = { tomat: 5, wortel: 5, labu: 3, stroberi: 4, jagung: 4, cabai: 4 };

export const TOOLS = {
  hoe: { name: 'Cangkul', key: 'Q', hint: 'gali bedengan' },
  can: { name: 'Gembor', key: 'W', hint: 'siram tanaman' },
  basket: { name: 'Keranjang', key: 'B', hint: 'panen buah' },
  seeds: { name: 'Benih', key: '1-6', hint: 'pilih benih lalu tanam' },
};

export const BEST_KEY = 'kebun-puspa-best';
