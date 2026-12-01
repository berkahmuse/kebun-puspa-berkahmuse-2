// Kebun Puspa — boot and the one loop.
// Input is read every frame, days advance only when the player ends one, and the
// renderer paints what is there. Screens: title, play, paused, game over.
//
// ?seed=N fixes the weather and pest rolls. ?shot=cover|plant|harvest|autumn
// (with &seed=N) stages that scene instead of running the loop, paints it twice
// and sets window.__shotReady for a screenshot.
import { BEST_KEY } from './config.js';
import { createAudio } from './audio.js';
import { createInput, ACTION_CONFIRM, ACTION_END_DAY, ACTION_MUTE, ACTION_PAUSE } from './input.js';
import { createRandom } from './random.js';
import { buySeed, endDay, EVENT_DAY, EVENT_HARVESTED, EVENT_OVER, EVENT_PLANTED, EVENT_WATERED, useToolOn } from './rules.js';
import { buyZones, createRenderer, SCREEN_OVER, SCREEN_PAUSED, SCREEN_PLAY, SCREEN_TITLE, toolbarZones } from './render.js';
import { stageShot } from './shots.js';
import { createState, resetState } from './state.js';

const params = new URLSearchParams(window.location.search);
const shot = params.get('shot');
const seedParam = Number.parseInt(params.get('seed') ?? '', 10);
const seed = Number.isInteger(seedParam) ? seedParam : Math.floor(Math.random() * 4294967296);

const canvas = document.getElementById('game');
const status = document.getElementById('status');
const state = createState();
const rng = createRandom(seed);
const renderer = createRenderer(canvas);
const audio = createAudio();

function readBest() {
  try {
    return Number.parseInt(window.localStorage.getItem(BEST_KEY) ?? '0', 10) || 0;
  } catch {
    return 0;
  }
}

function saveBest(value) {
  try {
    window.localStorage.setItem(BEST_KEY, String(value));
  } catch {
    // Storage can be off: the best score then lasts this visit only.
  }
}

function playSound(events) {
  if (state.muted) return;
  if (events & EVENT_HARVESTED) audio.harvest();
  else if (events & EVENT_PLANTED) audio.plant();
  else if (events & EVENT_WATERED) audio.water();
  else if (events & EVENT_DAY) audio.day();
}

function runShot(name) {
  const scene = stageShot(name, state, seed);
  let painted = 0;
  function paint() {
    renderer.draw(state, scene.screen, readBest());
    painted += 1;
    if (painted < 2) requestAnimationFrame(paint);
    else window.__shotReady = true;
  }
  requestAnimationFrame(paint);
}

function runGame() {
  let screen = SCREEN_TITLE;
  let best = readBest();
  const input = createInput(canvas, {
    onPlot(index) {
      if (screen !== SCREEN_PLAY) return;
      state.cursor = index;
      input.setCursor(index);
      playSound(useToolOn(state, index));
      announce(state.message);
    },
    onCursor(index) {
      state.cursor = index;
    },
    onTool(tool) {
      if (screen !== SCREEN_PLAY) return;
      state.tool = tool;
      announce(`${tool === 'hoe' ? 'Cangkul' : tool === 'can' ? 'Gembor' : 'Keranjang'} di tangan.`);
    },
    onSeed(cropId) {
      if (screen !== SCREEN_PLAY) return;
      state.tool = 'seeds';
      state.seed = cropId;
      announce(`Benih dipilih. Klik bedengan kosong untuk menanam.`);
    },
    onHudClick(x, y) {
      if (screen !== SCREEN_PLAY) return;
      for (const zone of toolbarZones(state)) {
        if (x >= zone.x && x <= zone.x + zone.w && y >= zone.y && y <= zone.y + zone.h) {
          if (zone.kind === 'tool') state.tool = zone.arg;
          else if (zone.kind === 'seed') {
            state.tool = 'seeds';
            state.seed = zone.arg;
          } else if (zone.kind === 'endday') endDayNow();
          return;
        }
      }
      for (const zone of buyZones(state)) {
        if (x >= zone.x && x <= zone.x + zone.w && y >= zone.y && y <= zone.y + zone.h) {
          if (buySeed(state, zone.arg)) audio.plant();
          else audio.error();
          announce(state.message);
          return;
        }
      }
    },
  });

  function announce(message) {
    status.textContent = message;
  }

  function endDayNow() {
    const events = endDay(state, rng);
    playSound(events);
    if (events & EVENT_OVER) {
      screen = SCREEN_OVER;
      if (state.coins > best) {
        best = state.coins;
        saveBest(best);
      }
    }
    announce(state.message);
  }

  function startGame() {
    resetState(state);
    screen = SCREEN_PLAY;
    announce('Kebun baru! Cangkul bedengan (Q), tanam benih (1-6), siram (W).');
  }

  function handleActions() {
    const actions = input.takeActions();
    if (actions & ACTION_MUTE) {
      state.muted = !state.muted;
      announce(state.muted ? 'Suara mati.' : 'Suara hidup.');
    }
    if (actions & ACTION_PAUSE && screen === SCREEN_PLAY) {
      screen = SCREEN_PAUSED;
      announce('Jeda.');
    } else if (actions & (ACTION_PAUSE | ACTION_CONFIRM) && screen === SCREEN_PAUSED) {
      screen = SCREEN_PLAY;
      announce('Lanjut berkebun.');
    } else if (actions & ACTION_CONFIRM && (screen === SCREEN_TITLE || screen === SCREEN_OVER)) {
      startGame();
    } else if (actions & ACTION_CONFIRM && screen === SCREEN_PLAY) {
      playSound(useToolOn(state, state.cursor));
      announce(state.message);
    } else if (actions & ACTION_END_DAY && screen === SCREEN_PLAY) {
      endDayNow();
    }
  }

  function frame() {
    requestAnimationFrame(frame);
    handleActions();
    renderer.draw(state, screen, best);
  }

  document.addEventListener('visibilitychange', () => {
    if (document.hidden && screen === SCREEN_PLAY) {
      screen = SCREEN_PAUSED;
      announce('Jeda.');
    }
  });

  announce('Kebun Puspa. Tekan Spasi atau klik untuk mulai.');
  requestAnimationFrame(frame);
}

if (shot) runShot(shot);
else runGame();
