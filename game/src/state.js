// Sunsprout Valley — the garden's state: plots, coins, seeds, day and season.
// A plot holds one crop (or nothing), its growth stage, its moisture,
// and whether a weed is squatting on it. Nothing here touches the canvas.
import {
  BEDS, PLOTS_PER_BED, START_COINS, START_SEEDS,
  SEASONS, DAYS_PER_SEASON, TOTAL_DAYS, WEATHERS, CAN_CAPACITY,
} from './config.js';

// Small seeded generator so screenshot scenes play out the same every time.
export function mulberry32(seed) {
  let a = seed >>> 0;
  return function next() {
    a |= 0; a = (a + 0x6D2B79F5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function emptyPlot() {
  return { crop: null, growth: 0, moisture: 35, weed: false, justPlanted: false };
}

export function newGarden(seed) {
  const plots = [];
  for (let b = 0; b < BEDS; b++) {
    const bed = [];
    for (let p = 0; p < PLOTS_PER_BED; p++) bed.push(emptyPlot());
    plots.push(bed);
  }
  return {
    day: 1,
    coins: START_COINS,
    seeds: { ...START_SEEDS },
    basket: {},
    harvested: 0,
    earned: 0,
    planted: 0,
    watered: 0,
    weedsPulled: 0,
    can: CAN_CAPACITY,
    weather: 'sunny',
    plots,
    message: '',
    messageUntil: 0,
    over: false,
    rngSeed: seed >>> 0,
  };
}

export function seasonOf(day) {
  const index = Math.min(SEASONS.length - 1, Math.floor((day - 1) / DAYS_PER_SEASON));
  return SEASONS[index];
}

export function dayInSeason(day) {
  return ((day - 1) % DAYS_PER_SEASON) + 1;
}

export function seasonDayCount(day) {
  return DAYS_PER_SEASON;
}

export function isLastDay(day) {
  return day >= TOTAL_DAYS;
}

export function weatherFor(day, seed) {
  const rand = mulberry32((seed ^ (day * 2654435761)) >>> 0);
  const roll = rand();
  if (roll < 0.22) return 'rain';
  if (roll < 0.52) return 'cloudy';
  return 'sunny';
}

export function plotAt(garden, bed, plot) {
  return garden.plots[bed][plot];
}

export function forEachPlot(garden, fn) {
  for (let b = 0; b < BEDS; b++) {
    for (let p = 0; p < PLOTS_PER_BED; p++) fn(garden.plots[b][p], b, p);
  }
}

export function countPlanted(garden) {
  let n = 0;
  forEachPlot(garden, (plot) => { if (plot.crop) n++; });
  return n;
}

export function countReady(garden) {
  let n = 0;
  forEachPlot(garden, (plot) => { if (plot.crop && plot.growth >= 1) n++; });
  return n;
}

export function basketTotal(garden) {
  let n = 0;
  for (const key of Object.keys(garden.basket)) n += garden.basket[key];
  return n;
}

export function scoreOf(garden) {
  return garden.coins + garden.harvested * 10;
}

export function cloneGarden(garden) {
  return JSON.parse(JSON.stringify(garden));
}
