// Kebun Puspa — keyboard and mouse input.
// One file, one job: turning key presses and clicks into game actions.
import { BED_X, BED_Y, COLS, CROP_ORDER, PLOT_GAP_X, PLOT_GAP_Y, PLOT_H, PLOT_W, ROWS } from './config.js';

export const ACTION_CONFIRM = 1;
export const ACTION_END_DAY = 2;
export const ACTION_PAUSE = 4;
export const ACTION_MUTE = 8;

/** Which plot, if any, sits under a canvas point (canvas coordinates). */
export function plotAt(x, y) {
  const col = Math.floor((x - BED_X) / (PLOT_W + PLOT_GAP_X));
  const row = Math.floor((y - BED_Y) / (PLOT_H + PLOT_GAP_Y));
  if (col < 0 || col >= COLS || row < 0 || row >= ROWS) return -1;
  const insideX = x - BED_X - col * (PLOT_W + PLOT_GAP_X);
  const insideY = y - BED_Y - row * (PLOT_H + PLOT_GAP_Y);
  if (insideX > PLOT_W || insideY > PLOT_H) return -1;
  return row * COLS + col;
}

/**
 * Listen on the canvas and the keyboard. `hooks` receives the plain actions:
 * onPlot(index), onTool(tool), onSeed(cropId), onBuy(cropId), onEndDay(),
 * onConfirm(), onPause(), onMute(). Returns { takeActions, destroy }.
 */
export function createInput(canvas, hooks) {
  let queued = 0;
  let cursor = 0;

  function canvasPoint(event) {
    const rect = canvas.getBoundingClientRect();
    return {
      x: ((event.clientX - rect.left) / rect.width) * canvas.width,
      y: ((event.clientY - rect.top) / rect.height) * canvas.height,
    };
  }

  function onClick(event) {
    const point = canvasPoint(event);
    const plot = plotAt(point.x, point.y);
    if (plot >= 0) {
      hooks.onPlot(plot);
      return;
    }
    hooks.onHudClick(point.x, point.y);
  }

  function onKey(event) {
    const key = event.key.toLowerCase();
    if (key === 'arrowleft' || key === 'a') {
      cursor = Math.max(0, cursor - 1);
      hooks.onCursor(cursor);
      event.preventDefault();
    } else if (key === 'arrowright' || key === 'd') {
      cursor = Math.min(COLS * ROWS - 1, cursor + 1);
      hooks.onCursor(cursor);
      event.preventDefault();
    } else if (key === 'arrowup' || key === 'w') {
      cursor = Math.max(0, cursor - COLS);
      hooks.onCursor(cursor);
      event.preventDefault();
    } else if (key === 'arrowdown' || key === 's') {
      cursor = Math.min(COLS * ROWS - 1, cursor + COLS);
      hooks.onCursor(cursor);
      event.preventDefault();
    } else if (key === ' ') {
      queued |= ACTION_CONFIRM;
      event.preventDefault();
    } else if (key === 'e') {
      queued |= ACTION_END_DAY;
    } else if (key === 'p') {
      queued |= ACTION_PAUSE;
    } else if (key === 'm') {
      queued |= ACTION_MUTE;
    } else if (key === 'q') {
      hooks.onTool('hoe');
    } else if (key === 'c') {
      hooks.onTool('can');
    } else if (key === 'b') {
      hooks.onTool('basket');
    } else if (key >= '1' && key <= '6') {
      hooks.onSeed(CROP_ORDER[Number(key) - 1]);
    }
  }

  canvas.addEventListener('click', onClick);
  window.addEventListener('keydown', onKey);

  return {
    takeActions() {
      const actions = queued;
      queued = 0;
      return actions;
    },
    setCursor(index) {
      cursor = index;
    },
    destroy() {
      canvas.removeEventListener('click', onClick);
      window.removeEventListener('keydown', onKey);
    },
  };
}
