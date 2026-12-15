// Twin Panels: everything the player sees. The two pictures are painted once
// per scene into offscreen canvases (scenes.js), then each frame blits them,
// draws the found rings, hint pulse, focus ring and magnifier over the top,
// and paints the header, footer and any overlay screen. Buttons and level
// cards are laid out here and exported so the shell can hit-test clicks
// against exactly what was drawn.
import {
  FOOTER_Y, HEADER_H, PANEL_H, PANEL_LEFT_X, PANEL_RIGHT_X, PANEL_W, PANEL_Y,
  SCENE_COUNT, TOTAL_DIFFS, VIEW_H, VIEW_W, formatClock,
} from './config.js';
import { SCENES, paintPicture } from './scenes.js';
import {
  SCREEN_LEVELS, SCREEN_PAUSED, SCREEN_TIMEUP, SCREEN_WIN, remaining, scoreBreakdown, totalStars,
} from './state.js';

const INK = '#f4f7fb';
const DIM = '#a9b8cc';
const PANEL_BG = '#16233a';
const CARD_BG = '#1d2f4d';
const ACCENT = '#ffc94d';
const GOOD = '#2ecc71';
const BAD = '#ff5a5a';

function font(size, weight = 700) {
  return `${weight} ${size}px system-ui, "Segoe UI", sans-serif`;
}

function text(ctx, str, x, y, size, color = INK, align = 'left', weight = 700) {
  ctx.fillStyle = color;
  ctx.font = font(size, weight);
  ctx.textAlign = align;
  ctx.textBaseline = 'middle';
  ctx.fillText(str, x, y);
}

function roundRectPath(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, r);
}

function button(ctx, b, hot) {
  roundRectPath(ctx, b.x, b.y, b.w, b.h, 10);
  ctx.fillStyle = hot ? '#2c4a78' : CARD_BG;
  ctx.fill();
  ctx.strokeStyle = b.disabled ? '#3a4a66' : ACCENT;
  ctx.lineWidth = 2;
  ctx.stroke();
  text(ctx, b.label, b.x + b.w / 2, b.y + b.h / 2 + 1, 19, b.disabled ? DIM : INK, 'center');
}

// ---- layout: the same rects the shell hit-tests -----------------------------

export function playButtons(run) {
  const hintLabel = run.hintCooldown > 0 ? `Hint (${Math.ceil(run.hintCooldown)}s)` : 'Hint [H]';
  return [
    { id: 'hint', x: 872, y: 18, w: 120, h: 48, label: hintLabel, disabled: run.hintCooldown > 0 },
    { id: 'zoom', x: 1002, y: 18, w: 120, h: 48, label: run.zoom ? 'Zoom: ON' : 'Zoom [Z]' },
    { id: 'pause', x: 1132, y: 18, w: 124, h: 48, label: 'Pause [P]' },
  ];
}

export function overlayButtons(screen) {
  if (screen === SCREEN_WIN) {
    return [
      { id: 'next', x: 430, y: 560, w: 130, h: 50, label: 'Next [N]' },
      { id: 'retry', x: 575, y: 560, w: 130, h: 50, label: 'Replay [R]' },
      { id: 'levels', x: 720, y: 560, w: 130, h: 50, label: 'Levels [B]' },
    ];
  }
  if (screen === SCREEN_TIMEUP) {
    return [
      { id: 'retry', x: 500, y: 520, w: 130, h: 50, label: 'Retry [R]' },
      { id: 'levels', x: 650, y: 520, w: 130, h: 50, label: 'Levels [B]' },
    ];
  }
  if (screen === SCREEN_PAUSED) {
    return [
      { id: 'resume', x: 500, y: 420, w: 130, h: 50, label: 'Resume' },
      { id: 'levels', x: 650, y: 420, w: 130, h: 50, label: 'Levels [B]' },
    ];
  }
  return [];
}

export function levelCards() {
  const cards = [];
  for (let i = 0; i < SCENE_COUNT; i++) {
    const col = i % 5;
    const row = Math.floor(i / 5);
    cards.push({ index: i, x: 24 + col * 244, y: 176 + row * 232, w: 232, h: 220 });
  }
  return cards;
}

export function hitButton(buttons, x, y) {
  for (const b of buttons) {
    if (!b.disabled && x >= b.x && x <= b.x + b.w && y >= b.y && y <= b.y + b.h) return b.id;
  }
  return null;
}

// ---- the renderer ------------------------------------------------------------

export function createRenderer(canvas) {
  const ctx = canvas.getContext('2d');
  const leftPic = document.createElement('canvas');
  const rightPic = document.createElement('canvas');
  leftPic.width = rightPic.width = PANEL_W;
  leftPic.height = rightPic.height = PANEL_H;
  let paintedScene = -1;
  const previews = SCENES.map(() => null);

  function paintPanels(sceneIndex) {
    if (paintedScene === sceneIndex) return;
    paintedScene = sceneIndex;
    paintPicture(leftPic.getContext('2d'), SCENES[sceneIndex], 0);
    paintPicture(rightPic.getContext('2d'), SCENES[sceneIndex], 1);
  }

  function preview(sceneIndex) {
    if (!previews[sceneIndex]) {
      const c = document.createElement('canvas');
      c.width = PANEL_W;
      c.height = PANEL_H;
      paintPicture(c.getContext('2d'), SCENES[sceneIndex], 0);
      previews[sceneIndex] = c;
    }
    return previews[sceneIndex];
  }

  function diffCenters(d) {
    return d.centers ?? [{ x: d.x, y: d.y }];
  }

  function drawRing(x, y, r, color, width) {
    ctx.strokeStyle = 'rgba(10,16,28,0.55)';
    ctx.lineWidth = width + 3;
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.stroke();
    ctx.strokeStyle = color;
    ctx.lineWidth = width;
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.stroke();
  }

  function drawPanels(view) {
    const { run, now, pointer } = view;
    paintPanels(run.sceneIndex);
    const origins = [PANEL_LEFT_X, PANEL_RIGHT_X];
    const pics = [leftPic, rightPic];
    const labels = ['ORIGINAL', 'CHANGED'];
    for (let side = 0; side < 2; side++) {
      const ox = origins[side];
      roundRectPath(ctx, ox - 3, PANEL_Y - 3, PANEL_W + 6, PANEL_H + 6, 12);
      ctx.fillStyle = '#0b1526';
      ctx.fill();
      ctx.save();
      roundRectPath(ctx, ox, PANEL_Y, PANEL_W, PANEL_H, 9);
      ctx.clip();
      ctx.drawImage(pics[side], ox, PANEL_Y);
      // Found rings on both pictures.
      for (const d of run.scene.diffs) {
        if (!run.found.has(d.id)) continue;
        for (const c of diffCenters(d)) {
          drawRing(ox + c.x, PANEL_Y + c.y, Math.max(17, d.r * 0.74), GOOD, 5);
        }
      }
      // Hint pulse: expanding amber rings on the hinted difference.
      if (run.hint) {
        const d = run.scene.diffs.find((x) => x.id === run.hint.id);
        if (d) {
          for (const c of diffCenters(d)) {
            const phase = (now * 1.6) % 1;
            drawRing(ox + c.x, PANEL_Y + c.y, 14 + phase * 30, ACCENT, 4);
            drawRing(ox + c.x, PANEL_Y + c.y, 14 + ((phase + 0.5) % 1) * 30, ACCENT, 3);
          }
        }
      }
      // Mistake flash: a red X where the wrong click landed.
      if (run.lastMistake && now < run.lastMistake.until && run.lastMistake.side === side) {
        const mx = ox + run.lastMistake.x;
        const my = PANEL_Y + run.lastMistake.y;
        ctx.strokeStyle = BAD;
        ctx.lineWidth = 6;
        ctx.beginPath();
        ctx.moveTo(mx - 14, my - 14);
        ctx.lineTo(mx + 14, my + 14);
        ctx.moveTo(mx + 14, my - 14);
        ctx.lineTo(mx - 14, my + 14);
        ctx.stroke();
      }
      // Keyboard focus ring (solid on the left, faint mirror on the right).
      if (run.focus.active && run.screen !== SCREEN_WIN) {
        ctx.save();
        ctx.globalAlpha = side === 0 ? 1 : 0.45;
        ctx.strokeStyle = '#7ee8fa';
        ctx.lineWidth = 3;
        ctx.setLineDash([7, 5]);
        ctx.beginPath();
        ctx.arc(ox + run.focus.x, PANEL_Y + run.focus.y, 21, 0, Math.PI * 2);
        ctx.stroke();
        ctx.restore();
      }
      ctx.restore();
      // Panel label chip.
      roundRectPath(ctx, ox + 10, PANEL_Y + 10, 118, 30, 8);
      ctx.fillStyle = 'rgba(11,21,38,0.78)';
      ctx.fill();
      text(ctx, labels[side], ox + 69, PANEL_Y + 26, 16, side === 0 ? '#7ee8fa' : ACCENT, 'center');
    }
    // "+100" pop at the newest find.
    if (run.lastFind && now < run.lastFind.until) {
      const d = run.scene.diffs.find((x) => x.id === run.lastFind.id);
      if (d) {
        const rise = (1.1 - (run.lastFind.until - now)) * 26;
        text(ctx, `+${run.lastFind.points}`, PANEL_LEFT_X + d.x, PANEL_Y + d.y - 26 - rise, 26, GOOD, 'center');
      }
    }
    // Magnifier lens: 2x zoom of the picture under the pointer.
    if (run.zoom && pointer && pointer.inside) {
      const side = pointer.x >= PANEL_RIGHT_X ? 1 : 0;
      const ox = origins[side];
      const sx = pointer.x - ox;
      const sy = pointer.y - PANEL_Y;
      if (sx >= 0 && sx <= PANEL_W && sy >= 0 && sy <= PANEL_H) {
        const R = 96;
        ctx.save();
        ctx.beginPath();
        ctx.arc(pointer.x, pointer.y, R, 0, Math.PI * 2);
        ctx.clip();
        ctx.drawImage(pics[side], sx - R / 2, sy - R / 2, R, R, pointer.x - R, pointer.y - R, R * 2, R * 2);
        for (const d of run.scene.diffs) {
          if (!run.found.has(d.id)) continue;
          for (const c of diffCenters(d)) {
            const lx = pointer.x + (c.x - sx) * 2;
            const ly = pointer.y + (c.y - sy) * 2;
            if (Math.hypot(lx - pointer.x, ly - pointer.y) < R) {
              ctx.strokeStyle = GOOD;
              ctx.lineWidth = 5;
              ctx.beginPath();
              ctx.arc(lx, ly, Math.max(17, d.r * 0.74) * 2, 0, Math.PI * 2);
              ctx.stroke();
            }
          }
        }
        ctx.restore();
        drawRing(pointer.x, pointer.y, R, ACCENT, 4);
        text(ctx, '2x', pointer.x, pointer.y - R - 14, 18, ACCENT, 'center');
      }
    }
  }

  function drawHeader(view) {
    const { run } = view;
    ctx.fillStyle = PANEL_BG;
    ctx.fillRect(0, 0, VIEW_W, HEADER_H);
    ctx.fillStyle = ACCENT;
    ctx.fillRect(0, HEADER_H - 3, VIEW_W, 3);
    text(ctx, `Scene ${run.sceneIndex + 1}: ${run.scene.name}`, 24, 26, 25, INK);
    text(ctx, `${run.tier.label} • ${run.scene.diffs.length} differences`, 24, 58, 17, DIM, 'left', 600);
    // The counter the brief asks for, big enough to read at thumbnail size.
    const left = remaining(run);
    text(ctx, `FOUND ${run.found.size}/${run.scene.diffs.length}  •  ${left} LEFT`, 505, 30, 28, left === 0 ? GOOD : INK, 'center');
    // Timer bar.
    const frac = Math.max(0, run.timeLeft / run.tier.timeLimit);
    roundRectPath(ctx, 320, 52, 300, 14, 7);
    ctx.fillStyle = '#0b1526';
    ctx.fill();
    roundRectPath(ctx, 320, 52, Math.max(14, 300 * frac), 14, 7);
    ctx.fillStyle = run.timeLeft <= 15 ? BAD : GOOD;
    ctx.fill();
    text(ctx, formatClock(run.timeLeft), 640, 59, 20, run.timeLeft <= 15 ? BAD : INK, 'left');
    text(ctx, `Score ${run.score}`, 700, 30, 24, ACCENT, 'left');
    if (run.streak >= 2) text(ctx, `Streak x${run.streak}`, 700, 58, 17, '#ff9f43', 'left', 700);
    else text(ctx, `Mistakes ${run.mistakes}`, 700, 58, 17, DIM, 'left', 600);
    for (const b of playButtons(run)) button(ctx, b, view.hotButton === b.id);
  }

  function drawFooter(view) {
    ctx.fillStyle = PANEL_BG;
    ctx.fillRect(0, FOOTER_Y, VIEW_W, VIEW_H - FOOTER_Y);
    const mute = view.muted ? 'M unmute' : 'M mute';
    text(ctx, `Click a difference on either picture • Wrong click: -50 pts, -5s • H hint • Z zoom • Arrows + Enter play too • P pause • ${mute}`, VIEW_W / 2, FOOTER_Y + 22, 17, DIM, 'center', 600);
  }

  function drawLevels(view) {
    const { progress, levelCursor } = view;
    ctx.fillStyle = '#101c31';
    ctx.fillRect(0, 0, VIEW_W, VIEW_H);
    text(ctx, 'TWIN PANELS', VIEW_W / 2, 52, 52, INK, 'center');
    text(ctx, `Spot the difference • ${SCENE_COUNT} scenes • ${TOTAL_DIFFS} differences to find`, VIEW_W / 2, 96, 22, ACCENT, 'center');
    text(ctx, `Stars ${totalStars(progress)}/${SCENE_COUNT * 3}   •   Total score ${progress.totalScore}`, VIEW_W / 2, 130, 20, DIM, 'center', 600);
    for (const card of levelCards()) {
      const scene = SCENES[card.index];
      const selected = card.index === levelCursor;
      roundRectPath(ctx, card.x, card.y, card.w, card.h, 12);
      ctx.fillStyle = CARD_BG;
      ctx.fill();
      ctx.strokeStyle = selected ? ACCENT : '#33486e';
      ctx.lineWidth = selected ? 4 : 2;
      ctx.stroke();
      ctx.save();
      roundRectPath(ctx, card.x + 10, card.y + 10, card.w - 20, 118, 8);
      ctx.clip();
      ctx.drawImage(preview(card.index), 0, 60, PANEL_W, 330, card.x + 10, card.y + 10, card.w - 20, 118);
      ctx.restore();
      text(ctx, `${card.index + 1}. ${scene.name}`, card.x + card.w / 2, card.y + 148, 19, INK, 'center');
      const tierName = scene.tier[0].toUpperCase() + scene.tier.slice(1);
      text(ctx, `${tierName} • 7 differences`, card.x + card.w / 2, card.y + 172, 15, DIM, 'center', 600);
      const stars = progress.stars[card.index];
      text(ctx, '★'.repeat(stars) + '☆'.repeat(3 - stars), card.x + card.w / 2, card.y + 196, 20, ACCENT, 'center');
      if (progress.best[card.index] > 0) {
        text(ctx, `Best ${progress.best[card.index]}`, card.x + card.w - 12, card.y + 196, 14, GOOD, 'right', 600);
      }
    }
    text(ctx, 'Click a scene, or use arrow keys + Enter • Click a difference on either picture • Wrong clicks cost 5 seconds', VIEW_W / 2, 686, 18, DIM, 'center', 600);
  }

  function dim() {
    ctx.fillStyle = 'rgba(6,10,20,0.72)';
    ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  }

  function drawWin(view) {
    const { run } = view;
    dim();
    roundRectPath(ctx, 320, 120, 640, 500, 16);
    ctx.fillStyle = CARD_BG;
    ctx.fill();
    ctx.strokeStyle = GOOD;
    ctx.lineWidth = 3;
    ctx.stroke();
    text(ctx, 'SCENE COMPLETE!', VIEW_W / 2, 168, 38, GOOD, 'center');
    text(ctx, `${run.scene.name} — all ${run.scene.diffs.length} differences found`, VIEW_W / 2, 204, 20, INK, 'center', 600);
    text(ctx, '★'.repeat(run.stars) + '☆'.repeat(3 - run.stars), VIEW_W / 2, 244, 44, ACCENT, 'center');
    const rows = scoreBreakdown(run);
    rows.forEach(([label, value], i) => {
      const y = 292 + i * 34;
      const last = i === rows.length - 1;
      text(ctx, label, 380, y, last ? 22 : 19, last ? ACCENT : DIM, 'left', last ? 800 : 600);
      text(ctx, value > 0 && !last ? `+${value}` : `${value}`, 900, y, last ? 24 : 19, last ? ACCENT : INK, 'right');
    });
    text(ctx, `Best streak x${run.bestStreak} • Finished with ${formatClock(run.timeLeft)} to spare`, VIEW_W / 2, 514, 17, DIM, 'center', 600);
    for (const b of overlayButtons(SCREEN_WIN)) button(ctx, b, view.hotButton === b.id);
  }

  function drawTimeup(view) {
    const { run } = view;
    dim();
    roundRectPath(ctx, 340, 200, 600, 380, 16);
    ctx.fillStyle = CARD_BG;
    ctx.fill();
    ctx.strokeStyle = BAD;
    ctx.lineWidth = 3;
    ctx.stroke();
    text(ctx, 'TIME UP', VIEW_W / 2, 268, 42, BAD, 'center');
    text(ctx, `You found ${run.found.size} of ${run.scene.diffs.length} differences in ${run.scene.name}`, VIEW_W / 2, 320, 21, INK, 'center', 600);
    text(ctx, `${remaining(run)} still hiding • Score ${run.score} • Mistakes ${run.mistakes}`, VIEW_W / 2, 356, 19, DIM, 'center', 600);
    text(ctx, 'Tip: press Z for the 2x magnifier, H for a hint pulse', VIEW_W / 2, 404, 18, ACCENT, 'center', 600);
    for (const b of overlayButtons(SCREEN_TIMEUP)) button(ctx, b, view.hotButton === b.id);
  }

  function drawPaused(view) {
    dim();
    roundRectPath(ctx, 400, 240, 480, 250, 16);
    ctx.fillStyle = CARD_BG;
    ctx.fill();
    ctx.strokeStyle = ACCENT;
    ctx.lineWidth = 3;
    ctx.stroke();
    text(ctx, 'PAUSED', VIEW_W / 2, 310, 40, INK, 'center');
    text(ctx, `${view.run.scene.name} • ${remaining(view.run)} differences left • ${formatClock(view.run.timeLeft)} on the clock`, VIEW_W / 2, 356, 18, DIM, 'center', 600);
    for (const b of overlayButtons(SCREEN_PAUSED)) button(ctx, b, view.hotButton === b.id);
  }

  function draw(view) {
    ctx.fillStyle = '#101c31';
    ctx.fillRect(0, 0, VIEW_W, VIEW_H);
    if (view.screen === SCREEN_LEVELS) {
      drawLevels(view);
      return;
    }
    drawPanels(view);
    drawHeader(view);
    drawFooter(view);
    if (view.screen === SCREEN_WIN) drawWin(view);
    else if (view.screen === SCREEN_TIMEUP) drawTimeup(view);
    else if (view.screen === SCREEN_PAUSED) drawPaused(view);
  }

  return { draw };
}
