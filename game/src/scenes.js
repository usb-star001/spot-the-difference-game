// Twin Panels: the ten illustrated scenes. Each scene paints itself in a
// 604x568 space from plain canvas shapes (no image files, no network). The
// left picture paints with no differences applied; the right picture paints
// the same scene with its difference list applied, so the two pictures differ
// only where a difference says they do. Every difference declares the centre
// and radius a click must land in, the kind of change it is, and a label the
// win screen can name.
//
// Difference kinds used across the ten scenes: colour change, missing object,
// added object, moved object, size change, pattern change, count change.

const W = 604;
const H = 568;

// ---- small painting helpers -------------------------------------------------

function rr(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, r);
  ctx.fill();
}

function circ(ctx, x, y, r, color) {
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI * 2);
  ctx.fill();
}

function tri(ctx, x1, y1, x2, y2, x3, y3, color) {
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.moveTo(x1, y1);
  ctx.lineTo(x2, y2);
  ctx.lineTo(x3, y3);
  ctx.closePath();
  ctx.fill();
}

function rect(ctx, x, y, w, h, color) {
  ctx.fillStyle = color;
  ctx.fillRect(x, y, w, h);
}

function line(ctx, x1, y1, x2, y2, color, width) {
  ctx.strokeStyle = color;
  ctx.lineWidth = width;
  ctx.beginPath();
  ctx.moveTo(x1, y1);
  ctx.lineTo(x2, y2);
  ctx.stroke();
}

function sky(ctx, top, bottom, horizon) {
  const g = ctx.createLinearGradient(0, 0, 0, horizon);
  g.addColorStop(0, top);
  g.addColorStop(1, bottom);
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, W, horizon);
}

function cloud(ctx, x, y, s, color) {
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.ellipse(x, y, 34 * s, 15 * s, 0, 0, Math.PI * 2);
  ctx.ellipse(x - 22 * s, y + 4 * s, 22 * s, 11 * s, 0, 0, Math.PI * 2);
  ctx.ellipse(x + 24 * s, y + 4 * s, 24 * s, 12 * s, 0, 0, Math.PI * 2);
  ctx.fill();
}

function gull(ctx, x, y, s, color) {
  ctx.strokeStyle = color;
  ctx.lineWidth = 2.4 * s;
  ctx.beginPath();
  ctx.arc(x - 8 * s, y, 8 * s, Math.PI * 1.15, Math.PI * 1.85);
  ctx.arc(x + 8 * s, y, 8 * s, Math.PI * 1.15, Math.PI * 1.85);
  ctx.stroke();
}

function tree(ctx, x, y, s, leaf, trunk) {
  rect(ctx, x - 5 * s, y - 46 * s, 10 * s, 46 * s, trunk);
  circ(ctx, x, y - 78 * s, 34 * s, leaf);
  circ(ctx, x - 26 * s, y - 58 * s, 24 * s, leaf);
  circ(ctx, x + 26 * s, y - 58 * s, 24 * s, leaf);
}

function flower(ctx, x, y, petal, centre) {
  for (let i = 0; i < 5; i++) {
    const a = (i / 5) * Math.PI * 2;
    circ(ctx, x + Math.cos(a) * 6, y + Math.sin(a) * 6, 5, petal);
  }
  circ(ctx, x, y, 4, centre);
}

function star(ctx, x, y, r, color) {
  ctx.fillStyle = color;
  ctx.beginPath();
  for (let i = 0; i < 10; i++) {
    const a = -Math.PI / 2 + (i * Math.PI) / 5;
    const rad = i % 2 === 0 ? r : r * 0.45;
    const px = x + Math.cos(a) * rad;
    const py = y + Math.sin(a) * rad;
    if (i === 0) ctx.moveTo(px, py);
    else ctx.lineTo(px, py);
  }
  ctx.closePath();
  ctx.fill();
}

// ---- scene 1: Harbor Dawn (easy) -------------------------------------------

function paintHarbor(ctx, on) {
  sky(ctx, '#7ec8e3', '#fde9c8', 360);
  // Sun: shrinks on the right picture (size change).
  circ(ctx, 486, 88, on('sun') ? 26 : 38, '#ffd94d');
  circ(ctx, 486, 88, on('sun') ? 34 : 48, 'rgba(255,217,77,0.25)');
  cloud(ctx, 140, 70, 1, '#ffffff');
  cloud(ctx, 330, 52, 0.8, '#ffffff');
  gull(ctx, 250, 110, 1, '#3a5a6b');
  gull(ctx, 300, 132, 0.8, '#3a5a6b');
  // Third gull: present only on the left (missing object).
  if (!on('gull')) gull(ctx, 205, 140, 0.9, '#3a5a6b');
  // Sea and shore.
  rect(ctx, 0, 360, W, 130, '#3d8fa8');
  rect(ctx, 0, 490, W, 78, '#e8d5a8');
  ctx.strokeStyle = 'rgba(255,255,255,0.5)';
  ctx.lineWidth = 2;
  for (let i = 0; i < 5; i++) {
    ctx.beginPath();
    ctx.moveTo(30 + i * 120, 392 + (i % 2) * 26);
    ctx.lineTo(90 + i * 120, 392 + (i % 2) * 26);
    ctx.stroke();
  }
  // Lighthouse on the left.
  rect(ctx, 66, 250, 46, 140, '#f4f1e8');
  rect(ctx, 66, 282, 46, 20, '#d9534f');
  rect(ctx, 66, 326, 46, 20, '#d9534f');
  rect(ctx, 60, 236, 58, 16, '#3a5a6b');
  // Lamp window: lit amber on the left, dark on the right (colour change).
  rect(ctx, 80, 258, 18, 16, on('lamp') ? '#33414d' : '#ffc94d');
  // Flag on top: red on the left, teal on the right (colour change).
  line(ctx, 89, 236, 89, 206, '#3a5a6b', 3);
  tri(ctx, 89, 206, 89, 222, 116, 214, on('flag') ? '#1fa8a0' : '#d9534f');
  // Big boat with a sail.
  ctx.fillStyle = '#8a5a33';
  ctx.beginPath();
  ctx.moveTo(300, 430);
  ctx.lineTo(440, 430);
  ctx.lineTo(416, 462);
  ctx.lineTo(324, 462);
  ctx.closePath();
  ctx.fill();
  line(ctx, 370, 430, 370, 330, '#6b4423', 4);
  // Sail: striped on the left, plain on the right (pattern change).
  tri(ctx, 374, 334, 374, 424, 424, 424, '#ffffff');
  if (!on('sail')) {
    ctx.save();
    ctx.beginPath();
    ctx.moveTo(374, 334);
    ctx.lineTo(374, 424);
    ctx.lineTo(424, 424);
    ctx.closePath();
    ctx.clip();
    rect(ctx, 374, 356, 50, 10, '#d9534f');
    rect(ctx, 374, 382, 50, 10, '#d9534f');
    ctx.restore();
  }
  tri(ctx, 366, 340, 366, 424, 326, 424, '#fde9c8');
  // Small boat.
  ctx.fillStyle = '#3d7ea6';
  ctx.beginPath();
  ctx.moveTo(140, 452);
  ctx.lineTo(230, 452);
  ctx.lineTo(214, 474);
  ctx.lineTo(156, 474);
  ctx.closePath();
  ctx.fill();
  line(ctx, 185, 452, 185, 396, '#6b4423', 3);
  tri(ctx, 189, 400, 189, 446, 220, 446, '#ffffff');
  // Buoy: only on the right picture (added object).
  if (on('buoy')) {
    circ(ctx, 528, 428, 13, '#d9534f');
    rect(ctx, 520, 410, 16, 8, '#ffffff');
  }
  // Crates on the shore: three on the left, two on the right (count change).
  rect(ctx, 300, 512, 38, 30, '#b07a45');
  rect(ctx, 342, 512, 38, 30, '#9a6838');
  if (!on('crate')) rect(ctx, 321, 484, 38, 30, '#c08a52');
  line(ctx, 300, 527, 338, 527, '#7c5527', 2);
  line(ctx, 342, 527, 380, 527, '#7c5527', 2);
  circ(ctx, 480, 526, 15, '#d9534f');
  circ(ctx, 516, 534, 11, '#1fa8a0');
}

// ---- scene 2: Market Morning (easy) ----------------------------------------

function paintMarket(ctx, on) {
  sky(ctx, '#a8dcf0', '#fff3d6', 300);
  circ(ctx, 70, 64, 30, '#ffd94d');
  cloud(ctx, 420, 60, 1, '#ffffff');
  rect(ctx, 0, 430, W, 138, '#d9c49a');
  rect(ctx, 0, 430, W, 10, '#c2ab7e');
  // Buildings behind.
  rect(ctx, 20, 170, 120, 260, '#f2d5a7');
  rect(ctx, 470, 150, 114, 280, '#eec9b8');
  rect(ctx, 46, 200, 26, 34, '#7ec8e3');
  rect(ctx, 84, 200, 26, 34, '#7ec8e3');
  rect(ctx, 500, 184, 26, 34, '#7ec8e3');
  rect(ctx, 538, 184, 26, 34, '#7ec8e3');
  // Bunting across the top: one flag missing on the right (missing object).
  line(ctx, 10, 96, 594, 120, '#8a6a45', 2);
  const flagCols = ['#d9534f', '#f0a13c', '#1fa8a0', '#5b8dd9', '#d9534f', '#f0a13c', '#1fa8a0'];
  for (let i = 0; i < 7; i++) {
    if (on('bunting') && i === 3) continue;
    const fx = 60 + i * 76;
    const fy = 100 + i * 3;
    tri(ctx, fx, fy, fx + 34, fy + 2, fx + 17, fy + 30, flagCols[i]);
  }
  // Left stall.
  rect(ctx, 60, 330, 180, 110, '#a06a3c');
  rect(ctx, 52, 300, 196, 34, '#ffffff');
  // Awning stripes: red on the left, purple on the right (colour change).
  ctx.fillStyle = on('awning') ? '#7d5ba6' : '#d9534f';
  for (let i = 0; i < 4; i++) ctx.fillRect(52 + i * 49, 300, 24, 34);
  // Fruit piles.
  circ(ctx, 100, 368, 13, '#d9534f');
  circ(ctx, 124, 368, 13, '#d9534f');
  circ(ctx, 112, 352, 13, '#e0655f');
  // Middle pile: oranges on the left, green apples on the right (colour change).
  circ(ctx, 168, 368, 13, on('fruit') ? '#7ac74f' : '#f0a13c');
  circ(ctx, 192, 368, 13, on('fruit') ? '#7ac74f' : '#f0a13c');
  circ(ctx, 180, 352, 13, on('fruit') ? '#93d96b' : '#ffb84d');
  circ(ctx, 222, 368, 12, '#7d5ba6');
  circ(ctx, 222, 352, 11, '#9370b8');
  // Right stall.
  rect(ctx, 360, 330, 180, 110, '#a06a3c');
  rect(ctx, 352, 300, 196, 34, '#1fa8a0');
  rect(ctx, 352, 300, 196, 10, '#17857f');
  circ(ctx, 400, 366, 14, '#f0a13c');
  circ(ctx, 428, 366, 14, '#f0a13c');
  circ(ctx, 414, 350, 13, '#ffb84d');
  circ(ctx, 470, 366, 13, '#d9534f');
  circ(ctx, 494, 366, 13, '#d9534f');
  // Pumpkin: only on the right picture (added object).
  if (on('pumpkin')) {
    circ(ctx, 512, 404, 17, '#e07b2a');
    rect(ctx, 509, 384, 6, 8, '#4a7c3a');
  }
  // Sign between the stalls: wording changes (pattern change).
  rect(ctx, 258, 262, 88, 40, '#fff8e6');
  rect(ctx, 258, 262, 88, 40, 'rgba(0,0,0,0)');
  ctx.strokeStyle = '#8a6a45';
  ctx.lineWidth = 3;
  ctx.strokeRect(258, 262, 88, 40);
  ctx.fillStyle = '#8a4b2a';
  ctx.font = 'bold 19px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText(on('sign') ? 'SWEET' : 'FRESH', 302, 289);
  line(ctx, 302, 302, 302, 340, '#8a6a45', 4);
  // Barrel: shifts right on the right picture (moved object).
  const bx = on('barrel') ? 150 : 110;
  ctx.fillStyle = '#9a6838';
  ctx.beginPath();
  ctx.ellipse(bx, 488, 24, 30, 0, 0, Math.PI * 2);
  ctx.fill();
  line(ctx, bx - 24, 474, bx + 24, 474, '#6b4423', 3);
  line(ctx, bx - 24, 502, bx + 24, 502, '#6b4423', 3);
  // Lantern by the right stall: amber on the left, blue on the right.
  line(ctx, 566, 250, 566, 282, '#5a4632', 3);
  circ(ctx, 566, 296, 14, on('lantern') ? '#5b8dd9' : '#ffc94d');
  circ(ctx, 566, 296, 20, on('lantern') ? 'rgba(91,141,217,0.25)' : 'rgba(255,201,77,0.25)');
}

// ---- scene 3: Garden Party (easy) ------------------------------------------

function paintGarden(ctx, on) {
  sky(ctx, '#8fd3f4', '#eafbe7', 330);
  circ(ctx, 540, 70, 32, '#ffd94d');
  cloud(ctx, 150, 66, 1, '#ffffff');
  rect(ctx, 0, 330, W, 238, '#7ac74f');
  rect(ctx, 0, 330, W, 14, '#93d96b');
  // Fence along the back: one picket shorter on the right (pattern change).
  ctx.fillStyle = '#e8dcc3';
  for (let i = 0; i < 12; i++) {
    const hgt = on('fence') && i === 8 ? 30 : 52;
    ctx.fillRect(14 + i * 49, 322 - hgt, 16, hgt);
  }
  rect(ctx, 0, 306, W, 8, '#d9c9a8');
  // Big tree with apples.
  tree(ctx, 110, 380, 1.5, '#4a9e4f', '#7c5527');
  circ(ctx, 82, 262, 8, '#d9534f');
  circ(ctx, 128, 246, 8, '#d9534f');
  // Third apple grows on the right picture (size change).
  circ(ctx, 104, 292, on('apple') ? 13 : 8, '#d9534f');
  // Kite in the sky: orange on the left, pink on the right (colour change).
  const kite = on('kite') ? '#e56ba0' : '#f0a13c';
  tri(ctx, 420, 90, 448, 122, 420, 154, kite);
  tri(ctx, 420, 90, 392, 122, 420, 154, kite);
  line(ctx, 420, 154, 404, 210, '#5a4632', 2);
  tri(ctx, 404, 210, 396, 224, 412, 224, '#d9534f');
  // Bench with a cushion.
  rect(ctx, 330, 428, 150, 14, '#9a6838');
  rect(ctx, 330, 404, 150, 10, '#9a6838');
  rect(ctx, 342, 442, 12, 30, '#6b4423');
  rect(ctx, 456, 442, 12, 30, '#6b4423');
  // Cushion: teal on the left, yellow on the right (colour change).
  ctx.fillStyle = on('cushion') ? '#ffd94d' : '#1fa8a0';
  rr(ctx, 386, 414, 44, 16, 6);
  // Flower beds: one flower missing on the right (missing object).
  flower(ctx, 60, 500, '#e56ba0', '#ffd94d');
  flower(ctx, 96, 518, '#ffffff', '#f0a13c');
  if (!on('flower')) flower(ctx, 132, 500, '#d9534f', '#ffd94d');
  flower(ctx, 168, 518, '#b48ce0', '#ffffff');
  flower(ctx, 520, 506, '#ffffff', '#f0a13c');
  flower(ctx, 552, 522, '#e56ba0', '#ffd94d');
  // Watering can: moves to the other side of the path (moved object).
  const wx = on('can') ? 262 : 214;
  ctx.fillStyle = '#5b8dd9';
  ctx.beginPath();
  ctx.moveTo(wx, 496);
  ctx.lineTo(wx + 34, 496);
  ctx.lineTo(wx + 28, 524);
  ctx.lineTo(wx + 6, 524);
  ctx.closePath();
  ctx.fill();
  tri(ctx, wx + 34, 500, wx + 52, 488, wx + 34, 512, '#5b8dd9');
  // Butterfly: only on the right picture (added object).
  if (on('butterfly')) {
    circ(ctx, 300, 200, 10, '#b48ce0');
    circ(ctx, 322, 200, 10, '#b48ce0');
    circ(ctx, 311, 214, 7, '#9370b8');
    rect(ctx, 308, 192, 6, 26, '#5a4632');
  }
  // Path.
  ctx.fillStyle = '#e8d5a8';
  ctx.beginPath();
  ctx.moveTo(272, 568);
  ctx.lineTo(332, 568);
  ctx.lineTo(316, 470);
  ctx.lineTo(288, 470);
  ctx.closePath();
  ctx.fill();
}

// ---- scene 4: Workshop (medium) --------------------------------------------

function paintWorkshop(ctx, on) {
  rect(ctx, 0, 0, W, H, '#e9e2d4');
  rect(ctx, 0, 460, W, 108, '#c9b896');
  rect(ctx, 0, 460, W, 8, '#b3a07c');
  // Pegboard with tools.
  rect(ctx, 36, 60, 250, 210, '#d9c9a8');
  ctx.fillStyle = '#b3a07c';
  for (let r = 0; r < 5; r++) for (let c = 0; c < 7; c++) ctx.fillRect(56 + c * 32, 80 + r * 38, 5, 5);
  // Wrench: present only on the left (missing object).
  if (!on('wrench')) {
    ctx.strokeStyle = '#7a8894';
    ctx.lineWidth = 9;
    ctx.beginPath();
    ctx.moveTo(90, 110);
    ctx.lineTo(90, 170);
    ctx.stroke();
    circ(ctx, 90, 102, 11, '#7a8894');
    circ(ctx, 90, 102, 5, '#d9c9a8');
  }
  // Hammer: hangs lower on the right picture (moved object).
  const hy = on('hammer') ? 178 : 150;
  rect(ctx, 140, hy, 10, 62, '#b07a45');
  rect(ctx, 126, hy - 14, 38, 18, '#5a6672');
  // Saw.
  ctx.fillStyle = '#aebac4';
  ctx.beginPath();
  ctx.moveTo(196, 120);
  ctx.lineTo(262, 120);
  ctx.lineTo(262, 138);
  ctx.lineTo(196, 148);
  ctx.closePath();
  ctx.fill();
  rect(ctx, 196, 104, 22, 20, '#8a4b2a');
  // Screwdriver: only on the right picture (added object).
  if (on('driver')) {
    rect(ctx, 238, 196, 8, 34, '#d9534f');
    rect(ctx, 240, 230, 4, 26, '#7a8894');
  }
  // Shelf with jars: middle jar changes colour (colour change).
  rect(ctx, 330, 190, 238, 12, '#9a6838');
  rect(ctx, 344, 146, 30, 44, '#a8dcf0');
  rect(ctx, 388, 146, 30, 44, on('jar') ? '#f0a13c' : '#b48ce0');
  rect(ctx, 432, 146, 30, 44, '#a8dcf0');
  rect(ctx, 476, 146, 30, 44, '#ffd94d');
  rect(ctx, 348, 140, 22, 8, '#5a4632');
  rect(ctx, 392, 140, 22, 8, '#5a4632');
  rect(ctx, 436, 140, 22, 8, '#5a4632');
  rect(ctx, 480, 140, 22, 8, '#5a4632');
  // Blueprint on the wall: circle sketch becomes a square (pattern change).
  rect(ctx, 350, 60, 120, 92, '#3d6ea5');
  ctx.strokeStyle = '#ffffff';
  ctx.lineWidth = 3;
  if (on('blueprint')) ctx.strokeRect(384, 84, 52, 44);
  else {
    ctx.beginPath();
    ctx.arc(410, 106, 24, 0, Math.PI * 2);
    ctx.stroke();
  }
  line(ctx, 362, 136, 458, 136, '#ffffff', 2);
  // Workbench.
  rect(ctx, 60, 360, 484, 20, '#9a6838');
  rect(ctx, 80, 380, 18, 80, '#6b4423');
  rect(ctx, 506, 380, 18, 80, '#6b4423');
  // Gears on the bench: the small gear grows on the right (size change).
  circ(ctx, 150, 336, 24, '#7a8894');
  circ(ctx, 150, 336, 9, '#e9e2d4');
  circ(ctx, 206, 344, on('gear') ? 22 : 14, '#aebac4');
  circ(ctx, 206, 344, 6, '#e9e2d4');
  // Lamp: lit on the left, dark on the right (colour change).
  line(ctx, 470, 360, 470, 292, '#5a6672', 5);
  tri(ctx, 442, 292, 498, 292, 486, 262, '#33414d');
  circ(ctx, 470, 296, 10, on('lamp') ? '#5a6672' : '#ffc94d');
  if (!on('lamp')) circ(ctx, 470, 296, 26, 'rgba(255,201,77,0.22)');
  // Toolbox and stool.
  rect(ctx, 300, 322, 76, 38, '#d9534f');
  rect(ctx, 324, 310, 28, 12, '#a83a37');
  rect(ctx, 110, 452, 70, 12, '#8a5a33');
  rect(ctx, 120, 464, 10, 40, '#6b4423');
  rect(ctx, 160, 464, 10, 40, '#6b4423');
  circ(ctx, 520, 336, 12, '#1fa8a0');
  rect(ctx, 500, 348, 40, 12, '#17857f');
}

// ---- scene 5: Night Street (medium) ----------------------------------------

function paintNight(ctx, on) {
  sky(ctx, '#1d2a4a', '#3a4a73', 430);
  // Stars: one extra star on the right picture (added object).
  const starPts = [[60, 60], [150, 110], [240, 46], [330, 90], [420, 40], [520, 120], [90, 180], [470, 180]];
  for (const [sx, sy] of starPts) star(ctx, sx, sy, 6, '#f7e9a8');
  if (on('star')) star(ctx, 360, 150, 8, '#f7e9a8');
  // Moon: crescent on the left, full on the right (pattern change).
  circ(ctx, 516, 82, 34, '#f7e9a8');
  if (!on('moon')) circ(ctx, 532, 74, 30, '#24365e');
  rect(ctx, 0, 430, W, 138, '#2c3550');
  rect(ctx, 0, 430, W, 8, '#46538a');
  // Buildings with windows: one window goes dark on the right (colour change).
  rect(ctx, 24, 170, 130, 260, '#33406b');
  rect(ctx, 180, 130, 140, 300, '#3d4a7d');
  rect(ctx, 452, 190, 128, 240, '#33406b');
  const win = (x, y, lit) => rect(ctx, x, y, 24, 30, lit ? '#ffc94d' : '#232f52');
  win(44, 200, true);
  win(86, 200, true);
  win(44, 252, true);
  win(86, 252, false);
  win(44, 304, false);
  win(86, 304, true);
  win(204, 164, true);
  win(250, 164, true);
  win(204, 216, !on('window'));
  win(250, 216, true);
  win(204, 268, false);
  win(250, 268, true);
  win(476, 222, true);
  win(518, 222, false);
  win(476, 274, true);
  win(518, 274, true);
  // Door: teal on the left, red on the right (colour change).
  rect(ctx, 232, 368, 36, 62, on('door') ? '#b23a3a' : '#1fa8a0');
  circ(ctx, 260, 400, 3, '#ffd94d');
  // Streetlamp: warm glow on the left, cool on the right (colour change).
  line(ctx, 392, 430, 392, 300, '#141c33', 6);
  circ(ctx, 392, 288, 13, on('lamp') ? '#a8dcf0' : '#ffc94d');
  circ(ctx, 392, 288, 30, on('lamp') ? 'rgba(168,220,240,0.2)' : 'rgba(255,201,77,0.22)');
  // Sign arrow: points right on the left, left on the right (moved object).
  rect(ctx, 100, 356, 64, 26, '#f4f1e8');
  if (on('sign')) tri(ctx, 116, 362, 116, 376, 104, 369, '#33406b');
  else tri(ctx, 148, 362, 148, 376, 160, 369, '#33406b');
  rect(ctx, 122, 366, 22, 6, '#33406b');
  // Cat on the wall: present only on the left (missing object).
  rect(ctx, 452, 404, 128, 26, '#46538a');
  if (!on('cat')) {
    circ(ctx, 512, 388, 14, '#141c33');
    tri(ctx, 500, 380, 504, 364, 512, 378, '#141c33');
    tri(ctx, 514, 378, 522, 364, 524, 380, '#141c33');
    ctx.strokeStyle = '#141c33';
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.moveTo(526, 396);
    ctx.quadraticCurveTo(544, 388, 542, 372);
    ctx.stroke();
  }
  circ(ctx, 90, 478, 10, '#46538a');
  circ(ctx, 540, 500, 12, '#46538a');
}

// ---- scene 6: Farmyard (medium) --------------------------------------------

function paintFarm(ctx, on) {
  sky(ctx, '#8fd3f4', '#fdf3d0', 320);
  circ(ctx, 80, 72, 32, '#ffd94d');
  // Cloud drifts right on the right picture (moved object).
  cloud(ctx, on('cloud') ? 305 : 260, 64, 1, '#ffffff');
  cloud(ctx, 480, 96, 0.8, '#ffffff');
  rect(ctx, 0, 320, W, 248, '#8fd06b');
  rect(ctx, 0, 320, W, 12, '#a5dd85');
  // Barn.
  rect(ctx, 70, 220, 190, 150, '#c0453e');
  tri(ctx, 56, 224, 274, 224, 165, 150, '#8a4b2a');
  rect(ctx, 140, 292, 52, 78, '#a83a37');
  // Barn door cross: present on the left, plain on the right (pattern change).
  if (!on('door')) {
    line(ctx, 142, 294, 190, 368, '#f4f1e8', 5);
    line(ctx, 190, 294, 142, 368, '#f4f1e8', 5);
  }
  rect(ctx, 92, 244, 28, 28, '#f4f1e8');
  rect(ctx, 212, 244, 28, 28, '#f4f1e8');
  // Silo: stripe colour changes (colour change).
  rect(ctx, 286, 190, 54, 180, '#c8d2da');
  ctx.fillStyle = '#8fa3b3';
  ctx.beginPath();
  ctx.arc(313, 190, 27, Math.PI, 0);
  ctx.fill();
  rect(ctx, 286, 250, 54, 14, on('silo') ? '#d9534f' : '#5b8dd9');
  // Fence with a gate: gate open on the right picture (moved object).
  ctx.fillStyle = '#a06a3c';
  for (let i = 0; i < 5; i++) ctx.fillRect(380 + i * 44, 360, 12, 56);
  rect(ctx, 376, 372, 210, 9, '#8a5a33');
  rect(ctx, 376, 396, 210, 9, '#8a5a33');
  if (on('gate')) {
    ctx.save();
    ctx.translate(424, 360);
    ctx.rotate(0.5);
    rect(ctx, 0, 0, 12, 56, '#c08a52');
    ctx.restore();
  } else {
    rect(ctx, 424, 360, 12, 56, '#c08a52');
  }
  // Chickens: one missing on the right (missing object), one chick added.
  const chicken = (x, y) => {
    circ(ctx, x, y, 13, '#ffffff');
    circ(ctx, x + 11, y - 8, 7, '#ffffff');
    tri(ctx, x + 17, y - 8, x + 24, y - 5, x + 17, y - 2, '#f0a13c');
    circ(ctx, x + 8, y - 14, 4, '#d9534f');
  };
  chicken(120, 452);
  if (!on('chicken')) chicken(190, 470);
  chicken(470, 470);
  // Chick: only on the right picture (added object).
  if (on('chick')) {
    circ(ctx, 512, 486, 8, '#ffd94d');
    tri(ctx, 519, 484, 526, 487, 519, 490, '#f0a13c');
  }
  // Hay bales: the round bale grows on the right (size change).
  circ(ctx, 300, 486, on('hay') ? 30 : 20, '#f0d060');
  circ(ctx, 300, 486, on('hay') ? 18 : 11, '#e0bc45');
  rect(ctx, 70, 500, 52, 26, '#f0d060');
  line(ctx, 70, 513, 122, 513, '#d9ae3e', 3);
  tree(ctx, 556, 360, 1, '#4a9e4f', '#7c5527');
}

// ---- scene 7: Beach Day (medium) -------------------------------------------

function paintBeach(ctx, on) {
  sky(ctx, '#7ec8e3', '#e8fbff', 250);
  circ(ctx, 90, 70, 34, '#ffd94d');
  cloud(ctx, 330, 60, 1, '#ffffff');
  gull(ctx, 460, 90, 1, '#3a5a6b');
  rect(ctx, 0, 250, W, 120, '#3d9db8');
  ctx.strokeStyle = 'rgba(255,255,255,0.6)';
  ctx.lineWidth = 2;
  for (let i = 0; i < 4; i++) {
    ctx.beginPath();
    ctx.moveTo(40 + i * 150, 282 + (i % 2) * 30);
    ctx.lineTo(110 + i * 150, 282 + (i % 2) * 30);
    ctx.stroke();
  }
  rect(ctx, 0, 370, W, 198, '#f4e2ac');
  rect(ctx, 0, 370, W, 10, '#ffffff');
  // Boat on the water: sail grows on the right (size change).
  ctx.fillStyle = '#8a5a33';
  ctx.beginPath();
  ctx.moveTo(420, 318);
  ctx.lineTo(520, 318);
  ctx.lineTo(500, 342);
  ctx.lineTo(440, 342);
  ctx.closePath();
  ctx.fill();
  line(ctx, 470, 318, 470, 252, '#6b4423', 4);
  const sailTop = on('sail') ? 232 : 258;
  tri(ctx, 474, sailTop, 474, 312, 512, 312, '#ffffff');
  // Umbrella: stripe colour changes (colour change).
  line(ctx, 170, 470, 170, 396, '#8a6a45', 5);
  ctx.fillStyle = on('umbrella') ? '#5b8dd9' : '#d9534f';
  ctx.beginPath();
  ctx.arc(170, 400, 72, Math.PI, 0);
  ctx.fill();
  ctx.fillStyle = '#ffffff';
  ctx.beginPath();
  ctx.arc(170, 400, 40, Math.PI, 0);
  ctx.fill();
  // Towel and bucket: bucket colour changes (colour change).
  rect(ctx, 110, 478, 120, 44, '#1fa8a0');
  rect(ctx, 110, 496, 120, 8, '#ffffff');
  ctx.fillStyle = on('bucket') ? '#7d5ba6' : '#f0a13c';
  ctx.beginPath();
  ctx.moveTo(268, 486);
  ctx.lineTo(300, 486);
  ctx.lineTo(294, 518);
  ctx.lineTo(274, 518);
  ctx.closePath();
  ctx.fill();
  // Crab: present only on the left (missing object).
  if (!on('crab')) {
    circ(ctx, 420, 486, 14, '#e0655f');
    circ(ctx, 398, 472, 8, '#e0655f');
    circ(ctx, 442, 472, 8, '#e0655f');
    circ(ctx, 414, 478, 3, '#33414d');
    circ(ctx, 426, 478, 3, '#33414d');
  }
  // Shell: only on the right picture (added object).
  if (on('shell')) {
    ctx.fillStyle = '#f2a7c3';
    ctx.beginPath();
    ctx.arc(350, 532, 13, Math.PI, 0);
    ctx.fill();
    line(ctx, 350, 519, 350, 532, '#d97ba3', 2);
    line(ctx, 340, 524, 344, 532, '#d97ba3', 2);
    line(ctx, 360, 524, 356, 532, '#d97ba3', 2);
  }
  // Starfish: shifts along the sand on the right (moved object).
  star(ctx, on('starfish') ? 540 : 490, 530, 14, '#f0a13c');
  // Palm: coconut count changes (count change).
  ctx.strokeStyle = '#8a6a45';
  ctx.lineWidth = 10;
  ctx.beginPath();
  ctx.moveTo(556, 470);
  ctx.quadraticCurveTo(540, 400, 516, 356);
  ctx.stroke();
  ctx.strokeStyle = '#4a9e4f';
  ctx.lineWidth = 7;
  for (const [ex, ey] of [[470, 330], [500, 318], [540, 322], [562, 344]]) {
    ctx.beginPath();
    ctx.moveTo(516, 356);
    ctx.quadraticCurveTo((516 + ex) / 2, Math.min(356, ey) - 18, ex, ey);
    ctx.stroke();
  }
  circ(ctx, 506, 366, 8, '#7c5527');
  circ(ctx, 524, 370, 8, '#7c5527');
  if (!on('coconut')) circ(ctx, 515, 380, 8, '#7c5527');
}

// ---- scene 8: Mountain Cabin (hard) ----------------------------------------

function paintCabin(ctx, on) {
  sky(ctx, '#a8c8e8', '#fdeeda', 300);
  circ(ctx, 520, 66, 30, '#ffd94d');
  // Mountain with a snow cap: cap grows on the right (size change).
  tri(ctx, 40, 320, 200, 110, 360, 320, '#7d93ad');
  const cap = on('snowcap') ? 52 : 34;
  tri(ctx, 200 - cap, 110 + cap * 1.05, 200 + cap, 110 + cap * 1.05, 200, 110, '#ffffff');
  tri(ctx, 300, 320, 470, 170, 604, 320, '#93a9c2');
  rect(ctx, 0, 320, W, 248, '#eef4f8');
  // Pines: one small pine missing on the right (missing object).
  const pine = (x, y, s) => {
    rect(ctx, x - 4 * s, y - 20 * s, 8 * s, 20 * s, '#6b4423');
    tri(ctx, x - 22 * s, y - 18 * s, x + 22 * s, y - 18 * s, x, y - 62 * s, '#2f6e4f');
    tri(ctx, x - 16 * s, y - 44 * s, x + 16 * s, y - 44 * s, x, y - 82 * s, '#37855f');
  };
  pine(70, 420, 1.2);
  pine(120, 452, 0.9);
  if (!on('pine')) pine(520, 430, 0.8);
  pine(566, 470, 1.1);
  // Cabin.
  rect(ctx, 220, 340, 180, 120, '#8a5a33');
  rect(ctx, 220, 372, 180, 8, '#754a28');
  rect(ctx, 220, 404, 180, 8, '#754a28');
  tri(ctx, 204, 344, 416, 344, 310, 268, '#5a4632');
  rect(ctx, 216, 330, 188, 10, '#ffffff');
  // Chimney smoke: puff count changes (count change).
  rect(ctx, 356, 272, 22, 34, '#7a8894');
  circ(ctx, 367, 258, 10, 'rgba(255,255,255,0.9)');
  circ(ctx, 376, 240, 13, 'rgba(255,255,255,0.85)');
  if (!on('smoke')) circ(ctx, 388, 218, 16, 'rgba(255,255,255,0.8)');
  // Window: lit on the right picture only (colour change).
  rect(ctx, 246, 372, 36, 36, on('window') ? '#ffc94d' : '#33414d');
  line(ctx, 264, 372, 264, 408, '#5a4632', 3);
  rect(ctx, 316, 376, 40, 84, '#6b4423');
  circ(ctx, 348, 420, 4, '#ffd94d');
  // Lantern by the door: only on the right picture (added object).
  if (on('lantern')) {
    circ(ctx, 374, 392, 11, '#ffc94d');
    circ(ctx, 374, 392, 20, 'rgba(255,201,77,0.25)');
    rect(ctx, 368, 378, 12, 6, '#33414d');
  }
  // Sled: colour changes (colour change).
  ctx.fillStyle = on('sled') ? '#1fa8a0' : '#d9534f';
  ctx.beginPath();
  ctx.moveTo(120, 516);
  ctx.lineTo(196, 516);
  ctx.lineTo(188, 500);
  ctx.lineTo(128, 500);
  ctx.closePath();
  ctx.fill();
  line(ctx, 118, 524, 200, 524, '#8a6a45', 4);
  // Woodpile: log count changes (count change).
  circ(ctx, 452, 496, 11, '#b07a45');
  circ(ctx, 476, 496, 11, '#9a6838');
  circ(ctx, 464, 476, 11, '#c08a52');
  if (!on('logs')) circ(ctx, 500, 496, 11, '#b07a45');
  // Path footprints.
  circ(ctx, 320, 500, 6, '#cfdde8');
  circ(ctx, 306, 528, 6, '#cfdde8');
  circ(ctx, 322, 552, 6, '#cfdde8');
}

// ---- scene 9: Library Corner (hard) ----------------------------------------

function paintLibrary(ctx, on) {
  rect(ctx, 0, 0, W, H, '#efe6d8');
  rect(ctx, 0, 470, W, 98, '#c9a877');
  rect(ctx, 0, 470, W, 8, '#b3935f');
  // Bookshelf: one spine changes colour (colour change); one book leans in
  // only on the right picture (added object).
  rect(ctx, 36, 60, 240, 300, '#7c5527');
  const shelf = (y, cols) => {
    rect(ctx, 48, y + 62, 216, 10, '#5f3f1e');
    cols.forEach((c, i) => rect(ctx, 54 + i * 30, y, 24, 62, c));
  };
  shelf(84, ['#b23a3a', '#3d6ea5', '#4a9e4f', '#f0a13c', '#7d5ba6', '#1fa8a0', '#b23a3a']);
  shelf(178, ['#3d6ea5', '#f0a13c', on('book') ? '#ffd94d' : '#b23a3a', '#4a9e4f', '#7d5ba6', '#3d6ea5', '#f0a13c']);
  shelf(272, ['#4a9e4f', '#7d5ba6', '#b23a3a', '#1fa8a0', '#3d6ea5', '#f0a13c', '#4a9e4f']);
  if (on('leaning')) {
    ctx.save();
    ctx.translate(300, 344);
    ctx.rotate(0.35);
    rect(ctx, -11, -58, 22, 58, '#e56ba0');
    ctx.restore();
  }
  // Clock: hands show a different time on the right (moved object).
  circ(ctx, 400, 120, 42, '#ffffff');
  ctx.strokeStyle = '#5a4632';
  ctx.lineWidth = 5;
  ctx.beginPath();
  ctx.arc(400, 120, 42, 0, Math.PI * 2);
  ctx.stroke();
  const hourA = on('clock') ? Math.PI * 0.9 : -Math.PI / 2;
  line(ctx, 400, 120, 400 + Math.cos(hourA) * 22, 120 + Math.sin(hourA) * 22, '#33414d', 5);
  line(ctx, 400, 120, 400 + 28, 120 + 10, '#33414d', 3);
  circ(ctx, 400, 120, 4, '#33414d');
  // Globe: continent colour changes (colour change).
  circ(ctx, 510, 220, 44, '#7ec8e3');
  circ(ctx, 494, 204, 16, on('globe') ? '#f0a13c' : '#4a9e4f');
  circ(ctx, 528, 236, 12, '#4a9e4f');
  circ(ctx, 516, 196, 9, '#4a9e4f');
  line(ctx, 510, 264, 510, 292, '#5a4632', 5);
  rect(ctx, 482, 292, 56, 8, '#5a4632');
  // Plant: one leaf missing on the right (missing object).
  rect(ctx, 320, 300, 40, 34, '#b2632f');
  ctx.strokeStyle = '#4a9e4f';
  ctx.lineWidth = 6;
  const leaf = (ex, ey) => {
    ctx.beginPath();
    ctx.moveTo(340, 302);
    ctx.quadraticCurveTo(340 + (ex - 340) / 2, 272, ex, ey);
    ctx.stroke();
  };
  leaf(310, 258);
  leaf(340, 248);
  leaf(372, 260);
  if (!on('leaf')) leaf(322, 242);
  // Armchair and rug: rug motif changes (pattern change); the cat moves
  // from the chair to the rug on the right picture (moved object).
  ctx.fillStyle = '#8a4b5e';
  rr(ctx, 120, 392, 130, 84, 14);
  rr(ctx, 108, 420, 26, 52, 10);
  rr(ctx, 236, 420, 26, 52, 10);
  ctx.fillStyle = '#a05a70';
  rr(ctx, 136, 428, 98, 36, 10);
  ctx.fillStyle = '#7d5ba6';
  ctx.beginPath();
  ctx.ellipse(330, 516, 150, 34, 0, 0, Math.PI * 2);
  ctx.fill();
  if (on('rug')) circ(ctx, 330, 516, 16, '#ffd94d');
  else {
    ctx.fillStyle = '#ffd94d';
    ctx.beginPath();
    ctx.moveTo(330, 496);
    ctx.lineTo(350, 516);
    ctx.lineTo(330, 536);
    ctx.lineTo(310, 516);
    ctx.closePath();
    ctx.fill();
  }
  const catX = on('cat') ? 430 : 185;
  const catY = on('cat') ? 502 : 424;
  circ(ctx, catX, catY, 13, '#5a4632');
  circ(ctx, catX + 16, catY - 4, 8, '#5a4632');
  tri(ctx, catX + 10, catY - 10, catX + 13, catY - 20, catX + 17, catY - 10, '#5a4632');
  tri(ctx, catX + 18, catY - 10, catX + 22, catY - 20, catX + 24, catY - 10, '#5a4632');
  // Reading lamp.
  line(ctx, 520, 470, 520, 360, '#5a4632', 5);
  tri(ctx, 492, 362, 548, 362, 536, 324, '#f0a13c');
  circ(ctx, 520, 366, 18, 'rgba(255,201,77,0.22)');
  // Teacup on a side table: steam curl count changes (count change).
  rect(ctx, 420, 420, 70, 10, '#7c5527');
  rect(ctx, 428, 430, 10, 40, '#5f3f1e');
  rect(ctx, 472, 430, 10, 40, '#5f3f1e');
  rect(ctx, 440, 402, 30, 18, '#ffffff');
  ctx.strokeStyle = '#b9c4ce';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(450, 396);
  ctx.quadraticCurveTo(444, 386, 450, 376);
  ctx.stroke();
  if (!on('steam')) {
    ctx.beginPath();
    ctx.moveTo(462, 396);
    ctx.quadraticCurveTo(456, 386, 462, 376);
    ctx.stroke();
  }
}

// ---- scene 10: Fairground (hard) -------------------------------------------

function paintFair(ctx, on) {
  sky(ctx, '#5a4a8a', '#e88ca0', 380);
  circ(ctx, 70, 64, 26, '#f7e9a8');
  star(ctx, 180, 70, 6, '#ffffff');
  star(ctx, 300, 44, 5, '#ffffff');
  star(ctx, 520, 60, 6, '#ffffff');
  rect(ctx, 0, 380, W, 188, '#4a3a6e');
  rect(ctx, 0, 380, W, 8, '#6b559e');
  // Ferris wheel: one cabin changes colour (colour change); the top star
  // grows on the right picture (size change).
  const cx = 180;
  const cy = 220;
  ctx.strokeStyle = '#f4f1e8';
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.arc(cx, cy, 110, 0, Math.PI * 2);
  ctx.stroke();
  const cabinCols = ['#d9534f', '#f0a13c', '#1fa8a0', '#5b8dd9', '#e56ba0', '#7ac74f', '#ffd94d', '#b48ce0'];
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2 + 0.4;
    const px = cx + Math.cos(a) * 110;
    const py = cy + Math.sin(a) * 110;
    line(ctx, cx, cy, px, py, '#f4f1e8', 2);
    const col = on('cabin') && i === 2 ? '#ffffff' : cabinCols[i];
    ctx.fillStyle = col;
    rr(ctx, px - 13, py - 4, 26, 22, 5);
  }
  circ(ctx, cx, cy, 10, '#ffd94d');
  star(ctx, cx, cy - 132, on('topstar') ? 20 : 12, '#ffd94d');
  line(ctx, cx - 40, 380, cx, cy, '#f4f1e8', 5);
  line(ctx, cx + 40, 380, cx, cy, '#f4f1e8', 5);
  // String lights: one bulb out on the right picture (count change).
  ctx.strokeStyle = '#f4f1e8';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(320, 90);
  ctx.quadraticCurveTo(460, 140, 596, 90);
  ctx.stroke();
  for (let i = 0; i < 7; i++) {
    const t = i / 6;
    const lx = 320 + t * 276;
    const ly = 90 + Math.sin(t * Math.PI) * 26;
    const lit = !(on('bulb') && i === 4);
    circ(ctx, lx, ly + 8, 7, lit ? '#ffd94d' : '#5a4a8a');
  }
  // Booth: awning pattern changes (pattern change).
  rect(ctx, 380, 300, 170, 96, '#f4f1e8');
  rect(ctx, 372, 268, 186, 34, '#d9534f');
  if (!on('awning')) {
    ctx.fillStyle = '#ffffff';
    for (let i = 0; i < 3; i++) ctx.fillRect(396 + i * 58, 268, 26, 34);
  }
  rect(ctx, 404, 330, 44, 40, '#7ec8e3');
  rect(ctx, 476, 330, 44, 40, '#7ec8e3');
  // Ticket sign: the price digit changes (pattern change).
  rect(ctx, 420, 404, 90, 44, '#fff8e6');
  ctx.strokeStyle = '#8a4b2a';
  ctx.lineWidth = 3;
  ctx.strokeRect(420, 404, 90, 44);
  ctx.fillStyle = '#8a4b2a';
  ctx.font = 'bold 24px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText(on('ticket') ? '$3' : '$5', 465, 435);
  // Balloons: one missing on the right (missing object); a flag changes
  // colour (colour change).
  const balloon = (x, y, c) => {
    circ(ctx, x, y, 15, c);
    line(ctx, x, y + 15, x - 4, y + 44, '#f4f1e8', 2);
  };
  balloon(90, 420, '#e56ba0');
  if (!on('balloon')) balloon(126, 406, '#5b8dd9');
  balloon(320, 430, '#ffd94d');
  line(ctx, 250, 470, 250, 410, '#f4f1e8', 3);
  tri(ctx, 250, 410, 250, 428, 278, 419, on('flag') ? '#1fa8a0' : '#d9534f');
  // Prize shelf dots.
  circ(ctx, 420, 492, 9, '#e56ba0');
  circ(ctx, 452, 492, 9, '#7ac74f');
  circ(ctx, 484, 492, 9, '#ffd94d');
}

// ---- the catalogue ----------------------------------------------------------
// paint(ctx, applied): applied is a Set of difference ids active on this
// picture. The left picture always paints with an empty set; the right with
// the full list. That is the whole correctness argument, and the pixel test
// in the browser checks it scene by scene.

function diff(id, x, y, r, kind, label, centers) {
  const d = { id, x, y, r, kind, label };
  if (centers) d.centers = centers;
  return d;
}

export const SCENES = [
  {
    id: 'harbor', name: 'Harbor Dawn', tier: 'easy', paint: paintHarbor,
    diffs: [
      diff('flag', 102, 214, 26, 'colour', 'The lighthouse flag turns teal'),
      diff('sun', 486, 88, 44, 'size', 'The sun is smaller'),
      diff('gull', 205, 140, 28, 'missing', 'A gull is missing'),
      diff('lamp', 89, 266, 24, 'colour', 'The lighthouse lamp is dark'),
      diff('sail', 396, 380, 34, 'pattern', 'The big sail loses its stripes'),
      diff('buoy', 528, 420, 28, 'added', 'A red buoy appears'),
      diff('crate', 340, 499, 32, 'count', 'One crate is gone from the stack'),
    ],
  },
  {
    id: 'market', name: 'Market Morning', tier: 'easy', paint: paintMarket,
    diffs: [
      diff('bunting', 311, 118, 30, 'missing', 'A bunting flag is missing'),
      diff('awning', 88, 317, 48, 'colour', 'The left awning turns purple', [{ x: 88, y: 317 }, { x: 186, y: 317 }]),
      diff('fruit', 180, 360, 30, 'colour', 'The oranges become green apples'),
      diff('sign', 302, 282, 36, 'pattern', 'The sign reads SWEET, not FRESH'),
      diff('barrel', 130, 488, 44, 'moved', 'The barrel rolls right'),
      diff('pumpkin', 512, 398, 28, 'added', 'A pumpkin appears on the stall'),
      diff('lantern', 566, 296, 26, 'colour', 'The lantern glows blue'),
    ],
  },
  {
    id: 'garden', name: 'Garden Party', tier: 'easy', paint: paintGarden,
    diffs: [
      diff('kite', 420, 122, 34, 'colour', 'The kite turns pink'),
      diff('apple', 104, 292, 26, 'size', 'One apple grows bigger'),
      diff('fence', 422, 300, 30, 'pattern', 'One fence picket is shorter'),
      diff('cushion', 408, 422, 30, 'colour', 'The bench cushion turns yellow'),
      diff('flower', 132, 500, 24, 'missing', 'A red flower is missing'),
      diff('can', 264, 506, 56, 'moved', 'The watering can moves right'),
      diff('butterfly', 311, 205, 28, 'added', 'A butterfly appears'),
    ],
  },
  {
    id: 'workshop', name: 'The Workshop', tier: 'medium', paint: paintWorkshop,
    diffs: [
      diff('wrench', 90, 130, 44, 'missing', 'The wrench is missing'),
      diff('hammer', 145, 188, 54, 'moved', 'The hammer hangs lower'),
      diff('driver', 242, 222, 26, 'added', 'A screwdriver appears'),
      diff('jar', 403, 168, 28, 'colour', 'The purple jar turns orange'),
      diff('blueprint', 410, 106, 34, 'pattern', 'The blueprint shows a square'),
      diff('gear', 206, 344, 28, 'size', 'The small gear grows'),
      diff('lamp', 470, 292, 38, 'colour', 'The desk lamp is off'),
    ],
  },
  {
    id: 'night', name: 'Night Street', tier: 'medium', paint: paintNight,
    diffs: [
      diff('moon', 524, 82, 40, 'pattern', 'The crescent moon is full'),
      diff('star', 360, 150, 24, 'added', 'An extra star shines'),
      diff('window', 216, 231, 28, 'colour', 'One window goes dark'),
      diff('door', 250, 399, 32, 'colour', 'The door turns red'),
      diff('lamp', 392, 288, 30, 'colour', 'The streetlamp glows cool blue'),
      diff('sign', 132, 369, 34, 'moved', 'The sign arrow flips left'),
      diff('cat', 514, 384, 32, 'missing', 'The cat is gone from the wall'),
    ],
  },
  {
    id: 'farm', name: 'Farmyard', tier: 'medium', paint: paintFarm,
    diffs: [
      diff('cloud', 282, 64, 72, 'moved', 'The cloud drifts right'),
      diff('door', 166, 331, 42, 'pattern', 'The barn door loses its cross'),
      diff('silo', 313, 257, 30, 'colour', 'The silo stripe turns red'),
      diff('gate', 430, 388, 36, 'moved', 'The gate swings open'),
      diff('chicken', 190, 462, 30, 'missing', 'A hen is missing'),
      diff('chick', 512, 486, 24, 'added', 'A chick appears'),
      diff('hay', 300, 486, 34, 'size', 'The round hay bale grows'),
    ],
  },
  {
    id: 'beach', name: 'Beach Day', tier: 'medium', paint: paintBeach,
    diffs: [
      diff('sail', 490, 272, 40, 'size', 'The boat sail is taller'),
      diff('umbrella', 170, 362, 38, 'colour', 'The umbrella turns blue', [{ x: 128, y: 368 }, { x: 212, y: 368 }, { x: 170, y: 340 }]),
      diff('bucket', 284, 502, 28, 'colour', 'The bucket turns purple'),
      diff('crab', 420, 480, 32, 'missing', 'The crab is missing'),
      diff('shell', 350, 526, 24, 'added', 'A pink shell appears'),
      diff('starfish', 515, 530, 40, 'moved', 'The starfish slides right'),
      diff('coconut', 515, 380, 26, 'count', 'One coconut is gone'),
    ],
  },
  {
    id: 'cabin', name: 'Mountain Cabin', tier: 'hard', paint: paintCabin,
    diffs: [
      diff('snowcap', 200, 140, 50, 'size', 'The snow cap is bigger'),
      diff('pine', 520, 402, 38, 'missing', 'A small pine is missing'),
      diff('smoke', 388, 218, 28, 'count', 'One smoke puff is gone'),
      diff('window', 264, 390, 28, 'colour', 'The cabin window lights up'),
      diff('lantern', 374, 390, 28, 'added', 'A lantern hangs by the door'),
      diff('sled', 158, 510, 36, 'colour', 'The sled turns teal'),
      diff('logs', 500, 496, 28, 'count', 'One log is gone from the pile'),
    ],
  },
  {
    id: 'library', name: 'Library Corner', tier: 'hard', paint: paintLibrary,
    diffs: [
      diff('book', 129, 209, 28, 'colour', 'One book spine turns yellow'),
      diff('leaning', 298, 316, 30, 'added', 'A pink book leans in'),
      diff('clock', 400, 120, 40, 'moved', 'The clock shows a new time'),
      diff('globe', 494, 204, 28, 'colour', 'A continent turns orange'),
      diff('leaf', 328, 262, 34, 'missing', 'One plant leaf is missing'),
      diff('rug', 330, 516, 30, 'pattern', 'The rug motif becomes a circle'),
      diff('cat', 185, 424, 30, 'moved', 'The cat moves to the rug', [{ x: 185, y: 424 }, { x: 430, y: 502 }]),
    ],
  },
  {
    id: 'fair', name: 'Fairground', tier: 'hard', paint: paintFair,
    diffs: [
      diff('cabin', 137, 326, 30, 'colour', 'One wheel cabin turns white'),
      diff('topstar', 180, 88, 28, 'size', 'The top star grows'),
      diff('bulb', 504, 122, 26, 'count', 'One string bulb is out'),
      diff('awning', 465, 285, 40, 'pattern', 'The booth awning loses its stripes', [{ x: 420, y: 285 }, { x: 465, y: 285 }, { x: 510, y: 285 }]),
      diff('ticket', 465, 426, 34, 'pattern', 'Tickets cost $3, not $5'),
      diff('balloon', 126, 418, 36, 'missing', 'A blue balloon is missing'),
      diff('flag', 264, 419, 26, 'colour', 'The little flag turns teal'),
    ],
  },
];

// Paint one picture of a scene into a 604x568 context. `side` 0 is the
// original; side 1 applies every difference. Returns the applied id set.
export function paintPicture(ctx, scene, side) {
  const applied = side === 1 ? new Set(scene.diffs.map((d) => d.id)) : new Set();
  ctx.save();
  ctx.clearRect(0, 0, W, H);
  scene.paint(ctx, (id) => applied.has(id));
  ctx.restore();
  return applied;
}
