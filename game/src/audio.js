// Twin Panels: sound effects synthesised with WebAudio. No audio files: each
// effect is a few oscillators with envelopes, created on first use so the
// browser's autoplay rules are satisfied by the player's first click or key.

let ctx = null;
let muted = false;

function ensure() {
  if (ctx) return ctx;
  const AC = window.AudioContext || window.webkitAudioContext;
  if (!AC) return null;
  ctx = new AC();
  return ctx;
}

// One enveloped tone. `type` is the oscillator wave, `slide` bends the pitch.
function tone(freq, dur, { type = 'sine', gain = 0.16, delay = 0, slide = 0 } = {}) {
  const ac = ensure();
  if (!ac || muted) return;
  if (ac.state === 'suspended') ac.resume();
  const t0 = ac.currentTime + delay;
  const osc = ac.createOscillator();
  const amp = ac.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, t0);
  if (slide) osc.frequency.exponentialRampToValueAtTime(Math.max(30, freq + slide), t0 + dur);
  amp.gain.setValueAtTime(0, t0);
  amp.gain.linearRampToValueAtTime(gain, t0 + 0.012);
  amp.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
  osc.connect(amp).connect(ac.destination);
  osc.start(t0);
  osc.stop(t0 + dur + 0.05);
}

export function setMuted(value) {
  muted = value;
  return muted;
}

export function isMuted() {
  return muted;
}

// A bright two-note chime; the pitch climbs with the find streak.
export function soundFound(streak) {
  const base = 660 + Math.min(6, streak) * 40;
  tone(base, 0.14, { type: 'triangle', gain: 0.2 });
  tone(base * 1.5, 0.2, { type: 'triangle', gain: 0.16, delay: 0.07 });
}

// A low buzz for a wrong click.
export function soundMistake() {
  tone(150, 0.22, { type: 'sawtooth', gain: 0.12, slide: -60 });
}

// A soft ping when a hint fires.
export function soundHint() {
  tone(880, 0.18, { type: 'sine', gain: 0.14 });
  tone(1174, 0.24, { type: 'sine', gain: 0.1, delay: 0.09 });
}

// A short rising jingle for a win.
export function soundWin() {
  [523, 659, 784, 1046].forEach((f, i) => tone(f, 0.22, { type: 'triangle', gain: 0.18, delay: i * 0.1 }));
}

// A falling pair for time-up.
export function soundTimeup() {
  tone(392, 0.25, { type: 'triangle', gain: 0.16 });
  tone(262, 0.4, { type: 'triangle', gain: 0.16, delay: 0.18 });
}

// A quiet tick for buttons and level picks.
export function soundClick() {
  tone(520, 0.06, { type: 'square', gain: 0.05 });
}
