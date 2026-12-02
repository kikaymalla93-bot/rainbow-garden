// The garden's rules and state, with no drawing and no browser in it: plots,
// crops, growth, watering, weeds, weather, seasons, coins and the harvest
// basket. A "day" is the unit of growth: the player plants and waters, then
// ends the day and everything grows at once. tick() only animates (butterflies,
// droplets, clouds) and never changes the rules.

import { CROPS, DAYS_PER_SEASON, GRID, SEASONS, START_COINS, TOTAL_DAYS, WEATHERS } from './config.js';

export const EVENT_PLANT = 1;
export const EVENT_WATER = 2;
export const EVENT_HARVEST = 4;
export const EVENT_COIN = 8;
export const EVENT_ERROR = 16;
export const EVENT_DAY = 32;
export const EVENT_OVER = 64;

export function cropById(id) {
  return CROPS.find((c) => c.id === id) || CROPS[0];
}

export function seasonOf(day) {
  return SEASONS[Math.min(SEASONS.length - 1, Math.floor((day - 1) / DAYS_PER_SEASON))];
}

function rollWeather(random) {
  let roll = random() * 100;
  for (const w of WEATHERS) {
    roll -= w.weight;
    if (roll <= 0) return w;
  }
  return WEATHERS[0];
}

export function createWorld(random) {
  const plots = [];
  for (let i = 0; i < GRID.cols * GRID.rows; i += 1) {
    plots.push({ crop: null, growth: 0, watered: false, dryDays: 0, weed: false, withered: false });
  }
  const state = {
    plots,
    day: 1,
    coins: START_COINS,
    earned: 0,
    harvested: 0,
    planted: 0,
    wateredToday: 0,
    seeds: { carrot: 2, tomato: 1, strawberry: 1, sunflower: 0, pumpkin: 0 },
    tool: 'seed',
    crop: 'carrot',
    weather: WEATHERS[0],
    nextWeather: WEATHERS[1],
    log: [],
    dayStats: null,
    time: 0,
    over: false,
  };

  function pushLog(text) {
    state.log.unshift(text);
    if (state.log.length > 4) state.log.length = 4;
  }

  function reset() {
    for (const p of plots) {
      p.crop = null; p.growth = 0; p.watered = false; p.dryDays = 0; p.weed = false; p.withered = false;
    }
    state.day = 1;
    state.coins = START_COINS;
    state.earned = 0;
    state.harvested = 0;
    state.planted = 0;
    state.wateredToday = 0;
    state.seeds = { carrot: 2, tomato: 1, strawberry: 1, sunflower: 0, pumpkin: 0 };
    state.tool = 'seed';
    state.crop = 'carrot';
    state.weather = rollWeather(random);
    state.nextWeather = rollWeather(random);
    state.log = ['Welcome to Rainbow Garden!', 'Plant seeds, water them, harvest for coins.'];
    state.dayStats = null;
    state.time = 0;
    state.over = false;
  }

  /** Plant the selected crop on a plot. Returns an event flag. */
  function plant(index) {
    const p = plots[index];
    if (!p || p.crop || p.weed) return EVENT_ERROR;
    const crop = cropById(state.crop);
    if ((state.seeds[crop.id] || 0) <= 0) {
      if (state.coins < crop.cost) return EVENT_ERROR;
      state.coins -= crop.cost;
      state.seeds[crop.id] = 1;
      pushLog(`Bought 1 ${crop.name} seed for ${crop.cost} coins.`);
    }
    state.seeds[crop.id] -= 1;
    p.crop = crop.id;
    p.growth = 0;
    p.watered = false;
    p.dryDays = 0;
    p.withered = false;
    state.planted += 1;
    pushLog(`Planted ${crop.name}.`);
    return EVENT_PLANT;
  }

  function water(index) {
    const p = plots[index];
    if (!p || !p.crop || p.withered) return EVENT_ERROR;
    if (p.watered) return EVENT_ERROR;
    p.watered = true;
    state.wateredToday += 1;
    return EVENT_WATER;
  }

  function harvest(index) {
    const p = plots[index];
    if (!p || !p.crop || p.withered) return EVENT_ERROR;
    const crop = cropById(p.crop);
    if (p.growth < crop.days) return EVENT_ERROR;
    p.crop = null;
    p.growth = 0;
    p.watered = false;
    p.dryDays = 0;
    state.coins += crop.sell;
    state.earned += crop.sell;
    state.harvested += 1;
    pushLog(`Harvested ${crop.name} +${crop.sell} coins!`);
    return EVENT_HARVEST | EVENT_COIN;
  }

  function clear(index) {
    const p = plots[index];
    if (!p || (!p.weed && !p.withered)) return EVENT_ERROR;
    p.weed = false;
    p.withered = false;
    p.crop = null;
    p.growth = 0;
    pushLog('Cleared the plot.');
    return EVENT_PLANT;
  }

  function applyTool(index) {
    if (state.over) return 0;
    if (state.tool === 'seed') return plant(index);
    if (state.tool === 'water') return water(index);
    if (state.tool === 'harvest') return harvest(index);
    return clear(index);
  }

  /** Buy one seed of the given crop. Returns true when bought. */
  function buySeed(id) {
    const crop = cropById(id);
    if (state.coins < crop.cost) return false;
    state.coins -= crop.cost;
    state.seeds[id] = (state.seeds[id] || 0) + 1;
    pushLog(`Bought 1 ${crop.name} seed.`);
    return true;
  }

  /** End the day: grow everything, roll weather, spawn weeds, maybe a storm. */
  function endDay() {
    if (state.over) return EVENT_OVER;
    const rain = state.weather.id === 'rain';
    const storm = state.weather.id === 'storm';
    const season = seasonOf(state.day);
    let grown = 0;
    let withered = 0;
    let harvestedToday = 0;
    void harvestedToday;
    for (const p of plots) {
      if (!p.crop || p.withered) continue;
      const crop = cropById(p.crop);
      if (p.watered || rain) {
        let gain = 1;
        if (crop.season === season.name) gain += 1;
        if (season.name === 'Winter') gain = Math.max(0, gain - 1);
        p.growth += gain;
        p.dryDays = 0;
        if (gain > 0) grown += 1;
      } else {
        p.dryDays += 1;
        if (p.dryDays >= 2) {
          p.withered = true;
          withered += 1;
        }
      }
      p.watered = false;
    }
    // Weeds sprout on empty plots.
    let weeds = 0;
    for (const p of plots) {
      if (!p.crop && !p.weed && random() < 0.12) {
        p.weed = true;
        weeds += 1;
      }
    }
    // A storm snaps one random growing plant.
    let stormHit = null;
    if (storm) {
      const growing = plots.filter((p) => p.crop && !p.withered);
      if (growing.length > 0) {
        const victim = growing[Math.floor(random() * growing.length)];
        victim.withered = true;
        stormHit = cropById(victim.crop).name;
      }
    }
    const grewText = `${grown} plant${grown === 1 ? '' : 's'} grew`;
    const weedText = weeds > 0 ? `, ${weeds} weed${weeds === 1 ? '' : 's'} sprouted` : '';
    const witherText = withered > 0 ? `, ${withered} withered from thirst` : '';
    const stormText = stormHit ? ` Storm snapped a ${stormHit}!` : '';
    state.dayStats = {
      day: state.day,
      weather: state.weather.name,
      grown,
      weeds,
      withered,
      stormHit,
      text: `Day ${state.day} ends: ${grewText}${weedText}${witherText}.${stormText} Tomorrow: ${state.nextWeather.name} ${state.nextWeather.icon}`,
    };
    pushLog(state.dayStats.text);
    state.day += 1;
    state.wateredToday = 0;
    state.weather = state.nextWeather;
    state.nextWeather = rollWeather(random);
    if (state.weather.id === 'rain') {
      for (const p of plots) if (p.crop) p.watered = true;
    }
    if (state.day > TOTAL_DAYS) {
      state.over = true;
      return EVENT_DAY | EVENT_OVER;
    }
    return EVENT_DAY;
  }

  /** One animation tick; rules never change here. */
  function tick(dt) {
    state.time += dt;
  }

  reset();
  return { state, reset, plant, water, harvest, clear, applyTool, buySeed, endDay, tick, seasonOf: () => seasonOf(state.day) };
}
