// Keyboard and pointer input. Held keys give speed control and hiding; one-shot presses
// (jump, dash, start/restart, pause, mute) are queued as bit flags and taken once by the
// loop, so a press between two frames is never lost and never counted twice.
// Mouse clicks land on the on-screen buttons; the canvas click is a confirm (start/restart).

export const ACTION_CONFIRM = 1;
export const ACTION_PAUSE = 2;
export const ACTION_JUMP = 4;
export const ACTION_DASH = 8;
export const ACTION_MUTE = 16;

const SLOW = new Set(['ArrowLeft', 'KeyA']);
const FAST = new Set(['ArrowRight', 'KeyD']);
const JUMP = new Set(['ArrowUp', 'KeyW', 'Space']);
const HIDE = new Set(['ArrowDown', 'KeyS']);
const DASH = new Set(['ShiftLeft', 'ShiftRight', 'KeyX']);
const CONFIRM = new Set(['Enter', 'KeyR']);
const PAUSE = new Set(['KeyP', 'Escape']);
const MUTE = new Set(['KeyM']);

export function createInput(canvas, buttons) {
  let slow = false;
  let fast = false;
  let hide = false;
  let actions = 0;

  window.addEventListener('keydown', (event) => {
    if (SLOW.has(event.code)) slow = true;
    else if (FAST.has(event.code)) fast = true;
    else if (HIDE.has(event.code)) hide = true;
    else if (JUMP.has(event.code)) {
      if (!event.repeat) actions |= ACTION_JUMP | ACTION_CONFIRM;
    } else if (DASH.has(event.code)) {
      if (!event.repeat) actions |= ACTION_DASH;
    } else if (CONFIRM.has(event.code)) {
      if (!event.repeat) actions |= ACTION_CONFIRM;
    } else if (PAUSE.has(event.code)) {
      if (!event.repeat) actions |= ACTION_PAUSE;
    } else if (MUTE.has(event.code)) {
      if (!event.repeat) actions |= ACTION_MUTE;
    } else return;
    event.preventDefault();
  });
  window.addEventListener('keyup', (event) => {
    if (SLOW.has(event.code)) slow = false;
    else if (FAST.has(event.code)) fast = false;
    else if (HIDE.has(event.code)) hide = false;
  });
  // A key released while the tab is hidden never sends keyup: let go of everything on blur.
  window.addEventListener('blur', () => {
    slow = false;
    fast = false;
    hide = false;
  });
  canvas.addEventListener('pointerdown', (event) => {
    // Clicks on a button are the button's own; a click on the field confirms.
    if (event.target === canvas) actions |= ACTION_CONFIRM;
  });
  for (const [name, action] of Object.entries(buttons || {})) {
    const el = document.getElementById(name);
    if (el) el.addEventListener('click', () => { actions |= action; });
  }

  return {
    /** -1 to dawdle (farmer gains), 0 to run, 1 to sprint (farmer falls back). */
    direction() {
      return (fast ? 1 : 0) - (slow ? 1 : 0);
    },
    hiding() {
      return hide;
    },
    /** The one-shot presses since the last call, as ACTION_* flags. */
    takeActions() {
      const taken = actions;
      actions = 0;
      return taken;
    },
  };
}
