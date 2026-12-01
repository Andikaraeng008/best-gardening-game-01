// Sunsprout Valley — boot, game loop and event wiring.
// Clicks flow: panels first, then the tool bar, then the garden beds.
// The ?test=1 hook plays a scripted game and reports the result, so a
// headless browser can prove the game works without a human hand.
import { CROPS, CROP_ORDER, CAN_CAPACITY } from './config.js';
import { newGarden, seasonOf, weatherFor, basketTotal, scoreOf } from './state.js';
import { plantSeed, waterPlot, refillCan, harvestPlot, pullWeed, buySeed, sellBasket, endDay, priceOf } from './garden.js';
import { render, VIEW_W, VIEW_H, plotRect } from './render.js';
import { plotAtPoint, seedRowAtPoint, sellButtonAtPoint, wellAtPoint, endDayAtPoint, toolButtonAtPoint, titleButtonAtPoint, keyCommand } from './input.js';
import { applyShot } from './shots.js';
import * as audio from './audio.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
canvas.width = VIEW_W;
canvas.height = VIEW_H;

const params = new URLSearchParams(location.search);
const seed = Number(params.get('seed') || 20261202);
let garden = newGarden(seed);
garden.weather = weatherFor(1, seed);

const view = {
  tool: 'plant',
  selectedCrop: 'radish',
  hover: null,
  mouse: null,
  particles: [],
  toast: '',
  toastUntil: 0,
  overlay: 'title',
  daySummary: null,
  time: 0,
};

function say(message, ms = 2600) {
  view.toast = message;
  view.toastUntil = view.time + ms;
}

function burst(x, y, color, n = 10) {
  for (let i = 0; i < n; i++) {
    const a = Math.random() * Math.PI * 2;
    const speed = 30 + Math.random() * 70;
    view.particles.push({
      x, y,
      vx: Math.cos(a) * speed, vy: Math.sin(a) * speed - 30,
      life: 500 + Math.random() * 300, maxLife: 800,
      color, size: 2 + Math.random() * 3,
    });
  }
}

function canvasPoint(event) {
  const rect = canvas.getBoundingClientRect();
  return {
    x: ((event.clientX - rect.left) / rect.width) * VIEW_W,
    y: ((event.clientY - rect.top) / rect.height) * VIEW_H,
  };
}

function doPlant(bed, plot) {
  const res = plantSeed(garden, bed, plot, view.selectedCrop);
  if (res.ok) {
    const r = plotRect(bed, plot);
    burst(r.x + r.w / 2, r.y + r.h - 20, '#8fd07a', 12);
    audio.soundPlant();
  } else {
    audio.soundNope();
  }
  say(res.why);
}

function doWater(bed, plot) {
  const res = waterPlot(garden, bed, plot);
  if (res.ok) {
    const r = plotRect(bed, plot);
    burst(r.x + r.w / 2, r.y + r.h - 20, '#4d9de0', 14);
    audio.soundWater();
  } else {
    audio.soundNope();
  }
  say(res.why);
}

function doHarvest(bed, plot) {
  const res = harvestPlot(garden, bed, plot);
  if (res.ok) {
    const r = plotRect(bed, plot);
    burst(r.x + r.w / 2, r.y + r.h - 30, '#ffd94d', 14);
    audio.soundHarvest();
  } else {
    audio.soundNope();
  }
  say(res.why);
}

function doShovel(bed, plot) {
  const res = pullWeed(garden, bed, plot);
  if (res.ok) {
    const r = plotRect(bed, plot);
    burst(r.x + r.w / 2, r.y + r.h - 20, '#5d7a3a', 10);
    audio.soundWeed();
  } else {
    audio.soundNope();
  }
  say(res.why);
}

function doEndDay() {
  const readyBefore = garden.plots.flat().filter((p) => p.crop && p.growth >= 1).length;
  const res = endDay(garden);
  if (!res.ok) { say(res.why); return; }
  const season = seasonOf(garden.day);
  const lines = [];
  if (garden.over) {
    view.overlay = 'final';
    audio.soundFanfare();
    return;
  }
  lines.push(res.why);
  lines.push(`Tomorrow's weather: ${garden.weather === 'rain' ? 'Rain — free watering!' : garden.weather}.`);
  for (const e of res.events || []) lines.push(e);
  const readyNow = garden.plots.flat().filter((p) => p.crop && p.growth >= 1).length;
  if (readyNow > readyBefore) lines.push(`${readyNow - readyBefore} crop${readyNow - readyBefore > 1 ? 's' : ''} ripened overnight.`);
  if (readyNow > 0) lines.push(`${readyNow} ripe crop${readyNow > 1 ? 's' : ''} waiting in the beds.`);
  view.daySummary = { day: garden.day, season: season.name, weather: garden.weather, lines };
  view.overlay = 'day';
  audio.soundDay();
}

function onClick(event) {
  const { x, y } = canvasPoint(event);
  view.mouse = { x, y };
  if (view.overlay === 'title') {
    if (titleButtonAtPoint(x, y)) {
      view.overlay = null;
      say('Pick a seed on the left, then click an empty plot.');
    }
    return;
  }
  if (view.overlay === 'day') {
    view.overlay = null;
    return;
  }
  if (view.overlay === 'final') return;

  const row = seedRowAtPoint(x, y);
  if (row) {
    if (row.buy) {
      const res = buySeed(garden, row.crop);
      if (res.ok) audio.soundCoins(); else audio.soundNope();
      say(res.why);
    } else {
      view.tool = 'plant';
      view.selectedCrop = row.crop;
      say(`Planting ${CROPS[row.crop].name}. Click an empty plot.`);
    }
    return;
  }
  if (sellButtonAtPoint(x, y, garden)) {
    const res = sellBasket(garden);
    if (res.ok) audio.soundCoins(); else audio.soundNope();
    say(res.why);
    return;
  }
  if (wellAtPoint(x, y, garden)) {
    const res = refillCan(garden);
    if (res.ok) audio.soundWater(); else audio.soundNope();
    say(res.why);
    return;
  }
  if (endDayAtPoint(x, y, garden)) {
    doEndDay();
    return;
  }
  const tool = toolButtonAtPoint(x, y);
  if (tool) {
    view.tool = tool;
    say(tool === 'water' ? 'Watering can ready.' : tool === 'harvest' ? 'Harvest glove ready.' : 'Shovel ready — click a weed.');
    return;
  }
  const plot = plotAtPoint(x, y);
  if (plot) {
    if (garden.plots[plot.bed][plot.plot].weed && view.tool !== 'shovel') {
      say('A weed! Pick the shovel (X) to pull it.');
      return;
    }
    if (view.tool === 'plant') doPlant(plot.bed, plot.plot);
    else if (view.tool === 'water') doWater(plot.bed, plot.plot);
    else if (view.tool === 'harvest') doHarvest(plot.bed, plot.plot);
    else doShovel(plot.bed, plot.plot);
  }
}

function onMove(event) {
  const p = canvasPoint(event);
  view.mouse = p;
  view.hover = plotAtPoint(p.x, p.y);
}

function onKey(event) {
  const cmd = keyCommand(event);
  if (!cmd) return;
  if (cmd.type === 'seed') {
    view.tool = 'plant';
    view.selectedCrop = CROP_ORDER[cmd.index];
    say(`Planting ${CROPS[view.selectedCrop].name}.`);
  } else if (cmd.type === 'tool') {
    view.tool = cmd.tool;
  } else if (cmd.type === 'endDay') {
    if (!view.overlay) doEndDay();
  } else if (cmd.type === 'mute') {
    audio.setMuted(!audio.isMuted());
    say(audio.isMuted() ? 'Sound off.' : 'Sound on.');
  } else if (cmd.type === 'restart') {
    garden = newGarden(seed);
    garden.weather = weatherFor(1, seed);
    view.overlay = 'title';
    view.daySummary = null;
    say('A fresh garden.');
  } else if (cmd.type === 'escape') {
    view.overlay = view.overlay ? null : 'title';
  }
  if (event.key === ' ') event.preventDefault();
}

canvas.addEventListener('click', onClick);
canvas.addEventListener('mousemove', onMove);
window.addEventListener('keydown', onKey);

// Screenshot scenes: a fixed moment, no title overlay, deterministic.
const shot = params.get('shot');
if (shot) {
  view.overlay = null;
  applyShot(garden, view, shot);
}

let last = 0;
function frame(now) {
  const dt = Math.min(50, now - last || 16);
  last = now;
  view.time = now;
  for (const pt of view.particles) {
    pt.x += (pt.vx * dt) / 1000;
    pt.y += (pt.vy * dt) / 1000;
    pt.vy += 120 * (dt / 1000);
    pt.life -= dt;
  }
  view.particles = view.particles.filter((pt) => pt.life > 0);
  render(ctx, garden, view);
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);

// Headless self-test: plays a scripted game and reports the outcome.
if (params.get('test') === '1') {
  setTimeout(() => {
    const log = [];
    try {
      view.overlay = null;
      const results = {};
      results.plant = plantSeed(garden, 0, 0, 'radish');
      plantSeed(garden, 0, 1, 'tomato');
      plantSeed(garden, 1, 0, 'pumpkin');
      results.water = waterPlot(garden, 0, 0);
      waterPlot(garden, 0, 1);
      waterPlot(garden, 1, 0);
      results.canAfterWater = garden.can;
      results.endDay1 = endDay(garden);
      results.growthAfterDay1 = garden.plots[0][0].growth;
      waterPlot(garden, 0, 0);
      results.endDay2 = endDay(garden);
      results.growthAfterDay2 = garden.plots[0][0].growth;
      results.harvest = harvestPlot(garden, 0, 0);
      results.basket = basketTotal(garden);
      results.sell = sellBasket(garden);
      results.coins = garden.coins;
      results.score = scoreOf(garden);
      results.buy = buySeed(garden, 'lettuce');
      results.weedPull = (() => {
        garden.plots[2][0].weed = true;
        return pullWeed(garden, 2, 0);
      })();
      results.errors = [];
      log.push('TEST-RESULT ' + JSON.stringify(results));
      document.title = 'TEST-DONE ' + JSON.stringify({ score: results.score, coins: results.coins, harvested: garden.harvested });
    } catch (err) {
      log.push('TEST-ERROR ' + (err && err.message));
      document.title = 'TEST-ERROR ' + (err && err.message);
    }
    for (const line of log) console.log(line);
  }, 600);
}
