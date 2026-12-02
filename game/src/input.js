// Keyboard and pointer input. One-shot presses (confirm, pause, end day) are
// queued as bit flags and taken once by the loop, so a press between two frames
// is never lost and never counted twice. Pointer clicks arrive as logical
// playfield coordinates (the renderer scales the 1280x720 field to the window).

export const ACTION_CONFIRM = 1;
export const ACTION_PAUSE = 2;
export const ACTION_END_DAY = 4;
export const ACTION_MUTE = 8;
export const ACTION_HELP = 16;

const TOOL_KEYS = { Digit1: 'seed', Digit2: 'water', Digit3: 'harvest', Digit4: 'clear' };
const CROP_KEYS = { KeyQ: 0, KeyW: 1, KeyE: 2, KeyR: 3, KeyT: 4 };

export function createInput(canvas, toLogical) {
  let actions = 0;
  let toolKey = null;
  let cropKey = null;
  let buyKey = false;
  const clicks = [];
  let hover = { x: -1, y: -1 };

  window.addEventListener('keydown', (event) => {
    if (TOOL_KEYS[event.code]) { toolKey = TOOL_KEYS[event.code]; event.preventDefault(); return; }
    if (CROP_KEYS[event.code] !== undefined) { cropKey = CROP_KEYS[event.code]; event.preventDefault(); return; }
    if (event.code === 'Space' || event.code === 'Enter') {
      if (!event.repeat) actions |= ACTION_CONFIRM | ACTION_END_DAY;
      event.preventDefault();
    } else if (event.code === 'KeyP' || event.code === 'Escape') {
      if (!event.repeat) actions |= ACTION_PAUSE;
      event.preventDefault();
    } else if (event.code === 'KeyM') {
      if (!event.repeat) actions |= ACTION_MUTE;
    } else if (event.code === 'KeyB') {
      if (!event.repeat) buyKey = true;
    } else if (event.code === 'KeyH') {
      if (!event.repeat) actions |= ACTION_HELP;
    }
  });
  window.addEventListener('blur', () => { hover = { x: -1, y: -1 }; });

  canvas.addEventListener('pointerdown', (event) => {
    const rect = canvas.getBoundingClientRect();
    const p = toLogical(event.clientX - rect.left, event.clientY - rect.top, rect.width, rect.height);
    clicks.push(p);
    actions |= ACTION_CONFIRM;
  });
  canvas.addEventListener('pointermove', (event) => {
    const rect = canvas.getBoundingClientRect();
    hover = toLogical(event.clientX - rect.left, event.clientY - rect.top, rect.width, rect.height);
  });

  return {
    takeActions() {
      const taken = actions;
      actions = 0;
      return taken;
    },
    takeToolKey() {
      const t = toolKey;
      toolKey = null;
      return t;
    },
    takeCropKey() {
      const c = cropKey;
      cropKey = null;
      return c;
    },
    takeBuyKey() {
      const b = buyKey;
      buyKey = false;
      return b;
    },
    takeClicks() {
      return clicks.splice(0, clicks.length);
    },
    hover() {
      return hover;
    },
  };
}
