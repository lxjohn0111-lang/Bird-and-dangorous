// First-play tutorial, made for kids: almost no words.
// Five tiny goals (pick, plant, water, shoot, sell). Each shows a small pill
// with an emoji, one word, progress pips and the key to press, plus an arrow
// to the thing to use. The day clock waits until the tutorial is done.
// Afterwards, short emoji tips point at things that need doing.
import * as THREE from 'three';
import { G, rand, clamp } from './ctx.js';
import { input } from '../core/input.js';
import { sfx } from '../core/audio.js';
import { saveState } from '../core/save.js';
import { CROPS, GUNS, THROWABLES, DEFENSES } from '../data.js';
import { ic } from '../ui/ic.js';

const touch = () => input.touch;
const unlockedPlots = () => G.farm.plots.filter(p => p.r < G.farm.unlockedRows);

// key glyphs: a big keycap, the left mouse button, or the on-screen touch button
export function keyGlyph(k) {
  if (k === 'E') return touch() ? '<span class="tbtn use">USE</span>' : '<kbd class="kc">E</kbd>';
  if (k === 'click') return touch() ? '<span class="tbtn fire">FIRE</span>' : '<span class="mouse"><i></i></span>';
  if (k === 'B') return touch() ? `<span class="tbtn">${ic('cart')}</span>` : '<kbd class="kc">B</kbd>';
  return '';
}
const touchBtn = { E: 'use', click: 'fire', B: 'tshop' };

// ------------------------------------------------------------ steps
export const STEPS = [
  { id: 'pick', icon: ic('carrot'), title: 'Pick', key: 'E', stat: 'harvest', n: 3, reward: 20, target: 'ripe', mark: ic('carrot'), enter: () => ensureRipe(3) },
  { id: 'plant', icon: ic('seed'), title: 'Plant', key: 'E', stat: 'plant', n: 3, reward: 20, target: 'empty', mark: ic('seed'),
    enter: (t) => { ensureSeeds(4); if (!unlockedPlots().some(p => !p.crop)) t.complete(true); } },
  { id: 'water', icon: ic('drop'), title: 'Water', key: 'E', stat: 'water', n: 3, reward: 20, target: 'thirsty', mark: ic('drop'),
    enter: (t) => { makeThirsty(3); if (G.farm.thirstyCount() === 0) t.complete(true); } },
  { id: 'shoot', icon: ic('crow'), title: 'Shoot', key: 'click', stat: 'kill', n: 3, reward: 30, target: 'crows', mark: ic('crow'),
    enter: (t) => { t.crowT = 0; if (G.player.slot > 1) G.player.equip(0); spawnTutorialCrows(3); },
    tick: (t, dt) => {
      if (G.birds.hostiles() > 0) { t.crowT = 0; return; }
      t.crowT += dt;
      if (t.crowT > 1.5) { t.crowT = 0; spawnTutorialCrows(Math.max(1, 3 - t.prog)); }
    } },
  { id: 'sell', icon: ic('coin'), title: 'Sell', key: 'E', stat: 'sell', n: 1, reward: 30, target: 'market', mark: ic('cart'),
    enter: () => { const s = G.state; if (!CROPS.some(c => (s.produce[c.id] || 0) > 0)) s.produce.carrot = (s.produce.carrot || 0) + 3; } },
];

// ------------------------------------------------------------ step helpers
function byDistance(list) {
  const pp = G.player.pos;
  return list.slice().sort((a, b) => Math.hypot(a.x - pp.x, a.z - pp.z) - Math.hypot(b.x - pp.x, b.z - pp.z));
}
function ensureRipe(n) {
  const f = G.farm;
  let ripe = f.ripeCount();
  if (ripe >= n) return;
  const list = byDistance(unlockedPlots());
  for (const p of list) { if (ripe >= n) break; if (p.crop && !f.isRipe(p)) { p.growth = 1; f.updateStage(p); p.water = 1; ripe++; } }
  for (const p of list) { if (ripe >= n) break; if (!p.crop) { f.plant(p, 'carrot', true, 1); p.water = 1; ripe++; } }
}
function ensureSeeds(n) {
  const s = G.state;
  let tot = 0; for (const c of CROPS) tot += s.seeds[c.id] || 0;
  if (tot < n) s.seeds.carrot = (s.seeds.carrot || 0) + n - tot;
  G.hud.refreshHotbar();
}
function makeThirsty(n) {
  const f = G.farm;
  // the seeds just planted (the closest growing crops) get thirsty
  const growing = byDistance(unlockedPlots().filter(p => p.crop && p.growth < 1)).slice(0, n);
  growing.forEach(p => { p.water = 0; });
  let have = growing.length;
  for (const p of byDistance(unlockedPlots())) { if (have >= n) break; if (!p.crop) { f.plant(p, 'carrot', true, 0.1); p.water = 0; have++; } }
}
function spawnTutorialCrows(n) {
  const P = G.player;
  const fx = -Math.sin(P.yaw), fz = -Math.cos(P.yaw);
  const side = Math.random() < 0.5 ? -1 : 1;
  for (let i = 0; i < n; i++) {
    const lat = (i - (n - 1) / 2) * 5 + side * 3;
    const pos = new THREE.Vector3(P.pos.x + fx * 38 - fz * lat, rand(9, 12), P.pos.z + fz * 38 + fx * lat);
    const b = G.birds.spawn('crow', { pos });
    if (b) { b.speed *= 0.5; b.tutorial = true; b.cawT = rand(0.2, 1.2); }
  }
}

// ------------------------------------------------------------ class
export class Tutorial {
  constructor(scene) {
    const s = G.state;
    if (s.tutDone === undefined) s.tutDone = (s.tut || 0) >= 7;
    if (!(s.tutStep < STEPS.length)) s.tutStep = s.tutDone ? STEPS.length : 0;
    this.active = !s.tutDone;
    this.prog = Math.min(s.tutStepProg || 0, (STEPS[s.tutStep] || { n: 0 }).n);
    this.entered = -1; this.doneT = 0; this.early = 0;
    this.tip = null; this.tipT = 0; this.hintGap = 25; this.hintNext = {};
    this.idleT = 0; this.lastPos = new THREE.Vector3();
    // world marker: bouncing arrow + pulsing ring, drawn on top of everything
    const mat = new THREE.MeshBasicMaterial({ color: '#ffd23f', depthTest: false, depthWrite: false, transparent: true, opacity: 0.95 });
    const edge = new THREE.MeshBasicMaterial({ color: '#2b1a10', depthTest: false, depthWrite: false, transparent: true, opacity: 0.9, side: THREE.BackSide });
    this.markMat = mat;
    this.marker = new THREE.Group();
    const head = new THREE.ConeGeometry(0.42, 0.62, 20); head.rotateX(Math.PI); head.translate(0, 0.31, 0);
    const shaft = new THREE.CylinderGeometry(0.15, 0.15, 0.6, 14); shaft.translate(0, 0.9, 0);
    for (const g of [head, shaft]) {
      const m = new THREE.Mesh(g, mat); m.renderOrder = 21; this.marker.add(m);
      const o = new THREE.Mesh(g, edge); o.scale.setScalar(1.18); o.renderOrder = 20; this.marker.add(o);
    }
    this.ring = new THREE.Mesh(new THREE.RingGeometry(0.75, 0.95, 40), new THREE.MeshBasicMaterial({ color: '#ffd23f', depthTest: false, depthWrite: false, transparent: true, opacity: 0.8 }));
    this.ring.rotation.x = -Math.PI / 2; this.ring.renderOrder = 19;
    this.marker.visible = false; this.ring.visible = false;
    scene.add(this.marker); scene.add(this.ring);
    this.wp = document.getElementById('waypoint');
    this.wpLabel = this.wp.querySelector('.wl'); this.wpArrow = this.wp.querySelector('.wa');
    this._v = new THREE.Vector3(); this._v2 = new THREE.Vector3();
  }

  get step() { return STEPS[G.state.tutStep]; }

  // ------------------------------------------------------------ control
  skip() {
    const s = G.state;
    this.active = false; s.tutDone = true; s.tutStep = STEPS.length; s.tutStepProg = 0;
    this.clearUi();
    saveState(s, true);
  }
  replay() {
    const s = G.state;
    s.tutDone = false; s.tutStep = 0; s.tutStepProg = 0;
    this.active = true; this.prog = 0; this.entered = -1; this.doneT = 0; this.early = 0;
    this.tip = null;
  }
  track(stat, n = 1) {
    if (!this.active) return;
    if (this.doneT > 0) {
      // a goal just finished: credit the next one so quick players don't lose progress
      const nx = STEPS[G.state.tutStep + 1];
      if (nx && nx.stat === stat) this.early += n;
      return;
    }
    const st = this.step;
    if (!st || st.stat !== stat) return;
    this.prog = Math.min(st.n, this.prog + n);
    G.state.tutStepProg = this.prog;
    if (this.prog >= st.n) this.complete(); else { sfx.pop(); this.render(); }
  }
  complete(silent = false) {
    const st = this.step;
    this.prog = st.n;
    if (!silent) { if (st.reward) G.progress.addCoins(st.reward); sfx.buy(); sfx.coin(); }
    this.doneT = silent ? 0.01 : 1.1;
    this.render();
  }
  next() {
    const s = G.state;
    s.tutStep++; s.tutStepProg = 0; this.prog = 0;
    if (s.tutStep >= STEPS.length) return this.finish();
    this.enterStep();
    const early = this.early; this.early = 0;
    if (early && this.doneT <= 0) this.track(this.step.stat, early);
    saveState(s);
  }
  enterStep() {
    const st = this.step;
    this.entered = G.state.tutStep; this.doneT = 0; this.idleT = 0;
    if (st.enter) st.enter(this);
    this.render();
  }
  finish() {
    const s = G.state;
    this.active = false; s.tutDone = true; s.tutStepProg = 0; this.hintGap = Math.max(this.hintGap, 8);   // let the GO! banner finish first
    this.clearUi();
    G.progress.addGems(2);
    G.hud.banner('GO!', 'day', 3, `Keep the crows away until night ${ic('moon')}`);
    sfx.fanfare();
    saveState(s, true);
  }
  clearUi() {
    G.hud.goal(null);
    this.hlButton(null);
    this.marker.visible = false; this.ring.visible = false; this.wp.className = '';
    document.body.classList.remove('tutorial');
  }
  hlButton(key) {
    if (this.hlKey === key) return;
    this.hlKey = key;
    document.querySelectorAll('#touch .tb').forEach(b => b.classList.toggle('tut-hl', !!key && b.classList.contains(touchBtn[key])));
  }

  // ------------------------------------------------------------ targets
  targetOf(kind) {
    const pp = G.player.pos;
    const nearest = (list, f) => { let best = null, bd = 1e9; for (const x of list) { const p = f(x); const d = Math.hypot(p.x - pp.x, p.z - pp.z); if (d < bd) { bd = d; best = p; } } return best; };
    switch (kind) {
      case 'ripe': { const p = nearest(unlockedPlots().filter(q => G.farm.isRipe(q)), q => q.pos); return p && { pos: p, y: 0.9, ring: true }; }
      case 'empty': { const p = nearest(unlockedPlots().filter(q => !q.crop), q => q.pos); return p && { pos: p, y: 0.5, ring: true }; }
      case 'thirsty': { const p = nearest(unlockedPlots().filter(q => q.crop && q.water < 0.05 && q.growth < 1), q => q.pos); return p && { pos: p, y: 1.6, ring: true }; }
      case 'crows': { const p = nearest(G.birds.list.filter(b => b.alive && b.state !== 'dead' && b.state !== 'leave'), b => b.pos); return p && { pos: p, y: 1.1, red: true }; }
      case 'market': return { pos: G.world.stations.market.pos, y: 3.4 };
      case 'truck': return { pos: new THREE.Vector3(17.5, 0, -0.2), y: 3.4 };
    }
    return null;
  }

  // ------------------------------------------------------------ per frame
  update(dt, rdt) {
    if (this.active && G.started) this.updateTutorial(dt, rdt);
    else if (!this.active) this.updateTips(dt, rdt);
  }
  updateTutorial(dt, rdt) {
    const s = G.state, P = G.player;
    document.body.classList.add('tutorial');
    if (G.paused) { this.wp.className = ''; return; }
    if (this.entered !== s.tutStep) this.enterStep();   // first goal, a loaded save or a replay
    const st = this.step;
    if (this.doneT > 0) {
      this.doneT -= rdt;
      if (this.doneT <= 0) { this.next(); return; }
    } else if (st.tick) st.tick(this, dt);
    // show the walking keys only when someone stands still far from the goal
    const t = this.doneT > 0 ? null : this.targetOf(st.target);
    const moved = P.pos.distanceTo(this.lastPos) > 0.02; this.lastPos.copy(P.pos);
    this.idleT = moved ? 0 : this.idleT + rdt;
    const far = t && st.target !== 'crows' && Math.hypot(t.pos.x - P.pos.x, t.pos.z - P.pos.z) > 5.5;
    const showMove = !!(far && this.idleT > 2.5);
    if (showMove !== this.showMove) { this.showMove = showMove; this.render(); }
    this.hlButton(this.doneT > 0 ? null : st.key);
    this.showTarget(t, st);
  }
  render() {
    const st = this.step; if (!st) return;
    const done = this.doneT > 0;
    G.hud.goal({
      icon: done ? ic('check') : st.icon, title: st.title, done,
      pips: Array.from({ length: st.n }, (_, i) => i < this.prog),
      pipIcon: st.icon,
      key: done ? `<b class="g-plus">+${st.reward} ${ic('coin')}</b>` : keyGlyph(st.key),
      move: this.showMove,
    });
  }

  showTarget(t, st) {
    if (!t || G.mode !== 'fp') { this.marker.visible = false; this.ring.visible = false; this.wp.className = ''; return; }
    const cam = G.camera, time = performance.now() / 1000;
    const bob = Math.sin(time * 5) * 0.18;
    const dist = Math.hypot(t.pos.x - G.player.pos.x, t.pos.z - G.player.pos.z);
    this.marker.visible = true;
    this.marker.position.set(t.pos.x, (t.pos.y || 0) + t.y + 0.25 + bob, t.pos.z);
    this.marker.rotation.y = time * 2;
    this.marker.scale.setScalar(clamp(dist / 12, 0.45, 2.6));
    this.markMat.color.set(t.red ? '#ff5a4a' : '#ffd23f');
    this.ring.visible = !!t.ring;
    if (t.ring) { this.ring.position.set(t.pos.x, 0.2, t.pos.z); this.ring.scale.setScalar(1 + (time * 1.5 % 1) * 0.5); this.ring.material.opacity = 0.9 - (time * 1.5 % 1) * 0.6; }
    // screen-space waypoint: on the target when visible, at the screen edge when not
    const top = (t.pos.y || 0) + t.y + 0.35 + 1.25 * this.marker.scale.x;
    const v = this._v.set(t.pos.x, top, t.pos.z).applyMatrix4(cam.matrixWorldInverse);
    const W = innerWidth, H = innerHeight;
    let x = 0, y = 0, on = false, ang = 90;
    if (v.z < -0.1) {
      const p = v.clone().applyMatrix4(cam.projectionMatrix);
      x = p.x; y = p.y; on = Math.abs(x) < 0.9 && Math.abs(y) < 0.86;
    }
    if (!on) {
      // the arrow tip is out of view but the target itself may not be (looking down at a plot)
      const b = this._v2.set(t.pos.x, (t.pos.y || 0) + 0.3, t.pos.z).applyMatrix4(cam.matrixWorldInverse);
      if (b.z < -0.1) { const p = b.applyMatrix4(cam.projectionMatrix); if (Math.abs(p.x) < 0.9 && Math.abs(p.y) < 0.8) { x = p.x; y = Math.min(0.8, p.y + 0.12); on = true; } }
    }
    if (!on) {
      let dx = v.x, dy = v.y;
      if (v.z >= -0.1) { dx = v.x >= 0 ? 1 : -1; dy = 0; }        // behind: point left/right to turn
      const k = Math.max(Math.abs(dx) / 0.86, Math.abs(dy) / 0.72) || 1;
      x = dx / k; y = Math.min(dy / k, 0.55);
      ang = Math.atan2(-y, x) * 180 / Math.PI;
    }
    const sx = (x + 1) / 2 * W;
    // keep the arrow and label below the goal pill
    const gr = G.hud && G.hud.e.goal && G.hud.e.goal.getBoundingClientRect();
    const gb = gr && gr.height ? gr.bottom : 0;
    const sy = Math.max((1 - y) / 2 * H, on ? Math.max(H * 0.24 + 38, gb + 52) : Math.max(H * 0.24, gb + 28));
    this.wp.className = 'show' + (on ? ' on' : ' off') + (t.red ? ' red' : '');
    this.wp.style.transform = `translate(${sx.toFixed(1)}px, ${sy.toFixed(1)}px)`;
    this.wpArrow.style.transform = `rotate(${ang.toFixed(1)}deg)`;
    // label: just the emoji (+ metres when far), or the key to press when close enough
    const close = on && dist < 6.5 && st && st.key === 'E' && !touch();   // on touch the USE button glows instead
    // the "E" prompt under the crosshair already says it: don't stack a second label on top of it
    const pr = G.hud && G.hud.e.prompt;
    const overPrompt = on && pr && pr.classList.contains('show') && Math.abs(sx - W / 2) < 150 && Math.abs(sy - 18 - (H / 2 + (touch() ? 62 : 90))) < 70;
    const html = overPrompt ? '' : close ? keyGlyph('E') : `${st && st.mark ? st.mark : ''}${dist > 8 ? ` ${Math.round(dist)}m` : ''}`;
    this.wp.classList.toggle('empty', !html);
    if (this.wpHtml !== html) { this.wpHtml = html; this.wpLabel.innerHTML = html; }
  }

  // ------------------------------------------------------------ tips after the tutorial
  updateTips(dt, rdt) {
    const s = G.state;
    if (this.tip) {
      this.tipT -= rdt;
      if (this.tip.target && !G.paused) this.showTarget(this.targetOf(this.tip.target), this.tip); else this.showTarget(null);
      if (this.tipT <= 0 || (this.tip.until && this.tip.until())) { this.tip = null; G.hud.goal(null); this.showTarget(null); this.hlButton(null); }
      return;
    }
    if (G.paused || !G.started || G.mode !== 'fp' || s.day > 5 || !G.director || G.director.phase !== 'day') return;
    this.hintGap -= dt;
    if (this.hintGap > 0) return;
    const f = G.farm;
    const produce = CROPS.reduce((a, c) => a + (s.produce[c.id] || 0), 0);
    const empty = unlockedPlots().filter(p => !p.crop).length;
    const t = G.time;
    const orderNeed = s.truck && G.npcs && G.npcs.truckState === 'parked' && Object.keys(s.truck.items).some(id => (s.produce[id] || 0) > 0 && (s.truck.delivered[id] || 0) < s.truck.items[id]);
    const cheapest = [...GUNS, ...THROWABLES, ...DEFENSES].filter(i => i.lvl <= s.level && i.price > 0 && !(i.group === 'gun' && s.owned[i.id])).reduce((a, i) => Math.min(a, i.price), 1e9);
    const TIPS = [
      { id: 'thirsty', ok: () => f.thirstyCount() >= 2, icon: ic('drop'), title: 'Water', key: 'E', mark: ic('drop'), cd: 35, until: () => f.thirstyCount() === 0, target: 'thirsty' },
      { id: 'ripe', ok: () => f.ripeCount() >= 3, icon: ic('carrot'), title: 'Pick', key: 'E', mark: ic('carrot'), cd: 40, until: () => f.ripeCount() === 0, target: 'ripe' },
      { id: 'plant', ok: () => empty >= 4 && G.player.seedFor(false), icon: ic('seed'), title: 'Plant', key: 'E', mark: ic('seed'), cd: 50, until: () => unlockedPlots().every(p => p.crop), target: 'empty' },
      { id: 'order', ok: () => orderNeed, icon: ic('truck'), title: 'Gus', key: 'E', mark: ic('truck'), cd: 80, target: 'truck' },
      { id: 'sell', ok: () => produce >= 10, icon: ic('coin'), title: 'Sell', key: 'E', mark: ic('cart'), cd: 70, until: () => CROPS.every(c => !(s.produce[c.id] > 0)), target: 'market' },
      { id: 'shop', ok: () => s.coins >= cheapest && cheapest < 1e9, icon: ic('cart'), title: 'Shop', key: 'B', cd: 120 },
    ];
    for (const tip of TIPS) {
      if ((this.hintNext[tip.id] || 0) > t) continue;
      if (!tip.ok()) continue;
      this.hintNext[tip.id] = t + tip.cd;
      this.hintGap = 18;
      this.tip = tip; this.tipT = 7;
      G.hud.goal({ icon: tip.icon, title: tip.title, key: keyGlyph(tip.key), tip: true });
      this.hlButton(tip.key);
      sfx.click();
      return;
    }
    this.hintGap = 3;
  }
}
