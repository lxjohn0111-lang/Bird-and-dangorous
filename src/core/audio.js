// Procedural audio: every sound effect and the generative bluegrass-ish
// soundtrack are synthesized with WebAudio — zero audio files to download.
let ctx = null, master, sfxBus, musicBus, comp, noiseBuf;
let unlocked = false;
const S = { vol: 0.8, music: 0.45, muted: false, duck: 1 };

function ensure() {
  if (ctx) return ctx;
  const AC = window.AudioContext || window.webkitAudioContext;
  if (!AC) return null;
  ctx = new AC();
  comp = ctx.createDynamicsCompressor();
  comp.threshold.value = -14; comp.ratio.value = 6; comp.attack.value = 0.003; comp.release.value = 0.25;
  master = ctx.createGain();
  sfxBus = ctx.createGain(); musicBus = ctx.createGain();
  sfxBus.connect(comp); musicBus.connect(comp); comp.connect(master); master.connect(ctx.destination);
  noiseBuf = ctx.createBuffer(1, ctx.sampleRate * 2, ctx.sampleRate);
  const d = noiseBuf.getChannelData(0);
  for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
  applyVolumes();
  return ctx;
}
function applyVolumes() {
  if (!ctx) return;
  const m = S.muted ? 0 : S.vol * S.duck;
  master.gain.setTargetAtTime(m, ctx.currentTime, 0.05);
  musicBus.gain.setTargetAtTime(S.music * 0.55, ctx.currentTime, 0.1);
  sfxBus.gain.setTargetAtTime(1, ctx.currentTime, 0.05);
}

export const audio = {
  unlock() {
    ensure();
    if (ctx && ctx.state !== 'running') ctx.resume();
    if (!unlocked && ctx) { unlocked = true; music.start(); }
  },
  setVolume(v) { S.vol = v; applyVolumes(); },
  setMusic(v) { S.music = v; applyVolumes(); },
  setMuted(m) { S.muted = m; applyVolumes(); },
  setDuck(d) { S.duck = d; applyVolumes(); },
  get ctx() { return ctx; },
};

// ------------------------------------------------------------ primitives
function now() { return ctx.currentTime; }
function env(g, t, a, peak, d, sus = 0) {
  g.gain.cancelScheduledValues(t);
  g.gain.setValueAtTime(0.0001, t);
  g.gain.exponentialRampToValueAtTime(Math.max(peak, 0.0002), t + a);
  g.gain.exponentialRampToValueAtTime(Math.max(sus, 0.0001), t + a + d);
}
function noise(t, dur, { type = 'lowpass', f = 2000, f2 = null, q = 0.8, vol = 0.5, a = 0.002, out = sfxBus, pan = 0 } = {}) {
  const src = ctx.createBufferSource(); src.buffer = noiseBuf;
  src.playbackRate.value = 0.8 + Math.random() * 0.4;
  const flt = ctx.createBiquadFilter(); flt.type = type; flt.frequency.setValueAtTime(f, t); flt.Q.value = q;
  if (f2) flt.frequency.exponentialRampToValueAtTime(f2, t + dur);
  const g = ctx.createGain(); env(g, t, a, vol, dur);
  let node = g;
  if (pan && ctx.createStereoPanner) { const p = ctx.createStereoPanner(); p.pan.value = pan; g.connect(p); node = p; }
  src.connect(flt); flt.connect(g); node.connect(out);
  src.start(t, Math.random() * 1.5); src.stop(t + dur + 0.05);
  return src;
}
function tone(t, dur, { type = 'sine', f = 440, f2 = null, vol = 0.3, a = 0.005, out = sfxBus, detune = 0, pan = 0 } = {}) {
  const o = ctx.createOscillator(); o.type = type; o.frequency.setValueAtTime(f, t); o.detune.value = detune;
  if (f2) o.frequency.exponentialRampToValueAtTime(Math.max(f2, 1), t + dur);
  const g = ctx.createGain(); env(g, t, a, vol, dur);
  let node = g;
  if (pan && ctx.createStereoPanner) { const p = ctx.createStereoPanner(); p.pan.value = pan; g.connect(p); node = p; }
  o.connect(g); node.connect(out);
  o.start(t); o.stop(t + a + dur + 0.05);
  return o;
}
const rnd = (a, b) => a + Math.random() * (b - a);

// throttle identical sounds
const lastPlay = {};
function gate(name, ms) { const n = performance.now(); if (lastPlay[name] && n - lastPlay[name] < ms) return false; lastPlay[name] = n; return true; }

// ------------------------------------------------------------ sfx
export const sfx = {
  shot(kind = 'pistol', vol = 1) {
    if (!ctx || !gate('shot' + kind, kind === 'minigun' ? 28 : 18)) return;
    const t = now();
    switch (kind) {
      case 'shotgun': noise(t, 0.35, { f: 3000, f2: 200, vol: 0.9 * vol }); tone(t, 0.25, { type: 'sine', f: 120, f2: 40, vol: 0.8 * vol }); noise(t + 0.02, 0.5, { type: 'bandpass', f: 600, f2: 150, q: 0.6, vol: 0.25 * vol }); break;
      case 'sniper': noise(t, 0.6, { f: 5000, f2: 120, vol: 1.0 * vol }); tone(t, 0.4, { f: 90, f2: 30, vol: 0.9 * vol }); noise(t + 0.08, 1.0, { type: 'bandpass', f: 400, f2: 80, vol: 0.3 * vol }); break;
      case 'revolver': noise(t, 0.3, { f: 4200, f2: 300, vol: 0.85 * vol }); tone(t, 0.2, { f: 160, f2: 50, vol: 0.6 * vol }); break;
      case 'launcher': noise(t, 0.4, { type: 'bandpass', f: 800, f2: 200, q: 0.7, vol: 0.7 * vol }); tone(t, 0.3, { type: 'triangle', f: 200, f2: 60, vol: 0.5 * vol }); break;
      case 'thump': tone(t, 0.18, { f: 180, f2: 70, vol: 0.7 * vol }); noise(t, 0.1, { f: 900, vol: 0.3 * vol }); break;
      case 'flame': noise(t, 0.12, { type: 'bandpass', f: 900, q: 0.4, vol: 0.25 * vol }); break;
      case 'laser': tone(t, 0.07, { type: 'sawtooth', f: 1800, f2: 900, vol: 0.12 * vol }); break;
      case 'tesla': noise(t, 0.12, { type: 'highpass', f: 3000, vol: 0.4 * vol }); tone(t, 0.1, { type: 'square', f: 120, f2: 60, vol: 0.2 * vol }); break;
      case 'rail': tone(t, 0.5, { type: 'sawtooth', f: 200, f2: 4000, vol: 0.3 * vol }); noise(t, 0.4, { f: 6000, f2: 400, vol: 0.6 * vol }); break;
      case 'squeak': tone(t, 0.12, { type: 'square', f: 900, f2: 1400, vol: 0.15 * vol }); noise(t, 0.15, { f: 3000, f2: 400, vol: 0.4 * vol }); break;
      case 'bubble': tone(t, 0.1, { f: 400, f2: 900, vol: 0.2 * vol }); break;
      case 'banjo': [0, 4, 7].forEach((s, i) => tone(t + i * 0.03, 0.25, { type: 'triangle', f: 392 * Math.pow(2, s / 12), vol: 0.2 * vol })); noise(t, 0.12, { f: 3000, f2: 300, vol: 0.4 * vol }); break;
      case 'minigun': noise(t, 0.09, { f: 3500, f2: 500, vol: 0.45 * vol }); tone(t, 0.06, { f: 110, f2: 60, vol: 0.3 * vol }); break;
      case 'smg': noise(t, 0.12, { f: 3800, f2: 600, vol: 0.55 * vol }); tone(t, 0.08, { f: 140, f2: 60, vol: 0.35 * vol }); break;
      case 'rifle': noise(t, 0.2, { f: 4500, f2: 400, vol: 0.7 * vol }); tone(t, 0.14, { f: 130, f2: 50, vol: 0.5 * vol }); break;
      default: noise(t, 0.18, { f: 3800, f2: 500, vol: 0.6 * vol }); tone(t, 0.12, { f: 170, f2: 60, vol: 0.45 * vol });
    }
  },
  explosion(size = 1) {
    if (!ctx || !gate('boom', 40)) return;
    const t = now();
    const v = Math.min(1.3, 0.55 + size * 0.25);
    noise(t, 0.9 + size * 0.4, { f: 1800, f2: 60, vol: v });
    tone(t, 0.8 + size * 0.3, { f: 90, f2: 25, vol: v * 0.9 });
    noise(t + 0.05, 1.4 + size * 0.5, { type: 'bandpass', f: 300, f2: 50, q: 0.5, vol: v * 0.4 });
  },
  caw(pitch = 1, vol = 0.35) {
    if (!ctx || !gate('caw', 90)) return;
    const t = now();
    const f = rnd(520, 700) * pitch;
    const o = ctx.createOscillator(); o.type = 'sawtooth';
    o.frequency.setValueAtTime(f, t); o.frequency.linearRampToValueAtTime(f * 1.15, t + 0.05); o.frequency.exponentialRampToValueAtTime(f * 0.7, t + 0.28);
    const bp = ctx.createBiquadFilter(); bp.type = 'bandpass'; bp.frequency.value = 1300 * pitch; bp.Q.value = 3;
    const bp2 = ctx.createBiquadFilter(); bp2.type = 'peaking'; bp2.frequency.value = 2400; bp2.gain.value = 8;
    const g = ctx.createGain(); env(g, t, 0.015, vol, 0.28);
    const p = ctx.createStereoPanner ? ctx.createStereoPanner() : null;
    o.connect(bp); bp.connect(bp2); bp2.connect(g);
    if (p) { p.pan.value = rnd(-0.7, 0.7); g.connect(p); p.connect(sfxBus); } else g.connect(sfxBus);
    o.start(t); o.stop(t + 0.35);
    if (Math.random() < 0.5) { // second caw
      const o2 = ctx.createOscillator(); o2.type = 'sawtooth';
      o2.frequency.setValueAtTime(f * 0.95, t + 0.32); o2.frequency.exponentialRampToValueAtTime(f * 0.68, t + 0.55);
      const g2 = ctx.createGain(); env(g2, t + 0.32, 0.015, vol * 0.8, 0.22);
      o2.connect(bp); bp.connect(g2); g2.connect(sfxBus); o2.start(t + 0.32); o2.stop(t + 0.6);
    }
  },
  poof(big = false) {
    if (!ctx || !gate('poof', 30)) return;
    const t = now();
    noise(t, big ? 0.3 : 0.18, { type: 'bandpass', f: 1400, f2: 500, q: 0.8, vol: big ? 0.5 : 0.35 });
    tone(t, 0.12, { type: 'sine', f: rnd(700, 950), f2: 1600, vol: 0.12 });
  },
  hit() { if (!ctx || !gate('hit', 35)) return; const t = now(); tone(t, 0.05, { type: 'square', f: 1900, f2: 1500, vol: 0.06 }); },
  crit() { if (!ctx || !gate('crit', 50)) return; const t = now(); tone(t, 0.08, { type: 'square', f: 2400, f2: 3000, vol: 0.08 }); tone(t + 0.04, 0.08, { type: 'triangle', f: 3200, vol: 0.06 }); },
  coin() { if (!ctx || !gate('coin', 45)) return; const t = now(); tone(t, 0.08, { type: 'square', f: 988, vol: 0.06 }); tone(t + 0.06, 0.22, { type: 'square', f: 1319, vol: 0.06 }); },
  gem() { if (!ctx) return; const t = now(); [1568, 1976, 2349, 3136].forEach((f, i) => tone(t + i * 0.05, 0.25, { type: 'triangle', f, vol: 0.09 })); },
  harvest() { if (!ctx) return; const t = now(); tone(t, 0.1, { f: 300, f2: 700, vol: 0.25 }); noise(t, 0.08, { f: 1500, vol: 0.2 }); tone(t + 0.08, 0.12, { type: 'triangle', f: 880, f2: 1100, vol: 0.12 }); },
  plant() { if (!ctx) return; const t = now(); noise(t, 0.15, { type: 'bandpass', f: 700, q: 1, vol: 0.25 }); tone(t + 0.05, 0.1, { f: 500, f2: 800, vol: 0.1 }); },
  water(on) { if (!ctx || !gate('water', 90)) return; const t = now(); noise(t, 0.16, { type: 'bandpass', f: rnd(1800, 2600), q: 1.2, vol: 0.12 }); },
  splash() { if (!ctx) return; const t = now(); noise(t, 0.4, { type: 'bandpass', f: 1200, f2: 300, vol: 0.4 }); },
  reload(stage = 0) { if (!ctx) return; const t = now(); noise(t, 0.05, { type: 'highpass', f: 2000, vol: 0.25 }); tone(t, 0.04, { type: 'square', f: stage ? 900 : 600, vol: 0.05 }); },
  empty() { if (!ctx || !gate('empty', 150)) return; const t = now(); tone(t, 0.03, { type: 'square', f: 1500, vol: 0.05 }); },
  click() { if (!ctx) return; const t = now(); tone(t, 0.04, { type: 'triangle', f: 1200, f2: 900, vol: 0.12 }); },
  buy() { if (!ctx) return; const t = now(); [784, 988, 1175, 1568].forEach((f, i) => tone(t + i * 0.06, 0.15, { type: 'square', f, vol: 0.06 })); },
  error() { if (!ctx) return; const t = now(); tone(t, 0.12, { type: 'square', f: 220, vol: 0.08 }); tone(t + 0.12, 0.16, { type: 'square', f: 165, vol: 0.08 }); },
  levelUp() { if (!ctx) return; const t = now(); [523, 659, 784, 1047, 1319, 1568].forEach((f, i) => { tone(t + i * 0.08, 0.3, { type: 'square', f, vol: 0.07 }); tone(t + i * 0.08, 0.3, { type: 'triangle', f: f / 2, vol: 0.1 }); }); noise(t + 0.45, 0.6, { type: 'highpass', f: 6000, vol: 0.15 }); },
  combo(n) { if (!ctx || !gate('combo', 80)) return; const t = now(); const f = 600 * Math.pow(2, Math.min(n, 24) / 12); tone(t, 0.12, { type: 'triangle', f, vol: 0.1 }); tone(t + 0.05, 0.14, { type: 'triangle', f: f * 1.5, vol: 0.08 }); },
  bark() { if (!ctx || !gate('bark', 200)) return; const t = now(); for (let i = 0; i < 2; i++) { tone(t + i * 0.16, 0.1, { type: 'sawtooth', f: 520, f2: 300, vol: 0.18 }); noise(t + i * 0.16, 0.08, { type: 'bandpass', f: 900, q: 2, vol: 0.25 }); } },
  cluck() { if (!ctx || !gate('cluck', 400)) return; const t = now(); for (let i = 0; i < 3; i++) tone(t + i * 0.09, 0.06, { type: 'square', f: rnd(700, 900), f2: 500, vol: 0.05 }); },
  moo() { if (!ctx || !gate('moo', 3000)) return; const t = now(); tone(t, 1.0, { type: 'sawtooth', f: 140, f2: 110, vol: 0.12, a: 0.15 }); },
  horn() { if (!ctx) return; const t = now(); for (let i = 0; i < 2; i++) { tone(t + i * 0.3, 0.22, { type: 'square', f: 392, vol: 0.12 }); tone(t + i * 0.3, 0.22, { type: 'square', f: 494, vol: 0.1 }); } },
  whistle() { if (!ctx) return; const t = now(); tone(t, 1.1, { type: 'sine', f: 2200, f2: 500, vol: 0.12 }); },
  siren() { if (!ctx) return; const t = now(); for (let i = 0; i < 3; i++) { tone(t + i * 0.8, 0.4, { type: 'sawtooth', f: 500, f2: 900, vol: 0.12 }); tone(t + i * 0.8 + 0.4, 0.4, { type: 'sawtooth', f: 900, f2: 500, vol: 0.12 }); } },
  zap() { if (!ctx || !gate('zap', 60)) return; const t = now(); noise(t, 0.18, { type: 'highpass', f: 2500, vol: 0.4 }); tone(t, 0.15, { type: 'square', f: 80, f2: 200, vol: 0.15 }); },
  throwWhoosh() { if (!ctx) return; const t = now(); noise(t, 0.25, { type: 'bandpass', f: 600, f2: 2000, q: 1.5, vol: 0.3 }); },
  squawk() { this.caw(1.5, 0.45); },
  rotor() { if (!ctx || !gate('rotor', 120)) return; const t = now(); noise(t, 0.1, { f: 400, vol: 0.4 }); tone(t, 0.08, { f: 60, vol: 0.4 }); },
  pop() { if (!ctx || !gate('pop', 25)) return; const t = now(); tone(t, 0.06, { f: rnd(600, 1200), f2: 200, vol: 0.12 }); },
  ui() { this.click(); },
  step() { if (!ctx || !gate('step', 200)) return; const t = now(); noise(t, 0.06, { type: 'lowpass', f: 500, vol: 0.12 }); },
  jump() { if (!ctx) return; const t = now(); noise(t, 0.1, { f: 800, vol: 0.12 }); },
  dash() { if (!ctx) return; const t = now(); noise(t, 0.25, { type: 'bandpass', f: 500, f2: 2500, q: 1, vol: 0.3 }); },
  burn() { if (!ctx || !gate('burn', 250)) return; const t = now(); noise(t, 0.3, { type: 'bandpass', f: 500, q: 0.5, vol: 0.12 }); },
  bossRoar() { if (!ctx) return; const t = now(); for (let i = 0; i < 3; i++) { const o = tone(t + i * 0.2, 0.5, { type: 'sawtooth', f: 260 - i * 30, f2: 160, vol: 0.3 }); } noise(t, 1.2, { type: 'bandpass', f: 600, f2: 200, vol: 0.4 }); },
  fanfare() { if (!ctx) return; const t = now(); [392, 523, 659, 784, 659, 784, 1047].forEach((f, i) => tone(t + i * 0.11, 0.2, { type: 'square', f, vol: 0.07 })); },
  night() { if (!ctx) return; const t = now(); [523, 440, 392, 330].forEach((f, i) => tone(t + i * 0.25, 0.6, { type: 'triangle', f, vol: 0.12 })); },
};

// ------------------------------------------------------------ generative music
// Cheerful "boom-chick" country groove: bass on 1/3, chord chops on 2/4,
// a plucky lead improvising on the major pentatonic, + intensity layers.
const music = {
  on: false, step: 0, nextT: 0, timer: null, intensity: 0, mode: 'day',
  bpm: 116,
  prog: [0, 0, 5, 5, 7, 7, 0, 0, 9, 9, 5, 5, 7, 7, 0, 7], // per bar (semitones from G)
  start() {
    if (this.on || !ctx) return;
    this.on = true;
    this.nextT = ctx.currentTime + 0.1;
    this.timer = setInterval(() => this.schedule(), 50);
  },
  schedule() {
    if (!ctx) return;
    const spb = 60 / (this.mode === 'boss' ? 134 : this.bpm) / 2; // eighth notes
    while (this.nextT < ctx.currentTime + 0.25) {
      this.play(this.step, this.nextT, spb);
      this.nextT += spb;
      this.step = (this.step + 1) % (16 * 8);
    }
  },
  play(step, t, spb) {
    const bar = Math.floor(step / 8), beat = step % 8;
    const root = 196 * Math.pow(2, this.prog[bar % 16] / 12); // G3
    const minor = this.prog[bar % 16] === 9;
    const third = minor ? 3 : 4;
    const out = musicBus;
    if (this.mode === 'night') {
      if (beat === 0) [0, third, 7, 12].forEach((s, i) => tone(t + i * 0.12, spb * 6, { type: 'triangle', f: root * Math.pow(2, s / 12), vol: 0.05, a: 0.05, out }));
      return;
    }
    // bass boom on 1 and 3 (root / fifth)
    if (beat === 0) tone(t, spb * 1.6, { type: 'triangle', f: root / 2, vol: 0.32, out });
    if (beat === 4) tone(t, spb * 1.6, { type: 'triangle', f: root / 2 * 1.4983, vol: 0.28, out });
    if (beat === 6 && bar % 2 === 1) tone(t, spb * 0.9, { type: 'triangle', f: root / 2 * 1.68, vol: 0.2, out });
    // chord chops on 2 and 4
    if (beat === 2 || beat === 6) {
      [0, third, 7].forEach(s => tone(t, spb * 0.5, { type: 'square', f: root * 2 * Math.pow(2, s / 12), vol: 0.025, out, a: 0.002 }));
      noise(t, 0.05, { type: 'highpass', f: 7000, vol: 0.05, out });
    }
    // banjo-ish roll (picked arpeggio)
    const roll = [0, 7, 12, 16, 12, 7, 19, 12];
    if (Math.random() < 0.85) {
      const s = roll[beat] - (minor && (roll[beat] % 12 === 4) ? 1 : 0);
      tone(t, spb * 0.8, { type: 'triangle', f: root * 2 * Math.pow(2, s / 12), vol: 0.06, out, a: 0.002 });
    }
    // lead melody: pentatonic random walk, phrase every 2 bars
    if (bar % 4 >= 2 && (beat % 2 === 0 || Math.random() < 0.3)) {
      const pent = [0, 2, 4, 7, 9, 12, 14, 16];
      this.li = Math.max(0, Math.min(pent.length - 1, (this.li || 3) + Math.round((Math.random() - 0.5) * 3)));
      tone(t, spb * 1.2, { type: 'square', f: 392 * Math.pow(2, pent[this.li] / 12), vol: 0.035, out, a: 0.004 });
    }
    // intensity layers (during waves): kick + snare + shaker
    const inten = this.mode === 'boss' || this.mode === 'nuke' ? 1 : this.intensity;
    if (inten > 0.3) {
      if (beat === 0 || beat === 4) tone(t, 0.18, { type: 'sine', f: 120, f2: 45, vol: 0.3 * inten, out });
      if (beat === 2 || beat === 6) noise(t, 0.12, { type: 'bandpass', f: 1800, q: 0.7, vol: 0.15 * inten, out });
      if (beat % 2 === 1) noise(t, 0.03, { type: 'highpass', f: 8000, vol: 0.04 * inten, out });
      if (this.mode === 'boss' && beat % 4 === 3) tone(t, spb, { type: 'sawtooth', f: root / 4, vol: 0.12, out });
    }
  },
};
export function setMusicIntensity(v) { music.intensity += (v - music.intensity) * 0.02; }
export function setMusicMode(m) { music.mode = m; }
