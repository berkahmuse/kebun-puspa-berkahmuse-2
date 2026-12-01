// Kebun Puspa — the renderer: every pixel the player sees.
// One file, one job: drawing the beds, the plants, the gardener, the calendar,
// the inventory and the toolbar on one canvas. No game logic lives here.
import {
  BED_X, BED_Y, COLS, CROPS, CROP_ORDER, DAYS_PER_SEASON, GOAL_COINS, PLOT_GAP_X,
  PLOT_GAP_Y, PLOT_H, PLOT_W, ROWS, SEASONS, TOOLS, VIEW_HEIGHT, VIEW_WIDTH,
} from './config.js';
import { dayInSeason, isReady, readyCount, seasonOf, stageOf } from './rules.js';

export const SCREEN_TITLE = 'title';
export const SCREEN_PLAY = 'play';
export const SCREEN_PAUSED = 'paused';
export const SCREEN_OVER = 'over';

const PANEL_X = 984;
const PANEL_W = 272;
const TOOLBAR_Y = 632;
const TOOLBAR_H = 76;

function plotRect(index) {
  const col = index % COLS;
  const row = Math.floor(index / COLS);
  return {
    x: BED_X + col * (PLOT_W + PLOT_GAP_X),
    y: BED_Y + row * (PLOT_H + PLOT_GAP_Y),
    w: PLOT_W,
    h: PLOT_H,
  };
}

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function leaf(ctx, x, y, size, color, angle) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(angle);
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.ellipse(0, -size / 2, size / 3, size / 2, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

/** The plant itself, drawn for its crop and growth stage, centred at (x, y). */
export function drawPlant(ctx, cropId, stage, cx, baseY) {
  const crop = CROPS[cropId];
  if (stage === 0) {
    ctx.fillStyle = '#f5e6c8';
    for (const dx of [-14, 0, 14]) {
      ctx.beginPath();
      ctx.arc(cx + dx, baseY - 4, 3, 0, Math.PI * 2);
      ctx.fill();
    }
    return;
  }
  const stemH = stage === 1 ? 14 : stage === 2 ? 30 : 38;
  ctx.strokeStyle = '#2e7d32';
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.moveTo(cx, baseY);
  ctx.lineTo(cx, baseY - stemH);
  ctx.stroke();
  if (stage === 1) {
    leaf(ctx, cx - 6, baseY - stemH + 4, 14, crop.sprout, -0.7);
    leaf(ctx, cx + 6, baseY - stemH + 4, 14, crop.sprout, 0.7);
    return;
  }
  leaf(ctx, cx - 12, baseY - 16, 22, crop.sprout, -0.8);
  leaf(ctx, cx + 12, baseY - 18, 22, crop.sprout, 0.8);
  leaf(ctx, cx, baseY - 26, 20, crop.sprout, 0);
  if (stage === 2) {
    ctx.fillStyle = crop.sprout;
    ctx.beginPath();
    ctx.arc(cx - 16, baseY - 8, 5, 0, Math.PI * 2);
    ctx.arc(cx + 16, baseY - 8, 5, 0, Math.PI * 2);
    ctx.fill();
    return;
  }
  ctx.fillStyle = crop.fruit;
  if (crop.fruitShape === 'round') {
    for (const [dx, dy] of [[-14, -30], [10, -36], [0, -20]]) {
      ctx.beginPath();
      ctx.arc(cx + dx, baseY + dy, 9, 0, Math.PI * 2);
      ctx.fill();
    }
  } else if (crop.fruitShape === 'root') {
    leaf(ctx, cx - 8, baseY - 44, 20, crop.sprout, -0.5);
    leaf(ctx, cx + 8, baseY - 44, 20, crop.sprout, 0.5);
    ctx.beginPath();
    ctx.moveTo(cx - 7, baseY - 34);
    ctx.lineTo(cx + 7, baseY - 34);
    ctx.lineTo(cx, baseY - 12);
    ctx.closePath();
    ctx.fill();
  } else if (crop.fruitShape === 'pumpkin') {
    ctx.beginPath();
    ctx.ellipse(cx, baseY - 18, 24, 18, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#c96a1e';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(cx, baseY - 36);
    ctx.quadraticCurveTo(cx - 4, baseY - 18, cx, baseY - 2);
    ctx.moveTo(cx, baseY - 36);
    ctx.quadraticCurveTo(cx + 4, baseY - 18, cx, baseY - 2);
    ctx.stroke();
  } else if (crop.fruitShape === 'berry') {
    for (const [dx, dy] of [[-12, -28], [12, -30], [0, -38], [-4, -20], [10, -18]]) {
      ctx.beginPath();
      ctx.arc(cx + dx, baseY + dy, 6, 0, Math.PI * 2);
      ctx.fill();
    }
  } else if (crop.fruitShape === 'corn') {
    ctx.fillStyle = '#f7c948';
    roundRect(ctx, cx - 8, baseY - 52, 16, 30, 8);
    ctx.fill();
    ctx.strokeStyle = '#2e7d32';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(cx - 8, baseY - 52);
    ctx.lineTo(cx - 16, baseY - 62);
    ctx.moveTo(cx + 8, baseY - 52);
    ctx.lineTo(cx + 16, baseY - 62);
    ctx.stroke();
  } else {
    for (const [dx, dy, angle] of [[-12, -26, -0.5], [8, -32, 0.4], [0, -18, 0.1]]) {
      ctx.save();
      ctx.translate(cx + dx, baseY + dy);
      ctx.rotate(angle);
      ctx.beginPath();
      ctx.ellipse(0, 0, 4, 11, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }
  }
}

/** A caterpillar pest, drawn as green segments on the plot. */
function drawPest(ctx, x, y) {
  ctx.fillStyle = '#7cb342';
  for (let i = 0; i < 4; i += 1) {
    ctx.beginPath();
    ctx.arc(x + i * 11, y + Math.sin(i * 1.2) * 3, 8 - i, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.fillStyle = '#1b5e20';
  ctx.beginPath();
  ctx.arc(x + 34, y - 3, 2, 0, Math.PI * 2);
  ctx.fill();
}

/** The gardener: a small figure with a straw hat, holding the selected tool. */
function drawGardener(ctx, x, y, tool, seed) {
  ctx.fillStyle = '#8d6e63';
  roundRect(ctx, x - 11, y - 34, 22, 30, 8);
  ctx.fill();
  ctx.fillStyle = '#f2c89b';
  ctx.beginPath();
  ctx.arc(x, y - 42, 11, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#f2d06b';
  ctx.beginPath();
  ctx.ellipse(x, y - 50, 16, 5, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#8d6e63';
  ctx.beginPath();
  ctx.arc(x, y - 48, 8, Math.PI, 0);
  ctx.fill();
  ctx.strokeStyle = '#5d4037';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(x - 10, y - 30);
  ctx.lineTo(x - 2, y - 6);
  ctx.moveTo(x + 10, y - 30);
  ctx.lineTo(x + 2, y - 6);
  ctx.stroke();
  // The tool in hand: a blue watering can, a basket, a hoe, or a seed packet.
  ctx.save();
  ctx.translate(x + 16, y - 24);
  if (tool === 'can') {
    ctx.fillStyle = '#2f80ed';
    roundRect(ctx, 0, -6, 18, 14, 4);
    ctx.fill();
    ctx.strokeStyle = '#2f80ed';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(18, 0);
    ctx.lineTo(30, -8);
    ctx.stroke();
    ctx.fillStyle = '#7ec8f7';
    for (let i = 0; i < 3; i += 1) {
      ctx.beginPath();
      ctx.arc(33 + i * 2, -11 + i * 4, 2, 0, Math.PI * 2);
      ctx.fill();
    }
  } else if (tool === 'basket') {
    ctx.fillStyle = '#b07a3f';
    roundRect(ctx, 0, -4, 20, 12, 3);
    ctx.fill();
    ctx.strokeStyle = '#7a4a21';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(10, -4, 9, Math.PI, 0);
    ctx.stroke();
  } else if (tool === 'hoe') {
    ctx.strokeStyle = '#7a4a21';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(0, 8);
    ctx.lineTo(16, -12);
    ctx.stroke();
    ctx.fillStyle = '#9e9e9e';
    ctx.beginPath();
    ctx.moveTo(16, -12);
    ctx.lineTo(26, -8);
    ctx.lineTo(22, -2);
    ctx.lineTo(14, -6);
    ctx.closePath();
    ctx.fill();
  } else {
    ctx.fillStyle = CROPS[seed].fruit;
    roundRect(ctx, 0, -12, 16, 18, 2);
    ctx.fill();
    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 9px sans-serif';
    ctx.fillText('BENIH', 1, -2);
  }
  ctx.restore();
}

function drawTopBar(ctx, state) {
  const season = SEASONS[seasonOf(state.day)];
  ctx.fillStyle = '#2e4a2b';
  ctx.fillRect(0, 0, VIEW_WIDTH, 64);
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 26px sans-serif';
  ctx.fillText('🌱 KEBUN PUSPA', 20, 30);
  ctx.font = '15px sans-serif';
  ctx.fillStyle = '#ffe082';
  ctx.fillText(state.message, 20, 52);
  ctx.font = 'bold 20px sans-serif';
  ctx.fillStyle = '#ffd54f';
  ctx.fillText(`🪙 ${state.coins} koin`, 700, 30);
  ctx.fillStyle = '#ffffff';
  ctx.font = '17px sans-serif';
  ctx.fillText(`Hari ${state.day}/${state.totalDays} • ${season.name} • ${state.weather}`, 700, 52);
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 16px sans-serif';
  ctx.fillText(`Target ${GOAL_COINS} koin`, 1060, 30);
  const progress = Math.min(1, state.coins / GOAL_COINS);
  ctx.fillStyle = '#1b3319';
  roundRect(ctx, 1060, 38, 200, 12, 6);
  ctx.fill();
  ctx.fillStyle = '#ffd54f';
  roundRect(ctx, 1060, 38, 200 * progress, 12, 6);
  ctx.fill();
}

function drawPlot(ctx, state, index) {
  const plot = state.plots[index];
  const rect = plotRect(index);
  const wet = plot.water >= 50;
  ctx.fillStyle = plot.tilled ? (wet ? '#5d4037' : '#8d6e63') : '#9ccc65';
  roundRect(ctx, rect.x, rect.y, rect.w, rect.h, 10);
  ctx.fill();
  if (plot.tilled) {
    ctx.strokeStyle = 'rgba(0,0,0,0.18)';
    ctx.lineWidth = 2;
    for (let i = 1; i < 4; i += 1) {
      ctx.beginPath();
      ctx.moveTo(rect.x + 10, rect.y + (rect.h / 4) * i);
      ctx.lineTo(rect.x + rect.w - 10, rect.y + (rect.h / 4) * i);
      ctx.stroke();
    }
  }
  if (!plot.tilled) {
    ctx.fillStyle = 'rgba(255,255,255,0.25)';
    ctx.font = '13px sans-serif';
    ctx.fillText('rumput — cangkul dulu (Q)', rect.x + 10, rect.y + 20);
  }
  if (plot.crop) {
    const cx = rect.x + rect.w / 2;
    drawPlant(ctx, plot.crop, stageOf(plot), cx, rect.y + rect.h - 22);
    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 13px sans-serif';
    ctx.fillText(CROPS[plot.crop].name, rect.x + 8, rect.y + 18);
    if (isReady(plot)) {
      ctx.fillStyle = '#ffd54f';
      roundRect(ctx, rect.x + rect.w - 62, rect.y + 6, 54, 20, 10);
      ctx.fill();
      ctx.fillStyle = '#5d4037';
      ctx.font = 'bold 12px sans-serif';
      ctx.fillText('PANEN!', rect.x + rect.w - 56, rect.y + 20);
    }
    if (plot.water < 20) {
      ctx.strokeStyle = '#4e342e';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.moveTo(rect.x + 20, rect.y + rect.h - 10);
      ctx.lineTo(rect.x + 34, rect.y + rect.h - 18);
      ctx.moveTo(rect.x + 60, rect.y + rect.h - 8);
      ctx.lineTo(rect.x + 74, rect.y + rect.h - 16);
      ctx.stroke();
      ctx.fillStyle = '#ffcc80';
      ctx.font = 'bold 12px sans-serif';
      ctx.fillText('💧 haus!', rect.x + rect.w - 58, rect.y + rect.h - 8);
    } else {
      ctx.fillStyle = '#7ec8f7';
      ctx.font = '13px sans-serif';
      const drops = plot.water >= 80 ? '💧💧💧' : plot.water >= 40 ? '💧💧' : '💧';
      ctx.fillText(drops, rect.x + rect.w - 52, rect.y + rect.h - 8);
    }
  }
  if (plot.pest) drawPest(ctx, rect.x + 30, rect.y + 34);
  if (state.cursor === index) {
    ctx.strokeStyle = '#ffd54f';
    ctx.lineWidth = 4;
    roundRect(ctx, rect.x - 2, rect.y - 2, rect.w + 4, rect.h + 4, 12);
    ctx.stroke();
  }
}

function drawCalendar(ctx, state) {
  const x = PANEL_X;
  let y = 84;
  ctx.fillStyle = '#fff8e1';
  roundRect(ctx, x, y, PANEL_W, 150, 12);
  ctx.fill();
  ctx.fillStyle = '#5d4037';
  ctx.font = 'bold 17px sans-serif';
  ctx.fillText('📅 KALENDER MUSIM', x + 14, y + 24);
  const season = seasonOf(state.day);
  const inSeason = dayInSeason(state.day);
  SEASONS.forEach((item, s) => {
    const rowY = y + 44 + s * 26;
    ctx.fillStyle = s === season ? '#3e2723' : '#8d6e63';
    ctx.font = (s === season ? 'bold ' : '') + '14px sans-serif';
    ctx.fillText(item.name, x + 14, rowY);
    for (let d = 0; d < DAYS_PER_SEASON; d += 1) {
      const dotX = x + 92 + d * 24;
      const done = s < season || (s === season && d < inSeason - 1);
      const today = s === season && d === inSeason - 1;
      ctx.fillStyle = today ? '#ffd54f' : done ? item.color : '#ffffff';
      ctx.strokeStyle = item.color;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(dotX, rowY - 4, today ? 9 : 7, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    }
  });
  return y + 150;
}

function drawInventory(ctx, state, topY) {
  const x = PANEL_X;
  const y = topY + 12;
  ctx.fillStyle = '#e8f5e9';
  roundRect(ctx, x, y, PANEL_W, 196, 12);
  ctx.fill();
  ctx.fillStyle = '#2e4a2b';
  ctx.font = 'bold 17px sans-serif';
  ctx.fillText('🎒 BENIH & PANEN', x + 14, y + 24);
  ctx.font = '14px sans-serif';
  CROP_ORDER.forEach((cropId, i) => {
    const rowY = y + 48 + i * 24;
    const crop = CROPS[cropId];
    ctx.fillStyle = crop.fruit;
    ctx.beginPath();
    ctx.arc(x + 22, rowY - 4, 7, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#3e2723';
    ctx.fillText(`${crop.name}  x${state.seeds[cropId]}  •  panen ${state.harvest[cropId]}`, x + 36, rowY);
    ctx.fillStyle = '#8d6e63';
    ctx.fillText(`beli ${crop.seedPrice}🪙`, x + 196, rowY);
  });
  return y + 196;
}

function drawHand(ctx, state, topY) {
  const x = PANEL_X;
  const y = topY + 12;
  ctx.fillStyle = '#e3f2fd';
  roundRect(ctx, x, y, PANEL_W, 92, 12);
  ctx.fill();
  const toolName = state.tool === 'seeds' ? `Benih ${CROPS[state.seed].name}` : TOOLS[state.tool].name;
  ctx.fillStyle = '#1565c0';
  ctx.font = 'bold 17px sans-serif';
  ctx.fillText('✋ DI TANGAN', x + 14, y + 24);
  ctx.fillStyle = '#3e2723';
  ctx.font = 'bold 20px sans-serif';
  ctx.fillText(toolName, x + 14, y + 52);
  ctx.font = '13px sans-serif';
  ctx.fillStyle = '#5d4037';
  const hint = state.tool === 'seeds'
    ? 'Klik bedengan kosong untuk menanam.'
    : state.tool === 'can'
      ? 'Klik tanaman untuk menyiram.'
      : state.tool === 'hoe'
        ? 'Klik rumput untuk menggali.'
        : 'Klik tanaman matang untuk panen.';
  ctx.fillText(hint, x + 14, y + 74);
}

/** Toolbar buttons, returned as hit zones so the main loop can answer clicks. */
export function toolbarZones(state) {
  const zones = [];
  let x = 24;
  const buttons = [
    { kind: 'tool', arg: 'hoe', label: '🔨 Cangkul (Q)' },
    { kind: 'tool', arg: 'can', label: '💧 Gembor (W)' },
    { kind: 'tool', arg: 'basket', label: '🧺 Keranjang (B)' },
  ];
  for (const button of buttons) {
    zones.push({ x, y: TOOLBAR_Y, w: 150, h: 44, ...button, selected: state.tool === button.arg });
    x += 160;
  }
  CROP_ORDER.forEach((cropId, i) => {
    zones.push({
      x, y: TOOLBAR_Y, w: 62, h: 44, kind: 'seed', arg: cropId,
      label: `${i + 1} ${CROPS[cropId].name.slice(0, 4)}`,
      selected: state.tool === 'seeds' && state.seed === cropId,
    });
    x += 70;
  });
  zones.push({ x: x + 8, y: TOOLBAR_Y, w: 170, h: 44, kind: 'endday', label: '🌙 Akhiri Hari (E)', selected: false });
  return zones;
}

/** Inventory buy rows as hit zones (click a seed row to buy one pouch). */
export function buyZones(state) {
  const topY = 84 + 150 + 12;
  return CROP_ORDER.map((cropId, i) => ({
    x: PANEL_X, y: topY + 48 + i * 24 - 16, w: PANEL_W, h: 24, kind: 'buy', arg: cropId,
  }));
}

function drawToolbar(ctx, state) {
  ctx.fillStyle = '#2e4a2b';
  ctx.fillRect(0, TOOLBAR_Y - 8, VIEW_WIDTH, TOOLBAR_H + 8);
  for (const zone of toolbarZones(state)) {
    ctx.fillStyle = zone.selected ? '#ffd54f' : '#ffffff';
    roundRect(ctx, zone.x, zone.y, zone.w, zone.h, 10);
    ctx.fill();
    ctx.fillStyle = '#3e2723';
    ctx.font = 'bold 14px sans-serif';
    ctx.fillText(zone.label, zone.x + 10, zone.y + 27);
  }
  ctx.fillStyle = '#c8e6c9';
  ctx.font = '14px sans-serif';
  ctx.fillText(`Ditanam: ${state.planted} • Disiram: ${state.watered} • Dipanen: ${state.harvested} • Siap panen: ${readyCount(state)}`, 24, TOOLBAR_Y + 62);
}

function drawOverlay(ctx, title, lines, accent) {
  ctx.fillStyle = 'rgba(20, 40, 20, 0.82)';
  ctx.fillRect(0, 0, VIEW_WIDTH, VIEW_HEIGHT);
  ctx.fillStyle = '#fff8e1';
  roundRect(ctx, 290, 150, 700, 420, 18);
  ctx.fill();
  ctx.fillStyle = accent;
  ctx.font = 'bold 44px sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText(title, VIEW_WIDTH / 2, 230);
  ctx.fillStyle = '#3e2723';
  ctx.font = '19px sans-serif';
  lines.forEach((line, i) => ctx.fillText(line, VIEW_WIDTH / 2, 285 + i * 34));
  ctx.textAlign = 'left';
}

/** Paint one frame: `screen` is title, play, paused or over. */
export function draw(ctx, state, screen, best) {
  const season = SEASONS[seasonOf(state.day)];
  ctx.fillStyle = season.sky;
  ctx.fillRect(0, 0, VIEW_WIDTH, VIEW_HEIGHT);
  drawTopBar(ctx, state);
  for (let index = 0; index < state.plots.length; index += 1) drawPlot(ctx, state, index);
  const cursorRect = plotRect(state.cursor);
  drawGardener(ctx, cursorRect.x + cursorRect.w / 2, cursorRect.y + cursorRect.h - 8, state.tool, state.seed);
  const afterCalendar = drawCalendar(ctx, state);
  const afterInventory = drawInventory(ctx, state, afterCalendar);
  drawHand(ctx, state, afterInventory);
  drawToolbar(ctx, state);
  if (screen === SCREEN_TITLE) {
    drawOverlay(ctx, '🌱 KEBUN PUSPA', [
      'Rawat kebunmu selama 28 hari, empat musim.',
      'Cangkul bedengan, tanam benih, siram tiap hari,',
      'panen saat matang — dan jual di musim yang tepat (x2 koin!).',
      'Tomat • Wortel • Labu • Stroberi • Jagung • Cabai',
      'Klik / Spasi: mulai  •  Q/W/B: alat  •  1-6: benih  •  E: akhiri hari',
    ], '#2e7d32');
  } else if (screen === SCREEN_PAUSED) {
    drawOverlay(ctx, '⏸ JEDA', ['Kebunmu menunggu. Tekan P untuk lanjut.', ''], '#5d4037');
  } else if (screen === SCREEN_OVER) {
    drawOverlay(ctx, state.won ? '🎉 PANEN RAYA!' : '🍂 MUSIM BERAKHIR', [
      `Koin akhir: ${state.coins} (target ${GOAL_COINS})`,
      `Ditanam ${state.planted} • Dipanen ${state.harvested} • Terjual ${state.sold} koin`,
      `Skor terbaik: ${best}`,
      'Tekan Spasi untuk berkebun lagi.',
    ], state.won ? '#2e7d32' : '#8d6e63');
  }
}

/** Create the renderer bound to a canvas element. */
export function createRenderer(canvas) {
  canvas.width = VIEW_WIDTH;
  canvas.height = VIEW_HEIGHT;
  const ctx = canvas.getContext('2d');
  return {
    draw(state, screen, best) {
      draw(ctx, state, screen, best);
    },
  };
}
