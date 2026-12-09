// Day director: day clock & lighting, crow waves + trickle, boss days,
// random events, dusk, the night summary flow and the next morning.
import * as THREE from 'three';
import { G, rand, randi, pick, clamp } from './ctx.js';
import { sfx, setMusicIntensity, setMusicMode } from '../core/audio.js';
import { saveState } from '../core/save.js';
import { sdk } from '../core/sdk.js';
import { ic } from '../ui/ic.js';

export class Director {
  constructor() {
    this.phase = 'day'; this.isDay = true;
    this.pending = []; this.trickleT = 14; this.duskT = 0;
    this.setupDay(true);
  }
  get dayLen() { return 240 + (G.state.perks.overtime || 0) * 20; }
  get frac() { return clamp(G.state.dayTime / this.dayLen, 0, 1); }
  setupDay(load = false) {
    const s = G.state; const d = s.day;
    const n = d < 8 ? 3 : 4;
    const times = d === 1 ? [0.12, 0.42, 0.72] : n === 3 ? [0.035, 0.36, 0.68] : [0.03, 0.27, 0.51, 0.75];
    this.waves = times.map((t, i) => ({ t, i, done: this.frac > t + 0.01 }));
    this.waveCount = n;
    this.boss = d % 5 === 0;
    G.events.scheduleDay(d, times);
    if (load) G.events.schedule = G.events.schedule.filter(e => e.t > this.frac);
    this.waveIdx = this.waves.filter(w => w.done).length;
  }
  waveSize(i) { const d = G.state.day; if (d === 1) return [3, 5, 7][i] || 6; if (d === 2) return [5, 7, 9][i] || 8; return Math.min(80, Math.round(2 + d * 2 + i * 2)); }
  startWave(w) {
    const s = G.state; const d = s.day;
    w.done = true; this.waveIdx = w.i + 1;
    const n = this.waveSize(w.i);
    const flocks = clamp(1 + Math.floor(d / 3), 1, 4);
    const base = rand(0, Math.PI * 2);
    for (let f = 0; f < flocks; f++) {
      const per = Math.ceil(n / flocks);
      const ang = base + f * (Math.PI * 2 / flocks) + rand(-0.4, 0.4);
      for (let k = 0; k < per; k++) this.pending.push({ t: f * 2.2 + k * 0.18, angle: ang });
    }
    const last = w.i === this.waveCount - 1;
    G.hud.banner(`WAVE ${w.i + 1}/${this.waveCount}`, 'wave', 2.4, `${n} crows incoming!`);
    sfx.caw(0.9, 0.5); setTimeout(() => sfx.caw(1.1, 0.4), 180);
    if (this.boss && last) {
      G.combat.later(4, () => {
        G.birds.spawn('boss', { pos: new THREE.Vector3(0, 40, -110) });
        G.hud.banner('BOSS: BARON VON BEAK', 'boss', 3, 'The tyrant of the skies has arrived!');
        sfx.bossRoar(); setMusicMode('boss');
      });
    }
  }
  update(dt) {
    const s = G.state;
    if (this.phase === 'day' && G.tutorial && G.tutorial.active) {
      // the day clock waits until the tutorial is done
      G.world.setTimeOfDay(this.frac, 0);
    } else if (this.phase === 'day') {
      s.dayTime += dt;
      const f = this.frac;
      G.world.setTimeOfDay(f, G.events.weather);
      for (const w of this.waves) if (!w.done && f >= w.t) this.startWave(w);
      // trickle between waves
      if (this.waveIdx >= 1 && f < 0.95) {
        this.trickleT -= dt;
        if (this.trickleT < 0) {
          this.trickleT = Math.max(4, rand(8, 13) - s.day * 0.3);
          const k = s.day < 4 ? 1 : randi(1, 1 + Math.floor(s.day / 6));
          const a = rand(0, 6.28);
          for (let i = 0; i < k; i++) G.birds.spawn(G.birds.pickType(s.day), { angle: a + rand(-0.3, 0.3) });
        }
      }
      G.events.tick(f);
      if (f >= 1 && !(G.birds.bossBird && G.birds.bossBird.alive)) this.dusk();
    } else if (this.phase === 'dusk') {
      this.duskT += dt;
      G.world.setTimeOfDay(1 + Math.min(this.duskT / 8, 1) * 0.04, G.events.weather);
      if (this.duskT > 6 || (this.duskT > 2.5 && G.birds.hostiles() === 0)) { this.phase = 'night'; G.menus.night(); }
    }
    // spawns
    for (let i = this.pending.length - 1; i >= 0; i--) {
      const p = this.pending[i]; p.t -= dt;
      if (p.t <= 0) { this.pending.splice(i, 1); if (this.isDay) G.birds.spawn(G.birds.pickType(s.day), { angle: p.angle + rand(-0.25, 0.25), radius: rand(95, 120) }); }
    }
    // music intensity follows the action
    const h = G.birds.hostiles();
    setMusicIntensity(this.phase === 'day' ? clamp(h / 18, 0, 1) : 0);
  }
  dusk() {
    this.phase = 'dusk'; this.isDay = false; this.duskT = 0; this.pending.length = 0;
    G.birds.leaveAll();
    G.hud.banner('SUNSET', 'night', 2.6, 'The crows are heading home...');
    sfx.night(); setMusicMode('night');
  }
  /** After the night menus: start a new day. */
  morning() {
    const s = G.state;
    s.day++; s.dayTime = 0; s.stats.days++;
    this.phase = 'day'; this.isDay = true; this.trickleT = 14;
    G.events.endAll();
    if (s.perks.dew) G.farm.waterAll(1);
    G.progress.morning();
    G.npcs.truckArrive();
    this.setupDay();
    G.world.setTimeOfDay(0, 0);
    setMusicMode('day');
    G.hud.banner(`DAY ${s.day}`, 'day', 2.8, this.boss ? `${ic('warn')} BOSS DAY ${ic('warn')}` : pick(['Rise and shine, farmer!', 'The crows are back...', 'Another beautiful day to defend!', 'Coffee time. Then crow time.']));
    sfx.fanfare();
    G.hud.refreshObjectives();
    saveState(s, true);
  }
}
