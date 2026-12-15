// Twin Panels: input. Pointer clicks on either picture map to scene
// coordinates; the keyboard moves a focus ring and confirms with Enter.
// Everything is reported to the shell as plain actions so the rules in
// state.js stay the only place that decides what a click means.
import { PANEL_H, PANEL_LEFT_X, PANEL_RIGHT_X, PANEL_W, PANEL_Y } from './config.js';

export const ACT_CLICK = 'click';
export const ACT_HINT = 'hint';
export const ACT_PAUSE = 'pause';
export const ACT_ZOOM = 'zoom';
export const ACT_MUTE = 'mute';
export const ACT_CONFIRM = 'confirm';
export const ACT_BACK = 'back';
export const ACT_NEXT = 'next';
export const ACT_RETRY = 'retry';
export const ACT_MOVE = 'move';
export const ACT_PICK = 'pick';

// Convert a pointer event to view coordinates (the canvas is CSS-scaled).
export function viewPoint(canvas, event) {
  const rect = canvas.getBoundingClientRect();
  return {
    x: ((event.clientX - rect.left) / rect.width) * canvas.width,
    y: ((event.clientY - rect.top) / rect.height) * canvas.height,
  };
}

// Which panel a view point is in, and where in scene coordinates.
// Returns null outside both panels.
export function panelPoint(view) {
  const y = view.y - PANEL_Y;
  if (y < 0 || y > PANEL_H) return null;
  const lx = view.x - PANEL_LEFT_X;
  if (lx >= 0 && lx <= PANEL_W) return { x: lx, y, side: 0 };
  const rx = view.x - PANEL_RIGHT_X;
  if (rx >= 0 && rx <= PANEL_W) return { x: rx, y, side: 1 };
  return null;
}

const FOCUS_STEP = 18;

// Attach listeners; `emit(action, data)` receives every action. Pointer
// position is tracked for the magnifier lens and hover ring.
export function createInput(canvas, emit) {
  const pointer = { x: -1, y: -1, inside: false };

  canvas.addEventListener('pointermove', (event) => {
    const p = viewPoint(canvas, event);
    pointer.x = p.x;
    pointer.y = p.y;
    pointer.inside = true;
  });
  canvas.addEventListener('pointerleave', () => {
    pointer.inside = false;
  });
  canvas.addEventListener('pointerdown', (event) => {
    const p = viewPoint(canvas, event);
    pointer.x = p.x;
    pointer.y = p.y;
    emit(ACT_CLICK, p);
  });

  window.addEventListener('keydown', (event) => {
    const key = event.key;
    if (key.startsWith('Arrow')) {
      event.preventDefault();
      const dx = key === 'ArrowLeft' ? -FOCUS_STEP : key === 'ArrowRight' ? FOCUS_STEP : 0;
      const dy = key === 'ArrowUp' ? -FOCUS_STEP : key === 'ArrowDown' ? FOCUS_STEP : 0;
      emit(ACT_MOVE, { dx, dy });
    } else if (key === 'Enter' || key === ' ') {
      event.preventDefault();
      emit(ACT_CONFIRM, null);
    } else if (key === 'h' || key === 'H') emit(ACT_HINT, null);
    else if (key === 'p' || key === 'P' || key === 'Escape') emit(ACT_PAUSE, null);
    else if (key === 'z' || key === 'Z') emit(ACT_ZOOM, null);
    else if (key === 'm' || key === 'M') emit(ACT_MUTE, null);
    else if (key === 'n' || key === 'N') emit(ACT_NEXT, null);
    else if (key === 'r' || key === 'R') emit(ACT_RETRY, null);
    else if (key === 'b' || key === 'B') emit(ACT_BACK, null);
    else if (/^[0-9]$/.test(key)) emit(ACT_PICK, { digit: Number(key) });
  });

  return { pointer };
}
