// The screenshot scenes behind ?shot=start|play|end. Each one plays the real
// rules forward from a fresh world, steered by a simple autopilot (plant the
// cheapest seed on every empty plot, water everything, harvest what is ripe),
// so the frame is what a real game looks like and the same seed always gives
// the same frame.

import { CROPS } from './config.js';
import { cropById } from './world.js';
import { SCREEN_OVER, SCREEN_PLAY, SCREEN_TITLE } from './render.js';

/** Demo garden for the title screen: crops at several growth stages, some watered. */
function demoGarden(world) {
  const state = world.state;
  const demo = [
    ['carrot', 2], ['tomato', 1], ['strawberry', 3], ['sunflower', 2], ['pumpkin', 1], ['carrot', 1],
    ['tomato', 3], ['carrot', 2], ['pumpkin', 5], ['strawberry', 2], ['sunflower', 4], ['tomato', 0],
    ['strawberry', 1], ['sunflower', 3], ['carrot', 2], ['tomato', 2], ['pumpkin', 3], ['carrot', 0],
    ['tomato', 1], ['carrot', 2], ['strawberry', 3], ['sunflower', 1], ['tomato', 3], ['pumpkin', 4],
  ];
  for (let i = 0; i < demo.length; i += 1) {
    const [id, growth] = demo[i];
    const p = state.plots[i];
    p.crop = id;
    p.growth = growth;
    p.watered = i % 3 === 0;
  }
  state.day = 6;
  state.coins = 48;
  state.earned = 36;
  state.harvested = 5;
  state.seeds = { carrot: 3, tomato: 2, strawberry: 2, sunflower: 1, pumpkin: 1 };
}

/** One autopilot day: plant, water, harvest ripe, end the day. */
function autopilotDay(world) {
  const state = world.state;
  for (let i = 0; i < state.plots.length; i += 1) {
    const p = state.plots[i];
    if (p.weed || p.withered) world.clear(i);
    if (!p.crop) {
      const crop = CROPS[i % CROPS.length];
      state.crop = crop.id;
      state.tool = 'seed';
      world.plant(i);
    }
  }
  state.tool = 'water';
  for (let i = 0; i < state.plots.length; i += 1) world.water(i);
  state.tool = 'harvest';
  for (let i = 0; i < state.plots.length; i += 1) {
    const p = state.plots[i];
    if (p.crop && p.growth >= cropById(p.crop).days) world.harvest(i);
  }
  world.endDay();
}

/**
 * Set `world` to the named scene and return the screen to draw and the best
 * score to show.
 */
export function stageShot(name, world) {
  world.reset();
  if (name !== 'play' && name !== 'end') {
    demoGarden(world);
    return { screen: SCREEN_TITLE, best: 0 };
  }
  const days = name === 'end' ? 28 : 10;
  for (let d = 0; d < days; d += 1) {
    autopilotDay(world);
    if (world.state.over) break;
  }
  if (name === 'end' || world.state.over) return { screen: SCREEN_OVER, best: world.state.earned };
  return { screen: SCREEN_PLAY, best: world.state.earned };
}
