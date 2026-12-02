// Boot and the one loop: input is read every frame, the world advances in
// fixed 1/60 s steps for animation, and the renderer paints what is there.
// The game moves between five screens: title, play, paused, day summary and
// season complete (game over).
//
// ?seed=N fixes the weather/weeds. ?shot=start|play|end (with &seed=N) stages
// that scene instead of running the loop, paints it twice and sets
// window.__shotReady for a screenshot.
import { BEST_KEY, CROPS, STEP } from './config.js';
import { createRandom } from './random.js';
import { createWorld, EVENT_COIN, EVENT_DAY, EVENT_ERROR, EVENT_HARVEST, EVENT_OVER, EVENT_PLANT, EVENT_WATER } from './world.js';
import { ACTION_CONFIRM, ACTION_END_DAY, ACTION_HELP, ACTION_MUTE, ACTION_PAUSE, createInput } from './input.js';
import { createRenderer, hitTest, SCREEN_OVER, SCREEN_PAUSED, SCREEN_PLAY, SCREEN_SUMMARY, SCREEN_TITLE } from './render.js';
import { createAudio } from './audio.js';
import { stageShot } from './shots.js';

const MAX_FRAME = 0.25;

const params = new URLSearchParams(window.location.search);
const shot = params.get('shot');
const seedParam = Number.parseInt(params.get('seed') ?? '', 10);
const seed = Number.isInteger(seedParam) ? seedParam : Math.floor(Math.random() * 4294967296);

const canvas = document.getElementById('game');
const status = document.getElementById('status');
const world = createWorld(createRandom(seed));
window.__game = world; // for play-testing from the console / screenshots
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
    // Storage can be off (private windows): the best score then lasts this visit only.
  }
}

function runShot(name) {
  const scene = stageShot(name, world);
  let painted = 0;
  function paint() {
    renderer.draw(world.state, scene.screen, scene.best, { hover: { x: -1, y: -1 }, muted: false, help: false });
    painted += 1;
    if (painted < 2) requestAnimationFrame(paint);
    else window.__shotReady = true;
  }
  requestAnimationFrame(paint);
}

function runGame() {
  const input = createInput(canvas, (x, y, w, h) => renderer.toLogical(x, y, w, h));
  let screen = SCREEN_TITLE;
  let best = readBest();
  let help = false;
  let muted = false;
  let accumulator = 0;
  let last = performance.now();

  function announce(message) {
    status.textContent = message;
  }

  function startGame() {
    world.reset();
    screen = SCREEN_PLAY;
    announce('Playing. Plant seeds, water them, harvest for coins.');
  }

  function endSeason() {
    screen = SCREEN_OVER;
    if (world.state.earned > best) {
      best = world.state.earned;
      saveBest(best);
    }
    announce(`Season complete. Earned ${world.state.earned} coins. Best ${best}.`);
  }

  function playSound(events) {
    if (events & EVENT_ERROR) audio.error();
    else if (events & EVENT_HARVEST) { audio.harvest(); audio.coin(); }
    else if (events & EVENT_COIN) audio.coin();
    else if (events & EVENT_WATER) audio.water();
    else if (events & EVENT_PLANT) audio.plant();
    else if (events & EVENT_DAY) audio.day();
  }

  function doEndDay() {
    const events = world.endDay();
    playSound(events);
    if (events & EVENT_OVER) endSeason();
    else screen = SCREEN_SUMMARY;
  }

  function handleClick(hit) {
    if (!hit) return;
    audio.unlock();
    if (hit.kind === 'mute') {
      muted = audio.toggleMute();
      return;
    }
    if (hit.kind === 'help') {
      help = !help;
      return;
    }
    if (screen === SCREEN_TITLE) { startGame(); return; }
    if (screen === SCREEN_OVER) { startGame(); return; }
    if (screen === SCREEN_PAUSED) { screen = SCREEN_PLAY; return; }
    if (screen === SCREEN_SUMMARY) { screen = SCREEN_PLAY; return; }
    if (help) { help = false; return; }
    if (hit.kind === 'endday') { doEndDay(); return; }
    if (hit.kind === 'tool') {
      world.state.tool = hit.id;
      audio.click();
      return;
    }
    if (hit.kind === 'crop') {
      world.state.crop = hit.id;
      world.state.tool = 'seed';
      if ((world.state.seeds[hit.id] || 0) <= 0) {
        if (world.buySeed(hit.id)) audio.coin();
        else audio.error();
      } else audio.click();
      return;
    }
    if (hit.kind === 'plot') {
      const events = world.applyTool(hit.index);
      playSound(events);
    }
  }

  function handleActions() {
    const actions = input.takeActions();
    const toolKey = input.takeToolKey();
    const cropKey = input.takeCropKey();
    if (input.takeBuyKey() && screen === SCREEN_PLAY) {
      if (world.buySeed(world.state.crop)) audio.coin();
      else audio.error();
    }
    if (toolKey && screen === SCREEN_PLAY) world.state.tool = toolKey;
    if (cropKey !== null && cropKey !== undefined && screen === SCREEN_PLAY) {
      world.state.crop = CROPS[cropKey].id;
      world.state.tool = 'seed';
    }
    if (actions & ACTION_MUTE) muted = audio.toggleMute();
    if (actions & ACTION_HELP) help = !help;
    if (actions & ACTION_PAUSE) {
      if (screen === SCREEN_PLAY) { screen = SCREEN_PAUSED; announce('Paused.'); }
      else if (screen === SCREEN_PAUSED) { screen = SCREEN_PLAY; announce('Playing.'); }
      return;
    }
    if (actions & ACTION_CONFIRM) {
      audio.unlock();
      if (help) { help = false; return; }
      if (screen === SCREEN_TITLE || screen === SCREEN_OVER) startGame();
      else if (screen === SCREEN_PAUSED) screen = SCREEN_PLAY;
      else if (screen === SCREEN_SUMMARY) screen = SCREEN_PLAY;
    }
    if ((actions & ACTION_END_DAY) && screen === SCREEN_PLAY && !help) doEndDay();
  }

  function frame(now) {
    requestAnimationFrame(frame);
    accumulator += Math.min((now - last) / 1000, MAX_FRAME);
    last = now;
    handleActions();
    for (const click of input.takeClicks()) {
      // Clicks already arrive in logical playfield coordinates from input.
      handleClick(hitTest(click.x, click.y));
    }
    while (accumulator >= STEP) {
      world.tick(STEP);
      accumulator -= STEP;
    }
    renderer.draw(world.state, screen, best, { hover: input.hover(), muted, help });
  }

  document.addEventListener('visibilitychange', () => {
    if (document.hidden && screen === SCREEN_PLAY) {
      screen = SCREEN_PAUSED;
      announce('Paused.');
    }
  });

  announce('Rainbow Garden. Press Space or click to start.');
  requestAnimationFrame(frame);
}

if (shot) runShot(shot);
else runGame();
