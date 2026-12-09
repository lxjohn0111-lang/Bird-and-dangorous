// CrazyGames SDK v3 wrapper with graceful fallback (local dev / blocked SDK).
// Docs: https://docs.crazygames.com/sdk/html5-v3/intro
const SDK_URL = 'https://sdk.crazygames.com/crazygames-sdk-v3.js';

function loadScript(src, timeout) {
  return new Promise((resolve, reject) => {
    if (window.CrazyGames && window.CrazyGames.SDK) return resolve();
    const s = document.createElement('script');
    s.src = src; s.async = true;
    const t = setTimeout(() => reject(new Error('sdk load timeout')), timeout);
    s.onload = () => { clearTimeout(t); resolve(); };
    s.onerror = () => { clearTimeout(t); reject(new Error('sdk load failed')); };
    document.head.appendChild(s);
  });
}
function withTimeout(p, ms) { return Promise.race([p, new Promise((_, rej) => setTimeout(() => rej(new Error('timeout')), ms))]); }

const listeners = { adStart: [], adEnd: [], mute: [] };

export const sdk = {
  inst: null,
  env: 'none',          // 'crazygames' | 'local' | 'disabled' | 'none'
  ready: false,
  playing: false,
  adPlaying: false,
  lastMidgame: -1e12,
  muted: false,

  async init() {
    try {
      await loadScript(SDK_URL, 5000);
      const S = window.CrazyGames && window.CrazyGames.SDK;
      if (!S) throw new Error('no sdk object');
      await withTimeout(S.init(), 15000);   // init also preloads the player's saved data
      this.inst = S;
      this.env = S.environment || 'crazygames';
      this.ready = true;
      try {
        const st = S.game && S.game.settings;
        if (st && st.muteAudio) this.setMuted(true);
        if (S.game && S.game.addSettingsChangeListener) {
          S.game.addSettingsChangeListener((ns) => { if (ns && 'muteAudio' in ns) this.setMuted(!!ns.muteAudio); });
        }
      } catch (e) { /* optional */ }
    } catch (e) {
      console.info('[KaboomAcres] CrazyGames SDK not available, running standalone:', e.message);
      this.env = 'none';
    }
    return this.ready;
  },

  on(ev, fn) { listeners[ev] && listeners[ev].push(fn); },
  emit(ev, ...a) { (listeners[ev] || []).forEach(f => { try { f(...a); } catch (e) { console.error(e); } }); },
  setMuted(m) { this.muted = m; this.emit('mute', m); },

  call(path, ...args) {
    try {
      let o = this.inst; const parts = path.split('.');
      for (let i = 0; i < parts.length - 1; i++) { o = o && o[parts[i]]; }
      const fn = o && o[parts[parts.length - 1]];
      if (typeof fn === 'function') return fn.apply(o, args);
    } catch (e) { console.warn('[sdk]', path, e); }
    return undefined;
  },
  loadingStart() { this.call('game.loadingStart'); },
  loadingStop() { this.call('game.loadingStop'); },
  gameplayStart() { if (this.playing || this.adPlaying) return; this.playing = true; this.call('game.gameplayStart'); },
  gameplayStop() { if (!this.playing) return; this.playing = false; this.call('game.gameplayStop'); },
  happytime() { this.call('game.happytime'); },

  _ad(type) {
    return new Promise((resolve) => {
      if (!this.inst || !this.inst.ad || this.env === 'disabled') {
        // Standalone dev build: simulate rewarded ads so features are testable.
        if (type === 'rewarded' && this.env === 'none') { setTimeout(() => resolve(true), 400); return; }
        resolve(false); return;
      }
      let done = false;
      const finish = (ok) => {
        if (done) return; done = true;
        if (this.adPlaying) { this.adPlaying = false; this.emit('adEnd'); }
        resolve(ok);
      };
      const wasPlaying = this.playing;
      try {
        this.inst.ad.requestAd(type, {
          adStarted: () => { this.adPlaying = true; if (wasPlaying) this.gameplayStop(); this.emit('adStart'); },
          adFinished: () => finish(true),
          adError: () => finish(false),
        });
      } catch (e) { finish(false); }
      setTimeout(() => finish(false), 90000);
    });
  },
  /** Midgame ads at natural breaks, at most every 3 minutes. */
  async midgame() {
    const now = Date.now();
    if (now - this.lastMidgame < 180000) return false;
    this.lastMidgame = now;
    return this._ad('midgame');
  },
  rewarded() { return this._ad('rewarded'); },

  // ---------------- data: the CrazyGames Data module (same API as localStorage).
  // The SDK syncs it to the cloud for logged-in players and keeps guests' data
  // locally, so on CrazyGames we never touch localStorage ourselves. Plain
  // localStorage is only used when the SDK is not there (local dev, other hosts).
  get hasData() { return !!(this.inst && this.inst.data && this.env !== 'disabled'); },
  getItem(key) {
    if (this.hasData) {
      try {
        const v = this.inst.data.getItem(key);
        if (v !== null && v !== undefined) return v;
        // one-time migration: a save made before the Data module was available
        let old = null; try { old = localStorage.getItem(key); } catch (e) { /* no storage */ }
        if (old) { this.inst.data.setItem(key, old); console.info('[KaboomAcres] moved local save into the CrazyGames data module'); }
        return old;
      } catch (e) { console.warn('[sdk] data.getItem', e); }
    }
    try { return localStorage.getItem(key); } catch (e) { return null; }
  },
  setItem(key, val) {
    if (this.hasData) { try { this.inst.data.setItem(key, val); return; } catch (e) { console.warn('[sdk] data.setItem', e); } }
    try { localStorage.setItem(key, val); } catch (e) { /* ignore */ }
  },
  removeItem(key) {
    if (this.hasData) { try { this.inst.data.removeItem(key); } catch (e) { /* ignore */ } }
    try { localStorage.removeItem(key); } catch (e) { /* ignore */ }
  },
};
