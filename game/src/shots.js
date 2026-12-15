// Twin Panels: screenshot staging behind ?shot=play|hint|levels|win. Each
// scene is reached by playing the real rules forward (real clicks through
// clickAt, a real hint through useHint), so every screenshot is a state a
// player can actually be in, and the same shot name always gives the same
// frame. The four shots are the entry's screenshots:
//   1-play.jpg   Harbor Dawn mid-hunt: 3 rings placed, 4 still hiding
//   2-hint.jpg   Night Street with a hint pulse ringing an unfound difference
//   3-levels.jpg The level select with stars earned on five scenes
//   4-win.jpg    The win screen with the full score breakdown
import {
  SCREEN_LEVELS, clickAt, createProgress, createRun, recordWin, useHint,
} from './state.js';

// Click the centre of a difference by id, through the real rules.
function findDiff(run, id, now) {
  const d = run.scene.diffs.find((x) => x.id === id);
  const c = d.centers ? d.centers[0] : d;
  return clickAt(run, c.x, c.y, 0, now);
}

// Play a scene to a win with a scripted number of mistakes and hints, so the
// level select can show honest stars and best scores. Two finds come first so
// the mistake and hint penalties deduct from a real score, the way a player's
// would, and the win breakdown shows them.
function winScene(sceneIndex, mistakes, hints) {
  const run = createRun(sceneIndex);
  let now = 0;
  findDiff(run, run.scene.diffs[0].id, now += 1);
  findDiff(run, run.scene.diffs[1].id, now += 1);
  for (let i = 0; i < mistakes; i++) clickAt(run, 20, 540, 0, now += 1);
  for (let i = 0; i < hints; i++) {
    run.hintCooldown = 0;
    useHint(run, now += 1);
  }
  run.timeLeft = run.tier.timeLimit * 0.45;
  for (const d of run.scene.diffs.slice(2)) findDiff(run, d.id, now += 1);
  run.lastFind = null;
  return run;
}

export function stageShot(name) {
  if (name === 'levels') {
    const progress = createProgress();
    recordWin(progress, winScene(0, 0, 0));
    recordWin(progress, winScene(1, 1, 0));
    recordWin(progress, winScene(2, 0, 0));
    recordWin(progress, winScene(3, 3, 1));
    recordWin(progress, winScene(4, 1, 1));
    return { screen: SCREEN_LEVELS, run: null, progress, levelCursor: 5 };
  }
  if (name === 'win') {
    const progress = createProgress();
    const run = winScene(1, 1, 1);
    recordWin(progress, run);
    return { screen: run.screen, run, progress, levelCursor: 1 };
  }
  if (name === 'hint') {
    const progress = createProgress();
    recordWin(progress, winScene(0, 0, 0));
    const run = createRun(4);
    findDiff(run, 'moon', 1);
    findDiff(run, 'door', 2);
    run.focus = { x: 392, y: 320, active: false };
    useHint(run, 3);
    run.timeLeft = 58;
    run.lastFind = null;
    return { screen: run.screen, run, progress, levelCursor: 4 };
  }
  // Default: mid-hunt on Harbor Dawn, three found and four still hiding.
  const progress = createProgress();
  const run = createRun(0);
  findDiff(run, 'flag', 1);
  findDiff(run, 'sail', 2);
  findDiff(run, 'crate', 3);
  run.timeLeft = 74;
  run.lastFind = null;
  return { screen: run.screen, run, progress, levelCursor: 0 };
}
