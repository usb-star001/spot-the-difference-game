// Twin Panels: the pure game rules. No DOM, no canvas: a run is a plain object
// and every action (click, hint, tick) is a function over it, so the headless
// tests exercise exactly the rules the browser plays.
import {
  DIFFS_PER_SCENE, FIND_POINTS, HINT_COOLDOWN_S, HINT_POINTS, HINT_PULSE_S,
  MISTAKE_POINTS, MISTAKE_SECONDS, TIME_BONUS_PER_S, TIERS, findPoints, starsFor,
} from './config.js';
import { SCENES } from './scenes.js';

export const SCREEN_LEVELS = 'levels';
export const SCREEN_PLAY = 'play';
export const SCREEN_PAUSED = 'paused';
export const SCREEN_WIN = 'win';
export const SCREEN_TIMEUP = 'timeup';

// Event flags returned by the action functions so the shell can play sounds
// and announce results without re-deriving what happened.
export const EV_FOUND = 1;
export const EV_MISTAKE = 2;
export const EV_WIN = 4;
export const EV_TIMEUP = 8;
export const EV_HINT = 16;
export const EV_ALREADY = 32;

// A fresh run on one scene. `found` holds difference ids; `focus` is the
// keyboard ring in scene coordinates; `hint` names the pulsed difference.
export function createRun(sceneIndex) {
  const scene = SCENES[sceneIndex];
  const tier = TIERS[scene.tier];
  return {
    sceneIndex,
    scene,
    tier,
    screen: SCREEN_PLAY,
    found: new Set(),
    mistakes: 0,
    hintsUsed: 0,
    streak: 0,
    bestStreak: 0,
    score: 0,
    findTotal: 0, // points actually paid by finds (base + streak bonus)
    mistakeDeducted: 0, // points actually deducted (the score floors at 0)
    hintDeducted: 0,
    timeLeft: tier.timeLimit,
    hintCooldown: 0,
    hint: null, // { id, until } while a hint pulse is showing
    lastMistake: null, // { x, y, side, until } for the red X flash
    lastFind: null, // { id, points, until } for the "+100" pop
    focus: { x: 302, y: 284, active: false },
    zoom: false,
    elapsed: 0,
    winBonus: 0,
    stars: 0,
  };
}

export function remaining(run) {
  return run.scene.diffs.length - run.found.size;
}

// The difference a scene-space point hits, or null. A point inside an already
// found difference reports that difference with `already: true` so a repeat
// click is a gentle no-op instead of a mistake.
export function diffAt(run, x, y) {
  const tol = run.tier.tolerance;
  let best = null;
  let bestDist = Infinity;
  for (const d of run.scene.diffs) {
    // A moved object can be clicked at either its old or its new spot:
    // `centers` lists every spot that counts, `x`/`y` is the first of them.
    const centers = d.centers ?? [{ x: d.x, y: d.y }];
    for (const c of centers) {
      const dist = Math.hypot(x - c.x, y - c.y);
      if (dist <= d.r * tol && dist < bestDist) {
        best = d;
        bestDist = dist;
      }
    }
  }
  if (!best) return null;
  return { diff: best, already: run.found.has(best.id) };
}

// Resolve a click at scene coordinates (either panel maps to the same space).
// Returns an event flag; mutates the run.
export function clickAt(run, x, y, side, now) {
  if (run.screen !== SCREEN_PLAY) return 0;
  const hit = diffAt(run, x, y);
  if (hit && hit.already) return EV_ALREADY;
  if (hit) {
    run.found.add(hit.diff.id);
    run.streak += 1;
    run.bestStreak = Math.max(run.bestStreak, run.streak);
    const points = findPoints(run.streak);
    run.score += points;
    run.findTotal += points;
    run.lastFind = { id: hit.diff.id, points, until: now + 1.1 };
    if (run.hint && run.hint.id === hit.diff.id) run.hint = null;
    if (run.found.size === run.scene.diffs.length) {
      run.winBonus = Math.ceil(run.timeLeft) * TIME_BONUS_PER_S;
      run.score += run.winBonus;
      run.stars = starsFor(run.mistakes, run.hintsUsed, run.timeLeft, run.tier.timeLimit);
      run.screen = SCREEN_WIN;
      return EV_FOUND | EV_WIN;
    }
    return EV_FOUND;
  }
  run.mistakes += 1;
  run.streak = 0;
  const deducted = Math.min(run.score, MISTAKE_POINTS);
  run.score -= deducted;
  run.mistakeDeducted += deducted;
  run.timeLeft -= MISTAKE_SECONDS;
  run.lastMistake = { x, y, side, until: now + 0.8 };
  if (run.timeLeft <= 0) {
    run.timeLeft = 0;
    run.screen = SCREEN_TIMEUP;
    return EV_MISTAKE | EV_TIMEUP;
  }
  return EV_MISTAKE;
}

// Ask for a hint: pulses one unfound difference (the one nearest the focus
// ring, so keyboard players get a local nudge). Costs points, then cools down.
export function useHint(run, now) {
  if (run.screen !== SCREEN_PLAY) return 0;
  if (run.hintCooldown > 0) return 0;
  const open = run.scene.diffs.filter((d) => !run.found.has(d.id));
  if (open.length === 0) return 0;
  let pick = open[0];
  let bestDist = Infinity;
  for (const d of open) {
    const dist = Math.hypot(d.x - run.focus.x, d.y - run.focus.y);
    if (dist < bestDist) {
      bestDist = dist;
      pick = d;
    }
  }
  run.hintsUsed += 1;
  const deducted = Math.min(run.score, HINT_POINTS);
  run.score -= deducted;
  run.hintDeducted += deducted;
  run.hintCooldown = HINT_COOLDOWN_S;
  run.hint = { id: pick.id, until: now + HINT_PULSE_S };
  return EV_HINT;
}

// Advance the clock. Only the play screen counts down; expiry ends the run.
export function tick(run, dt, now) {
  if (run.screen !== SCREEN_PLAY) return 0;
  run.elapsed += dt;
  run.timeLeft -= dt;
  run.hintCooldown = Math.max(0, run.hintCooldown - dt);
  if (run.hint && now > run.hint.until) run.hint = null;
  if (run.timeLeft <= 0) {
    run.timeLeft = 0;
    run.screen = SCREEN_TIMEUP;
    return EV_TIMEUP;
  }
  return 0;
}

// Move the keyboard focus ring inside the scene, clamped to the panel.
export function moveFocus(run, dx, dy) {
  run.focus.active = true;
  run.focus.x = Math.min(594, Math.max(10, run.focus.x + dx));
  run.focus.y = Math.min(558, Math.max(10, run.focus.y + dy));
}

// Score breakdown lines for the win screen, as [label, value] pairs.
export function scoreBreakdown(run) {
  const findBase = run.found.size * FIND_POINTS;
  return [
    [`Differences found (${run.found.size}/${DIFFS_PER_SCENE})`, findBase],
    ['Streak bonus', run.findTotal - findBase],
    [`Mistakes (${run.mistakes} x -${MISTAKE_POINTS})`, -run.mistakeDeducted],
    [`Hints (${run.hintsUsed} x -${HINT_POINTS})`, -run.hintDeducted],
    [`Time bonus (${Math.ceil(run.timeLeft)}s left)`, run.winBonus],
    ['Total score', run.score],
  ];
}

// Persistent progress: best stars and best score per scene, kept in memory
// here and mirrored to localStorage by the shell.
export function createProgress() {
  return { stars: SCENES.map(() => 0), best: SCENES.map(() => 0), totalScore: 0 };
}

export function recordWin(progress, run) {
  const i = run.sceneIndex;
  progress.stars[i] = Math.max(progress.stars[i], run.stars);
  if (run.score > progress.best[i]) {
    progress.totalScore += run.score - progress.best[i];
    progress.best[i] = run.score;
  }
  return progress;
}

export function totalStars(progress) {
  return progress.stars.reduce((a, b) => a + b, 0);
}
