// Twin Panels: boot and the one loop. The shell owns the current screen, the
// active run and the saved progress; rules live in state.js, painting in
// render.js, and every click or key arrives here as an action from input.js.
//
// ?shot=play|hint|levels|win stages a screenshot scene (shots.js), paints it
// twice and sets window.__shotReady. window.__twinPanels exposes the rules
// and painters so automated play-tests can verify the game in a real browser.
import { SCENE_COUNT } from './config.js';
import { SCENES, paintPicture } from './scenes.js';
import {
  EV_FOUND, EV_HINT, EV_MISTAKE, EV_TIMEUP, EV_WIN, SCREEN_LEVELS, SCREEN_PAUSED,
  SCREEN_PLAY, SCREEN_TIMEUP, SCREEN_WIN, clickAt, createProgress, createRun,
  moveFocus, recordWin, remaining, tick, useHint,
} from './state.js';
import {
  ACT_BACK, ACT_CLICK, ACT_CONFIRM, ACT_HINT, ACT_MUTE, ACT_MOVE, ACT_NEXT,
  ACT_PAUSE, ACT_PICK, ACT_RETRY, ACT_ZOOM, createInput, panelPoint,
} from './input.js';
import { createRenderer, hitButton, levelCards, overlayButtons, playButtons } from './render.js';
import { isMuted, setMuted, soundClick, soundFound, soundHint, soundMistake, soundTimeup, soundWin } from './audio.js';
import { stageShot } from './shots.js';

const PROGRESS_KEY = 'twin-panels-progress-v1';
const MAX_FRAME = 0.25;

const canvas = document.getElementById('game');
const status = document.getElementById('status');
const renderer = createRenderer(canvas);

const params = new URLSearchParams(window.location.search);
const shot = params.get('shot');

function loadProgress() {
  try {
    const raw = window.localStorage.getItem(PROGRESS_KEY);
    if (!raw) return createProgress();
    const parsed = JSON.parse(raw);
    const fresh = createProgress();
    if (Array.isArray(parsed.stars)) fresh.stars = fresh.stars.map((_, i) => parsed.stars[i] | 0);
    if (Array.isArray(parsed.best)) fresh.best = fresh.best.map((_, i) => parsed.best[i] | 0);
    fresh.totalScore = fresh.best.reduce((a, b) => a + b, 0);
    return fresh;
  } catch {
    return createProgress();
  }
}

function saveProgress(progress) {
  try {
    window.localStorage.setItem(PROGRESS_KEY, JSON.stringify({ stars: progress.stars, best: progress.best }));
  } catch {
    // Storage can be off (private windows): progress then lasts this visit only.
  }
}

const game = {
  screen: SCREEN_LEVELS,
  run: null,
  progress: loadProgress(),
  levelCursor: 0,
  now: 0,
  hotButton: null,
};

function announce(message) {
  status.textContent = message;
}

function startScene(index) {
  game.run = createRun(index);
  game.screen = SCREEN_PLAY;
  game.levelCursor = index;
  announce(`Scene ${index + 1}: ${game.run.scene.name}. Find ${game.run.scene.diffs.length} differences.`);
}

function toLevels() {
  game.screen = SCREEN_LEVELS;
  game.run = null;
  announce('Level select.');
}

function onEvents(events) {
  const run = game.run;
  if (!run) return;
  if (events & EV_WIN) {
    recordWin(game.progress, run);
    saveProgress(game.progress);
    game.screen = SCREEN_WIN;
    soundWin();
    announce(`Scene complete. Score ${run.score}. ${run.stars} stars.`);
  } else if (events & EV_TIMEUP) {
    game.screen = SCREEN_TIMEUP;
    soundTimeup();
    announce(`Time up. You found ${run.found.size} of ${run.scene.diffs.length}.`);
  } else if (events & EV_FOUND) {
    soundFound(run.streak);
    announce(`Found. ${remaining(run)} left.`);
  } else if (events & EV_MISTAKE) {
    soundMistake();
    announce(`Not a difference. ${remaining(run)} left.`);
  } else if (events & EV_HINT) {
    soundHint();
    announce('Hint: look for the pulsing ring.');
  }
}

function pressButton(id) {
  const run = game.run;
  soundClick();
  if (id === 'hint' && run) onEvents(useHint(run, game.now));
  else if (id === 'zoom' && run) run.zoom = !run.zoom;
  else if (id === 'pause' && run && game.screen === SCREEN_PLAY) {
    run.screen = SCREEN_PAUSED;
    game.screen = SCREEN_PAUSED;
    announce('Paused.');
  } else if (id === 'resume' && run) {
    run.screen = SCREEN_PLAY;
    game.screen = SCREEN_PLAY;
    announce('Playing.');
  } else if (id === 'next' && run) {
    if (run.sceneIndex + 1 < SCENE_COUNT) startScene(run.sceneIndex + 1);
    else toLevels();
  } else if (id === 'retry' && run) startScene(run.sceneIndex);
  else if (id === 'levels') toLevels();
}

function handleClick(view) {
  if (game.screen === SCREEN_LEVELS) {
    for (const card of levelCards()) {
      if (view.x >= card.x && view.x <= card.x + card.w && view.y >= card.y && view.y <= card.y + card.h) {
        soundClick();
        startScene(card.index);
        return;
      }
    }
    return;
  }
  const run = game.run;
  if (!run) return;
  if (game.screen === SCREEN_PLAY) {
    const btn = hitButton(playButtons(run), view.x, view.y);
    if (btn) {
      pressButton(btn);
      return;
    }
    const p = panelPoint(view);
    if (p) onEvents(clickAt(run, p.x, p.y, p.side, game.now));
    return;
  }
  const btn = hitButton(overlayButtons(game.screen), view.x, view.y);
  if (btn) pressButton(btn);
}

function handleAction(action, data) {
  if (action === ACT_CLICK) {
    handleClick(data);
    return;
  }
  if (action === ACT_MUTE) {
    setMuted(!isMuted());
    announce(isMuted() ? 'Sound off.' : 'Sound on.');
    return;
  }
  if (game.screen === SCREEN_LEVELS) {
    if (action === ACT_MOVE) {
      const col = game.levelCursor % 5;
      const row = Math.floor(game.levelCursor / 5);
      const dc = data.dx > 0 ? 1 : data.dx < 0 ? -1 : 0;
      const dr = data.dy > 0 ? 1 : data.dy < 0 ? -1 : 0;
      const nc = Math.min(4, Math.max(0, col + dc));
      const nr = Math.min(1, Math.max(0, row + dr));
      game.levelCursor = nr * 5 + nc;
      soundClick();
    } else if (action === ACT_CONFIRM) {
      soundClick();
      startScene(game.levelCursor);
    } else if (action === ACT_PICK) {
      const index = data.digit === 0 ? 9 : data.digit - 1;
      if (index < SCENE_COUNT) {
        soundClick();
        startScene(index);
      }
    }
    return;
  }
  const run = game.run;
  if (!run) return;
  if (action === ACT_MOVE && game.screen === SCREEN_PLAY) moveFocus(run, data.dx, data.dy);
  else if (action === ACT_CONFIRM) {
    if (game.screen === SCREEN_PLAY) onEvents(clickAt(run, run.focus.x, run.focus.y, 0, game.now));
    else if (game.screen === SCREEN_PAUSED) pressButton('resume');
    else if (game.screen === SCREEN_WIN) pressButton('next');
    else if (game.screen === SCREEN_TIMEUP) pressButton('retry');
  } else if (action === ACT_HINT && game.screen === SCREEN_PLAY) onEvents(useHint(run, game.now));
  else if (action === ACT_PAUSE) {
    if (game.screen === SCREEN_PLAY) pressButton('pause');
    else if (game.screen === SCREEN_PAUSED) pressButton('resume');
  } else if (action === ACT_ZOOM && game.screen === SCREEN_PLAY) run.zoom = !run.zoom;
  else if (action === ACT_NEXT && game.screen === SCREEN_WIN) pressButton('next');
  else if (action === ACT_RETRY && (game.screen === SCREEN_WIN || game.screen === SCREEN_TIMEUP)) pressButton('retry');
  else if (action === ACT_BACK && game.screen !== SCREEN_PLAY) pressButton('levels');
}

function viewState(pointer) {
  return {
    screen: game.screen,
    run: game.run,
    progress: game.progress,
    levelCursor: game.levelCursor,
    now: game.now,
    pointer,
    muted: isMuted(),
    hotButton: game.hotButton,
  };
}

function runShot(name) {
  const staged = stageShot(name);
  game.screen = staged.screen;
  game.run = staged.run;
  game.progress = staged.progress;
  game.levelCursor = staged.levelCursor;
  game.now = 3.4;
  let painted = 0;
  function paint() {
    renderer.draw(viewState({ x: -1, y: -1, inside: false }));
    painted += 1;
    if (painted < 2) requestAnimationFrame(paint);
    else window.__shotReady = true;
  }
  requestAnimationFrame(paint);
}

function runGame() {
  const input = createInput(canvas, handleAction);
  let last = performance.now();
  function frame(nowMs) {
    requestAnimationFrame(frame);
    const dt = Math.min((nowMs - last) / 1000, MAX_FRAME);
    last = nowMs;
    game.now += dt;
    if (game.run && game.screen === SCREEN_PLAY) {
      const events = tick(game.run, dt, game.now);
      if (events) onEvents(events);
    }
    // Track the hovered button for its highlight.
    game.hotButton = null;
    if (input.pointer.inside) {
      if (game.screen === SCREEN_PLAY && game.run) {
        game.hotButton = hitButton(playButtons(game.run), input.pointer.x, input.pointer.y);
      } else if (game.screen !== SCREEN_LEVELS) {
        game.hotButton = hitButton(overlayButtons(game.screen), input.pointer.x, input.pointer.y);
      }
    }
    renderer.draw(viewState(input.pointer));
  }
  requestAnimationFrame(frame);
  announce('Twin Panels. Pick a scene.');
}

// Test hooks: the browser play-test drives the real rules and painters.
window.__twinPanels = {
  SCENES, paintPicture, createRun, clickAt, useHint, tick,
  game, startScene, stageShot,
};

if (shot) runShot(shot);
else runGame();
