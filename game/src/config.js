// Sunsprout Valley — crop, season and tuning data.
// One crop is one row: how many days it needs, what a seed costs,
// what a harvest sells for, and which season doubles its price.
export const CROPS = {
  radish: {
    id: 'radish', name: 'Radish', plural: 'Radishes',
    days: 2, seedCost: 2, sellPrice: 6,
    color: '#e14b5a', leaf: '#3f9e4d', seedColor: '#c94f6d',
    blurb: 'Fast and cheap. Ready in 2 days.',
  },
  lettuce: {
    id: 'lettuce', name: 'Lettuce', plural: 'Lettuces',
    days: 3, seedCost: 4, sellPrice: 12,
    color: '#7dc242', leaf: '#4c8f2f', seedColor: '#8a9a3b',
    blurb: 'Crisp leaves. Ready in 3 days.',
  },
  tomato: {
    id: 'tomato', name: 'Tomato', plural: 'Tomatoes',
    days: 4, seedCost: 7, sellPrice: 22,
    color: '#e23b2e', leaf: '#2f7d32', seedColor: '#d8a03c',
    blurb: 'A vine full of red fruit. Ready in 4 days.',
  },
  moonberry: {
    id: 'moonberry', name: 'Moonberry', plural: 'Moonberries',
    days: 5, seedCost: 10, sellPrice: 35,
    color: '#8a5cf6', leaf: '#5b8c5a', seedColor: '#7a5fd0',
    blurb: 'Glows at dusk. Loves spring. Ready in 5 days.',
  },
  pumpkin: {
    id: 'pumpkin', name: 'Pumpkin', plural: 'Pumpkins',
    days: 6, seedCost: 12, sellPrice: 45,
    color: '#f28c1e', leaf: '#3e7d32', seedColor: '#e8b23a',
    blurb: 'The big one. Loves autumn. Ready in 6 days.',
  },
};

export const CROP_ORDER = ['radish', 'lettuce', 'tomato', 'moonberry', 'pumpkin'];

// Four seasons, seven days each. Each season doubles one crop's price
// and paints the sky, the calendar and the soil edge in its own colour.
export const SEASONS = [
  { id: 'spring', name: 'Spring', days: 7, bonusCrop: 'moonberry', sky: '#bfe8ff', sky2: '#eafaf0', accent: '#e58ab8', leaf: '#69b455' },
  { id: 'summer', name: 'Summer', days: 7, bonusCrop: 'tomato', sky: '#9fd8ff', sky2: '#fff3c4', accent: '#f2a541', leaf: '#4c9a3f' },
  { id: 'autumn', name: 'Autumn', days: 7, bonusCrop: 'pumpkin', sky: '#ffd9a0', sky2: '#ffe9c9', accent: '#d96c2c', leaf: '#c98a2e' },
  { id: 'winter', name: 'Winter', days: 7, bonusCrop: 'radish', sky: '#cfd8ea', sky2: '#eef2f8', accent: '#6a8fc7', leaf: '#7a9a6a' },
];

export const SEASON_COUNT = SEASONS.length;
export const DAYS_PER_SEASON = 7;
export const TOTAL_DAYS = SEASON_COUNT * DAYS_PER_SEASON;

// The garden: three beds, six plots each.
export const BEDS = 3;
export const PLOTS_PER_BED = 6;

export const WEATHERS = ['sunny', 'cloudy', 'rain'];
export const WEATHER_LABEL = { sunny: 'Sunny', cloudy: 'Cloudy', rain: 'Rain' };

// A plot is dry below this moisture, thirsty below this one.
export const MOISTURE_DRY = 25;
export const MOISTURE_THIRSTY = 55;

// Watering can holds this many pours before the well must refill it.
export const CAN_CAPACITY = 6;

// A weed steals a plot's growth until it is pulled out.
export const WEED_CHANCE_PER_DAY = 0.22;

export const START_COINS = 40;
export const START_SEEDS = { radish: 4, lettuce: 3, tomato: 2, moonberry: 1, pumpkin: 1 };

// The shop restocks a few seeds of every crop each morning.
export const SHOP_STOCK_PER_DAY = 4;

// Points: coins banked plus ten per crop harvested.
export const SCORE_PER_HARVEST = 10;
