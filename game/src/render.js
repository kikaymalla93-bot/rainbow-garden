// Drawing only: the world's state and the current screen in, pixels out. The
// 1280x720 playfield is scaled to fit the window and centred, the margin filled
// with the backdrop colour. All art is drawn with canvas shapes and text —
// no image files, no network. This file also owns the layout, so it exports
// hitTest() for the main loop's clicks.

import { CROPS, DAYS_PER_SEASON, END_DAY, FIELD, FONT, GRID, PALETTE, SEASONS, TOOLBAR, TOOLS, TOTAL_DAYS } from './config.js';
import { cropById, seasonOf } from './world.js';

export const SCREEN_TITLE = 'title';
export const SCREEN_PLAY = 'play';
export const SCREEN_PAUSED = 'paused';
export const SCREEN_SUMMARY = 'summary';
export const SCREEN_OVER = 'over';

const TOOL_BUTTONS = { x: 24, y: TOOLBAR.y + 8, w: 104, h: 88, gap: 8 };
const SEED_CARDS = { x: 480, y: TOOLBAR.y + 8, w: 118, h: 88, gap: 8 };

export function plotRect(index) {
  const col = index % GRID.cols;
  const row = Math.floor(index / GRID.cols);
  return {
    x: GRID.x + col * (GRID.cellW + GRID.gap),
    y: GRID.y + row * (GRID.cellH + GRID.gap),
    w: GRID.cellW,
    h: GRID.cellH,
  };
}

export function hitTest(x, y) {
  if (x >= END_DAY.x && x <= END_DAY.x + END_DAY.w && y >= END_DAY.y && y <= END_DAY.y + END_DAY.h) {
    return { kind: 'endday' };
  }
  if (y >= 8 && y <= 40 && x >= 1150 && x <= 1190) return { kind: 'mute' };
  if (y >= 8 && y <= 40 && x >= 1196 && x <= 1256) return { kind: 'help' };
  if (y >= TOOLBAR.y && y <= TOOLBAR.y + TOOLBAR.height) {
    for (let i = 0; i < TOOLS.length; i += 1) {
      const bx = TOOL_BUTTONS.x + i * (TOOL_BUTTONS.w + TOOL_BUTTONS.gap);
      if (x >= bx && x <= bx + TOOL_BUTTONS.w && y >= TOOL_BUTTONS.y && y <= TOOL_BUTTONS.y + TOOL_BUTTONS.h) {
        return { kind: 'tool', id: TOOLS[i].id };
      }
    }
    for (let i = 0; i < CROPS.length; i += 1) {
      const bx = SEED_CARDS.x + i * (SEED_CARDS.w + SEED_CARDS.gap);
      if (x >= bx && x <= bx + SEED_CARDS.w && y >= SEED_CARDS.y && y <= SEED_CARDS.y + SEED_CARDS.h) {
        return { kind: 'crop', id: CROPS[i].id };
      }
    }
  }
  for (let i = 0; i < GRID.cols * GRID.rows; i += 1) {
    const r = plotRect(i);
    if (x >= r.x && x <= r.x + r.w && y >= r.y && y <= r.y + r.h) return { kind: 'plot', index: i };
  }
  return null;
}

export function createRenderer(canvas) {
  const context = canvas.getContext('2d');
  const view = { scale: 1, x: 0, y: 0 };
  const fonts = new Map();

  function resize() {
    const ratio = window.devicePixelRatio || 1;
    const width = Math.round(window.innerWidth * ratio);
    const height = Math.round(window.innerHeight * ratio);
    canvas.width = width;
    canvas.height = height;
    view.scale = Math.min(width / FIELD.width, height / FIELD.height);
    view.x = (width - FIELD.width * view.scale) / 2;
    view.y = (height - FIELD.height * view.scale) / 2;
  }

  function text(value, x, y, size, color, align, baseline) {
    const key = `${size}`;
    if (!fonts.has(key)) fonts.set(key, `${size}px ${FONT}`);
    context.font = fonts.get(key);
    context.fillStyle = color;
    context.textAlign = align || 'left';
    context.textBaseline = baseline || 'alphabetic';
    context.fillText(value, x, y);
  }

  function roundRect(x, y, w, h, r) {
    context.beginPath();
    context.moveTo(x + r, y);
    context.arcTo(x + w, y, x + w, y + h, r);
    context.arcTo(x + w, y + h, x, y + h, r);
    context.arcTo(x, y + h, x, y, r);
    context.arcTo(x, y, x + w, y, r);
    context.closePath();
  }

  function drawPlant(plot, rect, time) {
    const cx = rect.x + rect.w / 2;
    const base = rect.y + rect.h - 14;
    const crop = cropById(plot.crop);
    const stage = plot.withered ? -1 : plot.growth <= 0 ? 0 : plot.growth < crop.days * 0.5 ? 1 : plot.growth < crop.days ? 2 : 3;
    if (stage === -1) {
      // Withered: brown drooping stalk.
      context.strokeStyle = '#8a6d3b';
      context.lineWidth = 4;
      context.beginPath();
      context.moveTo(cx, base);
      context.quadraticCurveTo(cx - 12, base - 18, cx - 18, base - 26);
      context.stroke();
      text('🥀', cx, base - 22, 26, '#000', 'center');
      return;
    }
    if (stage === 0) {
      context.fillStyle = '#5b3a1e';
      context.beginPath();
      context.arc(cx - 8, base - 4, 3, 0, Math.PI * 2);
      context.arc(cx + 6, base - 6, 3, 0, Math.PI * 2);
      context.arc(cx + 14, base - 3, 3, 0, Math.PI * 2);
      context.fill();
      return;
    }
    const sway = Math.sin(time * 2 + rect.x) * 3;
    const height = stage === 1 ? 22 : stage === 2 ? 40 : 52;
    context.strokeStyle = crop.leaf;
    context.lineWidth = 5;
    context.beginPath();
    context.moveTo(cx, base);
    context.quadraticCurveTo(cx + sway, base - height / 2, cx + sway, base - height);
    context.stroke();
    // Leaves.
    context.fillStyle = crop.leaf;
    for (const side of [-1, 1]) {
      context.beginPath();
      context.ellipse(cx + side * 12, base - height * 0.55, 12, 6, side * 0.6, 0, Math.PI * 2);
      context.fill();
    }
    if (stage >= 2) {
      context.beginPath();
      context.ellipse(cx - sway, base - height * 0.8, 10, 5, -0.5, 0, Math.PI * 2);
      context.fill();
    }
    if (stage === 3) {
      text(crop.emoji, cx + sway, base - height - 6, crop.id === 'pumpkin' ? 40 : 34, '#000', 'center');
    } else if (stage === 2) {
      context.fillStyle = crop.fruit;
      context.beginPath();
      context.arc(cx + sway, base - height - 2, 6, 0, Math.PI * 2);
      context.fill();
    }
  }

  function drawPlot(plot, index, time, hoverIndex) {
    const r = plotRect(index);
    context.fillStyle = plot.watered ? PALETTE.soilWet : PALETTE.soil;
    roundRect(r.x, r.y, r.w, r.h, 12);
    context.fill();
    // Furrows.
    context.strokeStyle = 'rgba(0,0,0,0.25)';
    context.lineWidth = 3;
    for (let f = 1; f <= 3; f += 1) {
      context.beginPath();
      context.moveTo(r.x + 12, r.y + (r.h / 4) * f);
      context.lineTo(r.x + r.w - 12, r.y + (r.h / 4) * f);
      context.stroke();
    }
    if (plot.crop) drawPlant(plot, r, time);
    if (plot.weed) {
      text('🌿', r.x + r.w / 2, r.y + r.h / 2 + 8, 34, '#000', 'center');
      text('weed', r.x + r.w / 2, r.y + r.h - 8, 13, '#e8f5d8', 'center');
    }
    if (plot.watered && plot.crop && !plot.withered) {
      context.fillStyle = 'rgba(79,195,247,0.85)';
      for (let d = 0; d < 3; d += 1) {
        const dx = r.x + 24 + d * 18 + Math.sin(time * 3 + d) * 3;
        context.beginPath();
        context.arc(dx, r.y + 14 + (d % 2) * 8, 3.5, 0, Math.PI * 2);
        context.fill();
      }
    }
    if (plot.crop && !plot.withered) {
      const crop = cropById(plot.crop);
      const pct = Math.min(1, plot.growth / crop.days);
      context.fillStyle = 'rgba(0,0,0,0.35)';
      roundRect(r.x + 12, r.y + r.h - 12, r.w - 24, 6, 3);
      context.fill();
      context.fillStyle = pct >= 1 ? '#ffd94d' : '#8be28b';
      roundRect(r.x + 12, r.y + r.h - 12, (r.w - 24) * pct, 6, 3);
      context.fill();
      if (pct >= 1) text('READY ✓', r.x + r.w - 10, r.y + 20, 14, '#ffd94d', 'right');
    }
    if (hoverIndex === index) {
      context.strokeStyle = '#ffd94d';
      context.lineWidth = 4;
      roundRect(r.x - 2, r.y - 2, r.w + 4, r.h + 4, 14);
      context.stroke();
    }
  }

  function drawSky(state, time) {
    const season = seasonOf(state.day);
    const grad = context.createLinearGradient(0, 0, 0, FIELD.height);
    grad.addColorStop(0, season.sky);
    grad.addColorStop(0.7, season.sky2);
    grad.addColorStop(1, season.ground);
    context.fillStyle = grad;
    context.fillRect(0, 0, FIELD.width, FIELD.height);
    // Sun.
    const sx = 1180;
    const sy = 60 + Math.sin(time * 0.3) * 4;
    context.fillStyle = '#ffd94d';
    context.beginPath();
    context.arc(sx, sy, 30, 0, Math.PI * 2);
    context.fill();
    context.strokeStyle = 'rgba(255,217,77,0.6)';
    context.lineWidth = 5;
    context.beginPath();
    context.arc(sx, sy, 40, 0, Math.PI * 2);
    context.stroke();
    // Drifting clouds.
    context.fillStyle = 'rgba(255,255,255,0.85)';
    for (let c = 0; c < 3; c += 1) {
      const cx = ((time * 12 + c * 420) % 1500) - 120;
      const cy = 44 + c * 26;
      context.beginPath();
      context.ellipse(cx, cy, 46, 16, 0, 0, Math.PI * 2);
      context.ellipse(cx + 30, cy + 4, 34, 13, 0, 0, Math.PI * 2);
      context.fill();
    }
    if (state.weather.id === 'rain' || state.weather.id === 'storm') {
      context.strokeStyle = 'rgba(120,170,220,0.7)';
      context.lineWidth = 2;
      for (let d = 0; d < 24; d += 1) {
        const dx = ((d * 53 + time * 260) % 1300);
        const dy = ((d * 97 + time * 420) % 560) + 100;
        context.beginPath();
        context.moveTo(dx, dy);
        context.lineTo(dx - 6, dy + 14);
        context.stroke();
      }
    }
    // Butterflies and a bee.
    for (let b = 0; b < 3; b += 1) {
      const bx = 200 + b * 380 + Math.sin(time * 0.7 + b * 2) * 40;
      const by = 150 + Math.cos(time * 1.1 + b) * 18;
      const wing = Math.sin(time * 10 + b) * 6;
      context.fillStyle = b === 2 ? '#f7c948' : ['#f78fb3', '#a78bfa'][b];
      context.beginPath();
      context.ellipse(bx - wing, by, 7, 5, -0.4, 0, Math.PI * 2);
      context.ellipse(bx + wing, by, 7, 5, 0.4, 0, Math.PI * 2);
      context.fill();
    }
    // Grass strip behind the beds.
    context.fillStyle = season.ground;
    context.fillRect(0, 108, FIELD.width, 20);
  }

  function drawHud(state, ui) {
    context.fillStyle = 'rgba(30,45,32,0.92)';
    context.fillRect(0, 0, FIELD.width, 52);
    text('🌈 Rainbow Garden', 20, 35, 26, '#fff8e7', 'left');
    text(`🪙 ${state.coins}`, 300, 35, 24, PALETTE.coin, 'left');
    text(`🧺 ${state.harvested}`, 430, 35, 24, '#fff8e7', 'left');
    text(`Earned ${state.earned}`, 540, 35, 20, '#cfe8c0', 'left');
    const season = seasonOf(state.day);
    text(`Day ${Math.min(state.day, TOTAL_DAYS)} / ${TOTAL_DAYS}  •  ${season.name}`, 700, 35, 22, '#fff8e7', 'left');
    text(`${state.weather.icon} ${state.weather.name}`, 980, 35, 22, '#fff8e7', 'left');
    text(ui.muted ? '🔇' : '🔊', 1150, 35, 22, '#fff8e7', 'left');
    text('?', 1196, 35, 22, '#fff8e7', 'left');
    // Season calendar: 7 day cells of the current season week.
    const weekStart = Math.min(Math.floor((state.day - 1) / DAYS_PER_SEASON) * DAYS_PER_SEASON + 1, TOTAL_DAYS - DAYS_PER_SEASON + 1);
    text(`${season.name} calendar`, 20, 84, 16, '#2b2b1e', 'left');
    for (let i = 0; i < DAYS_PER_SEASON; i += 1) {
      const d = weekStart + i;
      const x = 190 + i * 52;
      const today = d === state.day;
      const past = d < state.day;
      context.fillStyle = today ? '#ffd94d' : past ? '#b9d6a0' : '#fff8e7';
      roundRect(x, 64, 44, 30, 8);
      context.fill();
      context.strokeStyle = 'rgba(0,0,0,0.2)';
      context.lineWidth = 1;
      context.stroke();
      text(past ? '✓' : String(d), x + 22, 85, 16, '#2b2b1e', 'center');
    }
    text(`Next: ${state.nextWeather.icon} ${state.nextWeather.name}`, 590, 84, 16, '#2b2b1e', 'left');
    // Last log line, kept short so it never runs under the sun.
    if (state.log.length > 0) text(state.log[0].slice(0, 32), 830, 84, 15, '#2b2b1e', 'left');
  }

  function drawToolbar(state) {
    context.fillStyle = 'rgba(30,45,32,0.92)';
    context.fillRect(0, TOOLBAR.y, FIELD.width, TOOLBAR.height);
    // Tool buttons.
    for (let i = 0; i < TOOLS.length; i += 1) {
      const t = TOOLS[i];
      const bx = TOOL_BUTTONS.x + i * (TOOL_BUTTONS.w + TOOL_BUTTONS.gap);
      const selected = state.tool === t.id;
      context.fillStyle = selected ? '#ffd94d' : '#fff8e7';
      roundRect(bx, TOOL_BUTTONS.y, TOOL_BUTTONS.w, TOOL_BUTTONS.h, 12);
      context.fill();
      const icon = { seed: '🌱', water: '💧', harvest: '🧺', clear: '🪓' }[t.id];
      text(icon, bx + TOOL_BUTTONS.w / 2, TOOL_BUTTONS.y + 40, 30, '#000', 'center');
      text(t.name, bx + TOOL_BUTTONS.w / 2, TOOL_BUTTONS.y + 66, 16, '#2b2b1e', 'center');
      text(`[${t.key}]`, bx + TOOL_BUTTONS.w / 2, TOOL_BUTTONS.y + 82, 12, '#6b7a5e', 'center');
    }
    for (let i = 0; i < CROPS.length; i += 1) {
      const c = CROPS[i];
      const bx = SEED_CARDS.x + i * (SEED_CARDS.w + SEED_CARDS.gap);
      const selected = state.tool === 'seed' && state.crop === c.id;
      context.fillStyle = selected ? '#ffd94d' : '#fff8e7';
      roundRect(bx, SEED_CARDS.y, SEED_CARDS.w, SEED_CARDS.h, 12);
      context.fill();
      text(c.emoji, bx + SEED_CARDS.w / 2, SEED_CARDS.y + 34, 28, '#000', 'center');
      text(c.name, bx + SEED_CARDS.w / 2, SEED_CARDS.y + 56, 14, '#2b2b1e', 'center');
      text(`🪙${c.cost}  ×${state.seeds[c.id] || 0}`, bx + SEED_CARDS.w / 2, SEED_CARDS.y + 76, 13, '#6b7a5e', 'center');
    }
    // End Day button.
    context.fillStyle = '#58b368';
    roundRect(END_DAY.x, END_DAY.y, END_DAY.w, END_DAY.h, 14);
    context.fill();
    context.strokeStyle = '#ffd94d';
    context.lineWidth = 3;
    context.stroke();
    text('🌙 End Day', END_DAY.x + END_DAY.w / 2, END_DAY.y + 38, 22, '#fff8e7', 'center');
    text('[Space]', END_DAY.x + END_DAY.w / 2, END_DAY.y + 64, 14, '#e8f5d8', 'center');
  }

  function drawCursorTool(state, hover) {
    if (!hover || hover.x < 0) return;
    const hit = hitTest(hover.x, hover.y);
    if (!hit || hit.kind !== 'plot') return;
    const icon = { seed: '🌱', water: '💧', harvest: '🧺', clear: '🪓' }[state.tool];
    text(icon, hover.x, hover.y - 8, 26, '#000', 'center');
    if (state.tool === 'water') {
      context.fillStyle = 'rgba(79,195,247,0.9)';
      for (let d = 0; d < 3; d += 1) {
        context.beginPath();
        context.arc(hover.x - 10 + d * 10, hover.y + 14, 3, 0, Math.PI * 2);
        context.fill();
      }
    }
  }

  function drawPanel(title, lines, prompt) {
    const width = 640;
    const height = 150 + lines.length * 32;
    const x = (FIELD.width - width) / 2;
    const y = (FIELD.height - height) / 2;
    context.fillStyle = 'rgba(0,0,0,0.45)';
    context.fillRect(0, 0, FIELD.width, FIELD.height);
    context.fillStyle = PALETTE.panel;
    roundRect(x, y, width, height, 18);
    context.fill();
    context.strokeStyle = '#58b368';
    context.lineWidth = 4;
    context.stroke();
    text(title, FIELD.width / 2, y + 62, 42, PALETTE.text, 'center');
    for (let i = 0; i < lines.length; i += 1) {
      text(lines[i], FIELD.width / 2, y + 108 + i * 32, 20, PALETTE.muted, 'center');
    }
    text(prompt, FIELD.width / 2, y + height - 28, 20, PALETTE.buttonDark, 'center');
  }

  function draw(state, screen, best, ui) {
    context.setTransform(1, 0, 0, 1, 0, 0);
    context.fillStyle = PALETTE.backdrop;
    context.fillRect(0, 0, canvas.width, canvas.height);
    context.setTransform(view.scale, 0, 0, view.scale, view.x, view.y);
    drawSky(state, state.time);
    const hoverIndex = (() => {
      if (!ui.hover) return -1;
      const hit = hitTest(ui.hover.x, ui.hover.y);
      return hit && hit.kind === 'plot' ? hit.index : -1;
    })();
    for (let i = 0; i < state.plots.length; i += 1) drawPlot(state.plots[i], i, state.time, hoverIndex);
    drawHud(state, ui);
    drawToolbar(state);
    drawCursorTool(state, ui.hover);
    if (screen === SCREEN_TITLE) {
      drawPanel('🌈 Rainbow Garden', [
        'Plant seeds, water them, harvest for coins.',
        'Seasons change every 7 days — plant the right crop',
        'for the season and watch out for weeds and storms.',
        `Best score: ${best} coins earned`,
      ], 'Press Space or click to start  •  H for help');
    } else if (screen === SCREEN_PAUSED) {
      drawPanel('Paused', ['The garden waits for you.'], 'Press P or click to resume');
    } else if (screen === SCREEN_SUMMARY && state.dayStats) {
      drawPanel(`Day ${state.dayStats.day} complete`, [state.dayStats.text, `Coins: ${state.coins}  •  Harvested: ${state.harvested}  •  Earned: ${state.earned}`], 'Press Space or click to start the next day');
    } else if (screen === SCREEN_OVER) {
      drawPanel('Season Complete! 🎉', [
        `Final score: ${state.earned} coins earned`,
        `Harvested ${state.harvested} crops  •  Planted ${state.planted}`,
        `Best: ${Math.max(best, state.earned)} coins`,
      ], 'Press Space or click to play again');
    }
    if (ui.help) {
      drawPanel('How to play', [
        '1 / 2 / 3 / 4 — Seeds, Water, Harvest, Clear tools',
        'Q W E R T — pick Carrot, Tomato, Strawberry, Sunflower, Pumpkin',
        'Click a plot to use the tool. Click a seed card to select it',
        '(it buys 1 seed if you have none). B buys a seed.',
        'Space — End Day. Plants grow overnight if watered.',
        'Rain waters everything. Storms can snap a plant.',
        'M — mute. P — pause. Goal: earn as many coins as you can in 28 days.',
      ], 'Press H or click to close help');
    }
  }

  resize();
  window.addEventListener('resize', resize);
  return {
    draw,
    /** Convert CSS pixels inside the canvas element to logical playfield coords. */
    toLogical(cssX, cssY, rectW, rectH) {
      const deviceX = (cssX / rectW) * canvas.width;
      const deviceY = (cssY / rectH) * canvas.height;
      return { x: (deviceX - view.x) / view.scale, y: (deviceY - view.y) / view.scale };
    },
  };
}
