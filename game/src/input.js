// Sunsprout Valley — mouse and keyboard input.
// Hit-tests the canvas: plots, seed rows, buy buttons, basket, well,
// end-day button and the tool bar. Keyboard shortcuts mirror the tools.
import { LAYOUT, plotRect } from './render.js';
import { BEDS, PLOTS_PER_BED, CROP_ORDER } from './config.js';

export function pointIn(r, x, y) {
  return x >= r.x && x <= r.x + r.w && y >= r.y && y <= r.y + r.h;
}

export function plotAtPoint(x, y) {
  for (let b = 0; b < BEDS; b++) {
    for (let p = 0; p < PLOTS_PER_BED; p++) {
      if (pointIn(plotRect(b, p), x, y)) return { bed: b, plot: p };
    }
  }
  return null;
}

// Which seed row (if any) sits under this point in the left panel?
export function seedRowAtPoint(x, y) {
  const L = LAYOUT;
  for (let i = 0; i < CROP_ORDER.length; i++) {
    const rowY = L.topH + 52 + i * 62;
    if (pointIn({ x: L.leftX + 6, y: rowY - 4, w: L.leftW - 12, h: 56 }, x, y)) {
      return { crop: CROP_ORDER[i], buy: x >= L.leftX + 132 && x <= L.leftX + 180 };
    }
  }
  return null;
}

export function sellButtonAtPoint(x, y, garden) {
  // Recomputed the same way render.js lays the basket out.
  const L = LAYOUT;
  let by = L.topH + 58;
  const keys = Object.keys(garden.basket).filter((k) => garden.basket[k] > 0);
  by += keys.length === 0 ? 56 : keys.length * 30;
  return pointIn({ x: L.rightX + 14, y: by + 30, w: L.rightW - 28, h: 34 }, x, y);
}

export function wellAtPoint(x, y, garden) {
  const L = LAYOUT;
  let by = L.topH + 58;
  const keys = Object.keys(garden.basket).filter((k) => garden.basket[k] > 0);
  by += keys.length === 0 ? 56 : keys.length * 30;
  const wellY = by + 84;
  return pointIn({ x: L.rightX + 14, y: wellY, w: L.rightW - 28, h: 80 }, x, y);
}

export function endDayAtPoint(x, y, garden) {
  const L = LAYOUT;
  let by = L.topH + 58;
  const keys = Object.keys(garden.basket).filter((k) => garden.basket[k] > 0);
  by += keys.length === 0 ? 56 : keys.length * 30;
  const endY = by + 84 + 96;
  return pointIn({ x: L.rightX + 14, y: endY, w: L.rightW - 28, h: 44 }, x, y);
}

export function toolButtonAtPoint(x, y) {
  const L = LAYOUT;
  const ids = ['water', 'harvest', 'shovel'];
  for (let i = 0; i < ids.length; i++) {
    const bx = L.bedsX + 16 + i * 210;
    if (pointIn({ x: bx, y: L.toolbarY + 10, w: 196, h: 40 }, x, y)) return ids[i];
  }
  return null;
}

export function titleButtonAtPoint(x, y) {
  return pointIn({ x: 1280 / 2 - 160, y: 350, w: 320, h: 56 }, x, y);
}

// Keyboard: 1-5 pick a seed, W can, H harvest, X shovel, Space end day,
// M mute, R restart. Returns a command string or null.
export function keyCommand(event) {
  const k = event.key.toLowerCase();
  if (k >= '1' && k <= '5') return { type: 'seed', index: Number(k) - 1 };
  if (k === 'w') return { type: 'tool', tool: 'water' };
  if (k === 'h') return { type: 'tool', tool: 'harvest' };
  if (k === 'x') return { type: 'tool', tool: 'shovel' };
  if (k === ' ') return { type: 'endDay' };
  if (k === 'm') return { type: 'mute' };
  if (k === 'r') return { type: 'restart' };
  if (k === 'escape') return { type: 'escape' };
  return null;
}
