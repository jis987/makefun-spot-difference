// Synthesized WebAudio for Lantern Lane: no audio files, no network.
// A soft evening pad under everything, a bright chime on each find,
// a low buzz for a wrong guess, sparkle for a hint, fanfare to finish.

let ctx = null;
let master = null;
let muted = false;
let padNodes = null;

export function ensureAudio() {
  if (ctx) {
    if (ctx.state === "suspended") ctx.resume();
    return;
  }
  const AC = window.AudioContext || window.webkitAudioContext;
  if (!AC) return;
  ctx = new AC();
  master = ctx.createGain();
  master.gain.value = muted ? 0 : 0.9;
  master.connect(ctx.destination);
  startPad();
}

export function toggleMute() {
  muted = !muted;
  if (master) master.gain.value = muted ? 0 : 0.9;
  return muted;
}

export function isMuted() { return muted; }

function tone(freq, at, dur, type, gain, slideTo) {
  if (!ctx) return;
  const osc = ctx.createOscillator();
  const env = ctx.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, at);
  if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, at + dur);
  env.gain.setValueAtTime(0, at);
  env.gain.linearRampToValueAtTime(gain, at + 0.015);
  env.gain.exponentialRampToValueAtTime(0.0001, at + dur);
  osc.connect(env); env.connect(master);
  osc.start(at); osc.stop(at + dur + 0.05);
}

function startPad() {
  // Two detuned triangles on a slow Cmaj9-ish wash, very quiet.
  const notes = [130.81, 196.0, 246.94, 329.63];
  padNodes = notes.map((f, i) => {
    const osc = ctx.createOscillator();
    const g = ctx.createGain();
    const lfo = ctx.createOscillator();
    const lfoGain = ctx.createGain();
    osc.type = "triangle";
    osc.frequency.value = f;
    osc.detune.value = i % 2 ? 4 : -4;
    g.gain.value = 0.016;
    lfo.frequency.value = 0.07 + i * 0.031;
    lfoGain.gain.value = 0.008;
    lfo.connect(lfoGain); lfoGain.connect(g.gain);
    osc.connect(g); g.connect(master);
    osc.start(); lfo.start();
    return osc;
  });
}

export function sfxFind(combo) {
  if (!ctx) return;
  const t = ctx.currentTime;
  const base = 660 * Math.pow(1.0595, Math.min(combo, 8));
  tone(base, t, 0.35, "sine", 0.22);
  tone(base * 1.5, t + 0.07, 0.4, "sine", 0.18);
  tone(base * 2, t + 0.14, 0.5, "triangle", 0.12);
}

export function sfxWrong() {
  if (!ctx) return;
  const t = ctx.currentTime;
  tone(150, t, 0.28, "sawtooth", 0.10, 105);
  tone(75, t, 0.28, "square", 0.06, 58);
}

export function sfxHint() {
  if (!ctx) return;
  const t = ctx.currentTime;
  [1318.5, 1760, 2637].forEach((f, i) => tone(f, t + i * 0.09, 0.3, "sine", 0.10));
}

export function sfxTick() {
  if (!ctx) return;
  tone(1180, ctx.currentTime, 0.07, "square", 0.045);
}

export function sfxLevelClear() {
  if (!ctx) return;
  const t = ctx.currentTime;
  [523.25, 659.25, 783.99, 1046.5].forEach((f, i) =>
    tone(f, t + i * 0.11, 0.55, "triangle", 0.16));
}

export function sfxWin() {
  if (!ctx) return;
  const t = ctx.currentTime;
  [523.25, 659.25, 783.99, 1046.5, 783.99, 1046.5, 1318.5].forEach((f, i) =>
    tone(f, t + i * 0.14, 0.7, "triangle", 0.17));
  tone(261.63, t, 1.6, "sine", 0.10);
  tone(392, t, 1.6, "sine", 0.08);
}

export function sfxLose() {
  if (!ctx) return;
  const t = ctx.currentTime;
  [392, 349.23, 311.13, 261.63].forEach((f, i) =>
    tone(f, t + i * 0.22, 0.6, "triangle", 0.14));
}

export function sfxClick() {
  if (!ctx) return;
  tone(880, ctx.currentTime, 0.08, "sine", 0.08, 660);
}
