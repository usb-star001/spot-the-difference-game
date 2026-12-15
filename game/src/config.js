// Twin Panels: shared numbers for the whole game. Canvas geometry, panel layout,
// scoring, timing and difficulty tiers live here so every other module reads the
// same values and the headless tests can assert against them.

export const VIEW_W = 1280;
export const VIEW_H = 720;

// Two picture panels side by side. Each scene is painted in its own 604x568
// coordinate space and blitted into a panel at 1:1 scale.
export const PANEL_W = 604;
export const PANEL_H = 568;
export const PANEL_Y = 100;
export const PANEL_LEFT_X = 24;
export const PANEL_RIGHT_X = 652;
export const HEADER_H = 84;
export const FOOTER_Y = 676;

// Scoring: a find pays FIND_POINTS plus a streak bonus that grows with each
// consecutive find; a mistake costs points and seconds; a hint costs points
// and then cools down. Leftover seconds convert to points on a win.
export const FIND_POINTS = 100;
export const STREAK_STEP = 25;
export const STREAK_CAP = 150;
export const MISTAKE_POINTS = 50;
export const MISTAKE_SECONDS = 5;
export const HINT_POINTS = 75;
export const HINT_COOLDOWN_S = 12;
export const HINT_PULSE_S = 2.2;
export const TIME_BONUS_PER_S = 5;

// Difficulty tiers: later scenes give less time and tighter click tolerance.
// The tolerance is a multiplier on each difference's own radius.
export const TIERS = {
  easy: { label: 'Easy', timeLimit: 120, tolerance: 1.25 },
  medium: { label: 'Medium', timeLimit: 105, tolerance: 1.1 },
  hard: { label: 'Hard', timeLimit: 90, tolerance: 1.0 },
};

export const DIFFS_PER_SCENE = 7;
export const SCENE_COUNT = 10;
export const TOTAL_DIFFS = DIFFS_PER_SCENE * SCENE_COUNT;

// Star rating for a finished scene: 3 stars for a clean fast hunt, 2 for a
// solid one, 1 for any win. Used by the level select and the win screen.
export function starsFor(mistakes, hintsUsed, secondsLeft, timeLimit) {
  if (mistakes === 0 && hintsUsed === 0 && secondsLeft >= timeLimit * 0.25) return 3;
  if (mistakes <= 2 && hintsUsed <= 1) return 2;
  return 1;
}

// Points for the next find given the current streak of consecutive finds.
export function findPoints(streak) {
  return FIND_POINTS + Math.min(STREAK_CAP, STREAK_STEP * Math.max(0, streak - 1));
}

// Format seconds as m:ss for the timer readouts.
export function formatClock(seconds) {
  const s = Math.max(0, Math.ceil(seconds));
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
}
