// Sunsprout Valley — screenshot scenes.
// Each scene sets the garden to one fixed, hand-arranged moment so the
// screenshots are real renders of the game's own code, taken the same way
// every time. ?shot=cover (or planting, harvest, season) in the page URL
// picks one; with no parameter the game starts fresh on day 1.
import { CROPS } from './config.js';

function setPlot(garden, bed, plot, crop, growth, moisture, weed = false) {
  const p = garden.plots[bed][plot];
  p.crop = crop;
  p.growth = growth;
  p.moisture = moisture;
  p.weed = weed;
  p.justPlanted = false;
}

function scatter(garden, bed, crop, growths, moisture = 70) {
  for (let i = 0; i < growths.length; i++) {
    setPlot(garden, bed, i, crop, growths[i], moisture);
  }
}

export function applyShot(garden, view, name) {
  if (name === 'cover') {
    // A lush mid-summer garden: every bed busy, crops at all four stages,
    // the watering can in hand over a thirsty plot, basket half full.
    garden.day = 12;
    garden.coins = 128;
    garden.weather = 'sunny';
    garden.planted = 24;
    garden.harvested = 6;
    garden.earned = 62;
    garden.seeds = { radish: 3, lettuce: 2, tomato: 2, moonberry: 1, pumpkin: 1 };
    garden.basket = { tomato: 2, lettuce: 3 };
    scatter(garden, 0, 'radish', [1, 0.55, 0.1, 1, 0.8, 0.3], 72);
    scatter(garden, 1, 'tomato', [0.5, 1, 0.2, 0.9, 0.05, 0.65], 64);
    scatter(garden, 2, 'pumpkin', [0.35, 0.9, 0.15, 1, 0.6, 0.25], 58);
    setPlot(garden, 0, 2, 'lettuce', 0.45, 30);
    garden.plots[1][4].weed = true;
    view.tool = 'water';
    view.mouse = { x: 560, y: 300 };
    view.hover = { bed: 1, plot: 1 };
    view.toast = 'Water the thirsty tomato!';
    view.toastUntil = 1e12;
  } else if (name === 'planting') {
    // Early spring: the first seeds going in, sprouts just showing.
    garden.day = 2;
    garden.coins = 34;
    garden.weather = 'cloudy';
    garden.seeds = { radish: 3, lettuce: 2, tomato: 2, moonberry: 1, pumpkin: 1 };
    setPlot(garden, 0, 0, 'radish', 0.05, 60);
    setPlot(garden, 0, 1, 'radish', 0.05, 60);
    setPlot(garden, 0, 2, 'lettuce', 0.02, 55);
    view.tool = 'plant';
    view.selectedCrop = 'tomato';
    view.mouse = { x: 560, y: 180 };
    view.hover = { bed: 0, plot: 3 };
    view.toast = 'Planting a tomato… click an empty plot.';
    view.toastUntil = 1e12;
  } else if (name === 'harvest') {
    // Autumn: fat pumpkins and tomatoes ready to pick, basket brimming.
    garden.day = 18;
    garden.coins = 214;
    garden.weather = 'sunny';
    garden.planted = 31;
    garden.harvested = 14;
    garden.earned = 184;
    garden.seeds = { radish: 2, lettuce: 1, tomato: 1, moonberry: 0, pumpkin: 0 };
    garden.basket = { pumpkin: 2, tomato: 4, radish: 3 };
    scatter(garden, 0, 'pumpkin', [1, 1, 0.7, 1, 0.4, 0.9], 66);
    scatter(garden, 1, 'tomato', [1, 0.6, 1, 0.3, 1, 0.8], 70);
    scatter(garden, 2, 'lettuce', [1, 1, 0.5, 1, 0.2, 1], 62);
    view.tool = 'harvest';
    view.mouse = { x: 400, y: 300 };
    view.hover = { bed: 0, plot: 0 };
    view.toast = 'Ripe pumpkins! Click to harvest.';
    view.toastUntil = 1e12;
  } else if (name === 'season') {
    // A rainy autumn morning: the calendar shows autumn, rain soaks the beds.
    garden.day = 16;
    garden.coins = 96;
    garden.weather = 'rain';
    garden.seeds = { radish: 2, lettuce: 2, tomato: 1, moonberry: 1, pumpkin: 2 };
    scatter(garden, 0, 'pumpkin', [0.4, 0.7, 0.2, 0.85, 0.5, 0.1], 95);
    scatter(garden, 1, 'moonberry', [0.6, 0.3, 0.9, 0.15, 0.75, 0.45], 92);
    scatter(garden, 2, 'radish', [0.8, 0.4, 1, 0.55, 0.25, 0.95], 90);
    view.tool = 'water';
    view.mouse = { x: 900, y: 420 };
    view.hover = { bed: 2, plot: 2 };
    view.toast = 'Rain watered every bed for free!';
    view.toastUntil = 1e12;
  }
  return garden;
}

export const SHOT_NAMES = ['cover', 'planting', 'harvest', 'season'];
