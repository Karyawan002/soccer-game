// Synthesised stadium sound: whistle, kick thump, crowd swell. No files.
let ctx = null;
let muted = false;

function ensure() {
  if (!ctx) {
    try { ctx = new (window.AudioContext || window.webkitAudioContext)(); }
    catch { ctx = null; }
  }
  if (ctx && ctx.state === 'suspended') ctx.resume();
  return ctx;
}

function tone(freq, dur, type = 'sine', gain = 0.12, slideTo = null) {
  if (muted || !ensure()) return;
  const t = ctx.currentTime;
  const osc = ctx.createOscillator(), g = ctx.createGain();
  osc.type = type; osc.frequency.setValueAtTime(freq, t);
  if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, t + dur);
  g.gain.setValueAtTime(gain, t);
  g.gain.exponentialRampToValueAtTime(0.001, t + dur);
  osc.connect(g).connect(ctx.destination);
  osc.start(t); osc.stop(t + dur);
}

function noiseBurst(dur, gain, filterFreq) {
  if (muted || !ensure()) return;
  const t = ctx.currentTime;
  const len = Math.floor(ctx.sampleRate * dur);
  const buf = ctx.createBuffer(1, len, ctx.sampleRate);
  const data = buf.getChannelData(0);
  for (let i = 0; i < len; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
  const src = ctx.createBufferSource(); src.buffer = buf;
  const filter = ctx.createBiquadFilter();
  filter.type = 'bandpass'; filter.frequency.value = filterFreq;
  const g = ctx.createGain(); g.gain.value = gain;
  src.connect(filter).connect(g).connect(ctx.destination);
  src.start(t);
}

export const sfx = {
  kick: () => tone(120, 0.12, 'sine', 0.22, 55),
  pass: () => tone(180, 0.08, 'sine', 0.12, 90),
  whistle: (n = 1) => { for (let i = 0; i < n; i++) setTimeout(() => tone(2200, 0.22, 'square', 0.045), i * 300); },
  post: () => tone(740, 0.5, 'triangle', 0.16, 690),
  save: () => noiseBurst(0.25, 0.2, 900),
  tackle: () => noiseBurst(0.15, 0.16, 500),
  goal: () => { noiseBurst(1.6, 0.34, 1100); [523, 659, 784].forEach((f, i) => setTimeout(() => tone(f, 0.4, 'triangle', 0.14), i * 130)); },
  crowdOoh: () => noiseBurst(0.7, 0.14, 700),
  toggleMute: () => { muted = !muted; return muted; },
  get muted() { return muted; },
};
