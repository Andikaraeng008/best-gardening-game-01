// Sunsprout Valley — the rules of the garden.
// Planting, watering, harvesting, weeds, the shop, and the day cycle.
// Every function answers with { ok, why } so the interface can say
// plainly why an action did or did not happen.
import {
  CROPS, CAN_CAPACITY, MOISTURE_DRY, WEED_CHANCE_PER_DAY,
  SHOP_STOCK_PER_DAY, CROP_ORDER, TOTAL_DAYS,
} from './config.js';
import {
  mulberry32, plotAt, forEachPlot, seasonOf, weatherFor, isLastDay,
} from './state.js';

export function plantSeed(garden, bed, plot, cropId) {
  const plotObj = plotAt(garden, bed, plot);
  if (plotObj.crop) return { ok: false, why: 'That plot is already planted.' };
  if (plotObj.weed) return { ok: false, why: 'Pull the weed first.' };
  if (!garden.seeds[cropId] || garden.seeds[cropId] <= 0) {
    return { ok: false, why: 'No seeds of that crop left. Buy more in the shop.' };
  }
  garden.seeds[cropId] -= 1;
  plotObj.crop = cropId;
  plotObj.growth = 0;
  plotObj.justPlanted = true;
  garden.planted += 1;
  return { ok: true, why: `Planted ${CROPS[cropId].name}.` };
}

export function waterPlot(garden, bed, plot) {
  const plotObj = plotAt(garden, bed, plot);
  if (garden.can <= 0) return { ok: false, why: 'The can is empty. Click the well to refill it.' };
  if (!plotObj.crop && !plotObj.weed) return { ok: false, why: 'Nothing to water there.' };
  garden.can -= 1;
  plotObj.moisture = Math.min(100, plotObj.moisture + 45);
  garden.watered += 1;
  return { ok: true, why: 'Watered.' };
}

export function refillCan(garden) {
  if (garden.can >= CAN_CAPACITY) return { ok: false, why: 'The can is already full.' };
  garden.can = CAN_CAPACITY;
  return { ok: true, why: 'Can refilled at the well.' };
}

export function harvestPlot(garden, bed, plot) {
  const plotObj = plotAt(garden, bed, plot);
  if (!plotObj.crop) return { ok: false, why: 'Nothing growing there.' };
  if (plotObj.growth < 1) return { ok: false, why: 'Not ripe yet. Water it and wait a day.' };
  const cropId = plotObj.crop;
  garden.basket[cropId] = (garden.basket[cropId] || 0) + 1;
  garden.harvested += 1;
  plotObj.crop = null;
  plotObj.growth = 0;
  plotObj.moisture = Math.max(20, plotObj.moisture - 10);
  return { ok: true, why: `Harvested a ${CROPS[cropId].name}.` };
}

export function pullWeed(garden, bed, plot) {
  const plotObj = plotAt(garden, bed, plot);
  if (!plotObj.weed) return { ok: false, why: 'No weed there.' };
  plotObj.weed = false;
  garden.weedsPulled += 1;
  return { ok: true, why: 'Weed pulled.' };
}

export function buySeed(garden, cropId) {
  const crop = CROPS[cropId];
  if (garden.coins < crop.seedCost) return { ok: false, why: 'Not enough coins for that seed.' };
  garden.coins -= crop.seedCost;
  garden.seeds[cropId] = (garden.seeds[cropId] || 0) + 1;
  return { ok: true, why: `Bought a ${crop.name} seed.` };
}

export function sellBasket(garden) {
  const season = seasonOf(garden.day);
  let total = 0;
  let count = 0;
  for (const cropId of Object.keys(garden.basket)) {
    const n = garden.basket[cropId];
    if (!n) continue;
    const price = CROPS[cropId].sellPrice * (season.bonusCrop === cropId ? 2 : 1);
    total += price * n;
    count += n;
  }
  if (count === 0) return { ok: false, why: 'The basket is empty. Harvest something first.' };
  garden.basket = {};
  garden.coins += total;
  garden.earned += total;
  return { ok: true, why: `Sold ${count} crops for ${total} coins.` };
}

// One night passes: watered crops grow, dry soil stalls them, the sun
// dries the beds, rain soaks them, and a few weeds may move in.
export function endDay(garden) {
  if (garden.over) return { ok: false, why: 'The season is over.' };
  const rand = mulberry32((garden.rngSeed ^ (garden.day * 40503)) >>> 0);
  const events = [];

  forEachPlot(garden, (plot) => {
    if (plot.crop) {
      const crop = CROPS[plot.crop];
      const thirsty = plot.moisture < MOISTURE_DRY;
      // A weed on the plot chokes the crop: no growth while it sits there.
      if (!thirsty && !plot.weed) {
        plot.growth = Math.min(1, plot.growth + 1 / crop.days);
      }
      plot.justPlanted = false;
    }
  });

  // Weather dries or soaks the soil.
  forEachPlot(garden, (plot) => {
    if (garden.weather === 'rain') plot.moisture = Math.min(100, plot.moisture + 35);
    else if (garden.weather === 'sunny') plot.moisture = Math.max(0, plot.moisture - 18);
    else plot.moisture = Math.max(0, plot.moisture - 8);
  });

  // A new day brings new weather and maybe a weed or two.
  garden.day += 1;
  if (garden.day > TOTAL_DAYS) {
    garden.over = true;
    garden.day = TOTAL_DAYS;
    return { ok: true, why: 'The last day has ended.', events };
  }
  garden.weather = weatherFor(garden.day, garden.rngSeed);
  if (garden.weather === 'rain') events.push('Rain soaked every bed.');
  let weeds = 0;
  forEachPlot(garden, (plot) => {
    if (!plot.crop && !plot.weed && rand() < WEED_CHANCE_PER_DAY * 0.4) {
      plot.weed = true;
      weeds += 1;
    }
  });
  if (weeds > 0) events.push(`${weeds} weed${weeds > 1 ? 's' : ''} sprouted overnight.`);
  garden.can = CAN_CAPACITY;
  return { ok: true, why: `Day ${garden.day} begins.`, events };
}

export function shopStock(garden) {
  // The shop always has seeds; the price is the crop's seed cost.
  const stock = {};
  for (const cropId of CROP_ORDER) stock[cropId] = SHOP_STOCK_PER_DAY;
  return stock;
}

export function priceOf(garden, cropId) {
  const season = seasonOf(garden.day);
  return CROPS[cropId].sellPrice * (season.bonusCrop === cropId ? 2 : 1);
}
