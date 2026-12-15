// Headless rule tests for Twin Panels. Run: node tests/rules.test.mjs
// These exercise the same state.js rules the browser plays: difference
// counts, click resolution on both pictures, the remaining counter, win and
// time-up transitions, hint targeting and cooldown, scoring, and star
// recording. The browser pixel test (tests/browser-test.mjs) separately
// proves the two painted pictures differ only inside the declared spots.
import assert from 'node:assert/strict';
import { DIFFS_PER_SCENE, SCENE_COUNT, TOTAL_DIFFS, TIERS, findPoints, starsFor } from '../game/src/config.js';
import { SCENES } from '../game/src/scenes.js';
import {
  EV_ALREADY, EV_FOUND, EV_HINT, EV_MISTAKE, EV_TIMEUP, EV_WIN, SCREEN_TIMEUP,
  SCREEN_WIN, clickAt, createProgress, createRun, diffAt, moveFocus, recordWin,
  remaining, scoreBreakdown, tick, totalStars, useHint,
} from '../game/src/state.js';

let passed = 0;
function check(name, fn) {
  fn();
  passed += 1;
  console.log(`ok ${passed} - ${name}`);
}

// A point far from every difference in a scene (for mistake clicks).
function farPoint(run) {
  for (let y = 16; y < 560; y += 16) {
    for (let x = 16; x < 600; x += 16) {
      if (!diffAt(run, x, y)) return { x, y };
    }
  }
  throw new Error('no far point found');
}

check('catalogue shape: 10 scenes, 7 differences each, 70 total', () => {
  assert.equal(SCENES.length, SCENE_COUNT);
  assert.equal(TOTAL_DIFFS, 70);
  for (const scene of SCENES) assert.equal(scene.diffs.length, DIFFS_PER_SCENE, scene.id);
});

check('every scene declares unique ids, in-bounds centres and a known tier', () => {
  for (const scene of SCENES) {
    assert.ok(TIERS[scene.tier], scene.id);
    const ids = new Set(scene.diffs.map((d) => d.id));
    assert.equal(ids.size, scene.diffs.length, scene.id);
    for (const d of scene.diffs) {
      const centers = d.centers ?? [{ x: d.x, y: d.y }];
      for (const c of centers) {
        assert.ok(c.x >= 0 && c.x <= 604 && c.y >= 0 && c.y <= 568, `${scene.id}/${d.id}`);
      }
      assert.ok(d.r >= 20 && d.r <= 80, `${scene.id}/${d.id} radius`);
      assert.ok(d.label.length > 8, `${scene.id}/${d.id} label`);
    }
  }
});

check('difference kinds are varied across the game', () => {
  const kinds = new Set(SCENES.flatMap((s) => s.diffs.map((d) => d.kind)));
  for (const k of ['colour', 'missing', 'added', 'moved', 'size', 'pattern', 'count']) {
    assert.ok(kinds.has(k), k);
  }
});

check('clicking each difference centre finds it, on either picture', () => {
  for (let i = 0; i < SCENES.length; i++) {
    const run = createRun(i);
    let now = 0;
    for (const d of run.scene.diffs) {
      const centers = d.centers ?? [{ x: d.x, y: d.y }];
      // Alternate panels: scene coordinates are shared, side only matters
      // for the mistake flash, and both must register the find.
      const side = run.found.size % 2;
      const ev = clickAt(run, centers[0].x, centers[0].y, side, now += 1);
      assert.ok(ev & EV_FOUND, `${run.scene.id}/${d.id}`);
      assert.ok(run.found.has(d.id));
    }
    assert.equal(run.screen, SCREEN_WIN, run.scene.id);
  }
});

check('the remaining counter decrements once per find', () => {
  const run = createRun(0);
  assert.equal(remaining(run), 7);
  let now = 0;
  for (const d of run.scene.diffs) {
    const before = remaining(run);
    clickAt(run, d.x, d.y, 0, now += 1);
    assert.equal(remaining(run), before - 1);
  }
  assert.equal(remaining(run), 0);
});

check('finding all differences wins and pays the time bonus', () => {
  const run = createRun(2);
  run.timeLeft = 40;
  let now = 0;
  let ev = 0;
  for (const d of run.scene.diffs) ev = clickAt(run, d.x, d.y, 1, now += 1);
  assert.ok(ev & EV_WIN);
  assert.equal(run.screen, SCREEN_WIN);
  assert.equal(run.winBonus, 40 * 5);
  assert.ok(run.stars >= 1 && run.stars <= 3);
  const rows = scoreBreakdown(run);
  const sum = rows.slice(0, -1).reduce((a, [, v]) => a + v, 0);
  assert.equal(sum, run.score, 'breakdown sums to the total');
});

check('a click away from every difference is a mistake with penalties', () => {
  const run = createRun(0);
  const p = farPoint(run);
  const scoreBefore = run.score;
  const timeBefore = run.timeLeft;
  const ev = clickAt(run, p.x, p.y, 0, 1);
  assert.ok(ev & EV_MISTAKE);
  assert.equal(run.mistakes, 1);
  assert.equal(run.streak, 0);
  assert.equal(run.score, Math.max(0, scoreBefore - 50));
  assert.equal(run.timeLeft, timeBefore - 5);
  assert.equal(remaining(run), 7);
});

check('re-clicking a found difference is a no-op, not a mistake', () => {
  const run = createRun(0);
  const d = run.scene.diffs[0];
  clickAt(run, d.x, d.y, 0, 1);
  const ev = clickAt(run, d.x, d.y, 1, 2);
  assert.ok(ev & EV_ALREADY);
  assert.equal(run.mistakes, 0);
  assert.equal(run.found.size, 1);
});

check('timer expiry ends the run as time-up', () => {
  const run = createRun(3);
  run.timeLeft = 2;
  assert.equal(tick(run, 1, 1), 0);
  assert.ok(tick(run, 1.5, 2.5) & EV_TIMEUP);
  assert.equal(run.screen, SCREEN_TIMEUP);
  assert.equal(run.timeLeft, 0);
});

check('a mistake that spends the last seconds also ends the run', () => {
  const run = createRun(3);
  run.timeLeft = 4;
  const p = farPoint(run);
  const ev = clickAt(run, p.x, p.y, 0, 1);
  assert.ok(ev & EV_TIMEUP);
  assert.equal(run.screen, SCREEN_TIMEUP);
});

check('hint targets an unfound difference and respects its cooldown', () => {
  const run = createRun(4);
  const first = run.scene.diffs[0];
  clickAt(run, first.x, first.y, 0, 1);
  assert.ok(useHint(run, 2) & EV_HINT);
  assert.ok(run.hint);
  assert.notEqual(run.hint.id, first.id);
  assert.ok(!run.found.has(run.hint.id));
  assert.equal(run.hintsUsed, 1);
  assert.equal(useHint(run, 3), 0, 'cooldown blocks a second hint');
  tick(run, 13, 16);
  assert.ok(useHint(run, 16) & EV_HINT, 'hint returns after cooldown');
});

check('streaks pay more and stars reward clean fast hunts', () => {
  assert.ok(findPoints(3) > findPoints(1));
  assert.equal(starsFor(0, 0, 60, 120), 3);
  assert.equal(starsFor(2, 1, 10, 120), 2);
  assert.equal(starsFor(5, 2, 5, 120), 1);
});

check('keyboard focus moves and clamps inside the panel', () => {
  const run = createRun(0);
  moveFocus(run, -1000, -1000);
  assert.equal(run.focus.x, 10);
  assert.equal(run.focus.y, 10);
  assert.ok(run.focus.active);
  moveFocus(run, 10000, 10000);
  assert.equal(run.focus.x, 594);
  assert.equal(run.focus.y, 558);
});

check('winning records stars and best score in progress', () => {
  const progress = createProgress();
  const run = createRun(1);
  run.timeLeft = 90;
  let now = 0;
  for (const d of run.scene.diffs) clickAt(run, d.x, d.y, 0, now += 1);
  recordWin(progress, run);
  assert.equal(progress.stars[1], run.stars);
  assert.equal(progress.best[1], run.score);
  assert.equal(totalStars(progress), run.stars);
  // A weaker replay does not lower the record.
  const weak = createRun(1);
  weak.timeLeft = 5;
  for (const d of weak.scene.diffs) clickAt(weak, d.x, d.y, 0, now += 1);
  recordWin(progress, weak);
  assert.equal(progress.best[1], run.score);
});

console.log(`\n${passed} checks passed`);
