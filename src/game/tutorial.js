// Interactive first-play tutorial + contextual tips.
// The day clock is frozen while the tutorial runs: each step shows a coach
// card, a waypoint to the thing to interact with (screen-edge arrow when it is
// off-screen, a bouncing 3D arrow in the world) and highlights the hotbar slot
// to pick. After the tutorial, short tips nudge new players for a few days.
import * as THREE from 'three';
import { G, rand, clamp, fmt } from './ctx.js';
import { input } from '../core/input.js';
import { sfx } from '../core/audio.js';
import { saveState } from '../core/save.js';
import { CROP, CROPS, GUNS, THROWABLES, DEFENSES } from '../data.js';
import { FIELD } from './world.js';

const touch = () => input.touch;
const kb = (k) => `<kbd>${k}</kbd>`;
export const K = {
  move: () => (touch() ? 'the <b>left stick</b>' : `${kb('W')}${kb('A')}${kb('S')}${kb('D')}`),
  look: () => (touch() ? '<b>drag on the right side</b>' : 'the <b>mouse</b>'),
  use: () => (touch() ? '<b>USE</b>' : kb('E')),
  fire: () => (touch() ? 'tap <b>FIRE</b>' : '<b>left-click</b>'),
  hold: () => (touch() ? '<b>hold FIRE</b>' : '<b>hold the left mouse button</b>'),
  slot: (n) => (touch() ? `tap slot <b>${n}</b>` : `press ${kb(n)}`),
  shop: () => (touch() ? 'Tap <b>🛒</b>' : `Press ${kb('B')}`),
  aim: () => (touch() ? 'tap <b>AIM</b>' : '<b>hold right-click</b>'),
  reload: () => (touch() ? 'It reloads by itself' : `Press ${kb('R')} to reload`),
  pause: () => (touch() ? 'II' : 'ESC'),
};

const cap = (h) => h.replace(/^((?:<[^>]+>)?)([a-z])/, (m, t, c) => t + c.toUpperCase());
const fieldCenter = () => new THREE.Vector3(0, 0, FIELD.zSouth - (G.farm.unlockedRows - 1) * FIELD.step / 2);
const unlockedPlots = () => G.farm.plots.filter(p => p.r < G.farm.unlockedRows);

// ------------------------------------------------------------ steps
export const STEPS = [
  {
    id: 'move', icon: '👋', title: 'Welcome to Kaboom Acres!',
    text: () => `This is your farm. Walk with ${K.move()} and look around with ${K.look()}.`,
    n: 2, reward: 10,
    prog: (t) => (t.walked > 4 ? 1 : 0) + (t.looked > 1.4 ? 1 : 0),
    checks: (t) => [['Walk', t.walked > 4], ['Look around', t.looked > 1.4]],
  },
  {
    id: 'harvest', icon: '🥕', title: 'Harvest ripe crops',
    text: () => `Sparkling carrots are ripe! Walk up to one, look at it and press ${K.use()} to pick it.`,
    stat: 'harvest', n: 3, reward: 20, target: 'ripe',
    enter: () => ensureRipe(3),
  },
  {
    id: 'plant', icon: '🌱', title: 'Plant new seeds',
    text: () => `Take out your seed bag (${K.slot(4)}), then ${K.fire()} on empty soil to plant.`,
    stat: 'plant', n: 3, reward: 20, target: 'empty', slot: 3,
    enter: (t) => { ensureSeeds(4); if (!unlockedPlots().some(p => !p.crop)) t.complete(true); },
    hint: () => (G.player.slot !== 3 ? `First ${K.slot(4)} to hold your seed bag` : null),
  },
  {
    id: 'water', icon: '💧', title: 'Water your crops',
    text: () => `Crops with a 💧 bubble are thirsty and stop growing. Take the watering can (${K.slot(3)}) and ${K.hold()} while looking at them.`,
    stat: 'water', n: 3, reward: 20, target: 'thirsty', slot: 2,
    enter: (t) => { makeThirsty(4); G.player.water = 1; if (G.farm.thirstyCount() === 0) t.complete(true); },
    hint: () => (G.player.slot !== 2 ? `First ${K.slot(3)} to hold the watering can`
      : G.player.water < 0.02 ? 'Your can is empty! Walk to the blue <b>water pump</b> to refill it' : null),
    altTarget: () => (G.player.slot === 2 && G.player.water < 0.02 ? 'pump' : null),
  },
  {
    id: 'shoot', icon: '🐦', title: 'Crows incoming!',
    text: () => `Crows want to eat your crops! Take Old Betsy (${K.slot(1)}), put the crosshair on a crow and ${K.fire()}. Follow the arrow to find them.`,
    stat: 'kill', n: 3, reward: 30, target: 'crows', slot: 0,
    enter: (t) => { t.crowT = 0; spawnTutorialCrows(3); },
    tick: (t, dt) => {
      if (G.birds.hostiles() > 0) { t.crowT = 0; return; }
      t.crowT += dt;
      if (t.crowT > 1.5) { t.crowT = 0; spawnTutorialCrows(Math.max(1, 3 - t.prog)); }
    },
    hint: () => {
      if (G.player.slot !== 0) return `First ${K.slot(1)} to hold Old Betsy`;
      const g = G.player.currentGun();
      if (g && (G.player.ammo[g.id] ?? 1) <= 0) return K.reload();
      return `Tip: ${K.aim()} for a steadier shot`;
    },
  },
  {
    id: 'market', icon: '🛒', title: 'Sell your harvest',
    text: () => `Crops are worth coins! Follow the arrow to <b>Dottie's Market</b> and press ${K.use()} at her stall.`,
    stat: 'market', n: 1, reward: 0, target: 'market',
    enter: () => { const s = G.state; if (!CROPS.some(c => (s.produce[c.id] || 0) > 0)) s.produce.carrot = (s.produce.carrot || 0) + 3; },
  },
  {
    id: 'sell', icon: '🪙', title: 'Cash in!',
    text: () => `Click <b>SELL EVERYTHING</b> to turn your crops into coins. (Walk back to Dottie's stall and press ${K.use()} if you closed it.)`,
    stat: 'sell', n: 1, reward: 20, target: 'market', menu: 'market',
    menuTip: '👉 Click <b>SELL EVERYTHING</b> to turn your crops into coins!',
    enter: () => { const s = G.state; if (!CROPS.some(c => (s.produce[c.id] || 0) > 0)) s.produce.carrot = (s.produce.carrot || 0) + 3; },
  },
  {
    id: 'build', icon: '🧑‍🌾', title: 'Place a defense',
    text: () => `Defenses guard your crops while you're busy. Take your scarecrow (${K.slot(7)}) and ${K.fire()} on the field to place it.`,
    stat: 'place', n: 1, reward: 30, target: 'field', slot: 6,
    enter: () => { const s = G.state; if (!DEFENSES.some(d => (s.defInv[d.id] || 0) > 0)) s.defInv.scarecrow = 1; G.hud.refreshHotbar(); },
    hint: () => (G.player.slot !== 6 ? `First ${K.slot(7)} to hold your scarecrow`
      : G.defenses && G.defenses.ghost && !G.defenses.ghostValid && G.defenses.reason ? `Can't go there: ${G.defenses.reason}. Look at open ground.` : 'The see-through scarecrow shows where it will go'),
  },
  {
    id: 'shop', icon: '🔫', title: 'Gear up at the Armory',
    text: () => `${K.shop()} anywhere to open the Armory shop. Pick something and buy it. The <b>Pea Shooter</b> is free!`,
    stat: 'buy', n: 1, reward: 30, menu: 'shop',
    menuTip: '👉 Pick an item on the left, then click <b>BUY</b>. The Pea Shooter is free!',
    enter: () => { if (G.state.coins < 70) G.progress.addCoins(70 - G.state.coins); },
  },
  {
    id: 'ready', icon: '🌅', title: 'You\'re ready, farmer!',
    text: () => `Crows attack in <b>waves</b> until sunset. Keep crops watered, sell your harvest, fill <b>Gus's truck orders</b> 🚚 for big rewards and level up for bigger weapons. Press ${K.use()} to start the day!`,
    n: 1, reward: 50, final: true,
  },
];

// ------------------------------------------------------------ step helpers
function ensureRipe(n) {
  const f = G.farm;
  let ripe = f.ripeCount();
  if (ripe >= n) return;
  const pp = G.player.pos;
  const list = unlockedPlots().slice().sort((a, b) => Math.hypot(a.x - pp.x, a.z - pp.z) - Math.hypot(b.x - pp.x, b.z - pp.z));
  for (const p of list) {
    if (ripe >= n) break;
    if (p.crop && !f.isRipe(p)) { p.growth = 1; f.updateStage(p); p.water = 1; ripe++; }
  }
  for (const p of list) {
    if (ripe >= n) break;
    if (!p.crop) { f.plant(p, 'carrot', true, 1); p.water = 1; ripe++; }
  }
}
function ensureSeeds(n) {
  const s = G.state;
  let tot = 0; for (const c of CROPS) tot += s.seeds[c.id] || 0;
  if (tot < n) s.seeds.carrot = (s.seeds.carrot || 0) + n - tot;
  if (!(s.seeds[s.seedSel] > 0)) s.seedSel = CROPS.find(c => (s.seeds[c.id] || 0) > 0).id;
  G.player.refreshVM(); G.hud.refreshHotbar();
}
function makeThirsty(n) {
  const f = G.farm;
  const growing = unlockedPlots().filter(p => p.crop && p.growth < 1);
  for (const p of growing) p.water = 0;
  let have = growing.length;
  if (have < n) for (const p of unlockedPlots()) { if (have >= n) break; if (!p.crop) { f.plant(p, 'carrot', true, 0.1); p.water = 0; have++; } }
  f.refreshSoil();
}
function spawnTutorialCrows(n) {
  const P = G.player;
  const fx = -Math.sin(P.yaw), fz = -Math.cos(P.yaw);
  const side = rand(-1, 1) < 0 ? -1 : 1;
  for (let i = 0; i < n; i++) {
    const lat = (i - (n - 1) / 2) * 5 + side * 4;
    const pos = new THREE.Vector3(P.pos.x + fx * 42 - fz * lat, rand(11, 15), P.pos.z + fz * 42 + fx * lat);
    const b = G.birds.spawn('crow', { pos });
    if (b) { b.speed *= 0.6; b.tutorial = true; b.cawT = rand(0.2, 1.2); }
  }
}

// ------------------------------------------------------------ class
export class Tutorial {
  constructor(scene) {
    const s = G.state;
    if (s.tutDone === undefined) s.tutDone = (s.tut || 0) >= 7;
    if (s.tutStep === undefined) s.tutStep = 0;
    this.active = !s.tutDone;
    this.prog = s.tutStepProg || 0;
    this.entered = -1;
    this.doneT = 0; this.walked = 0; this.looked = 0; this.lastPos = null; this.lastYaw = null;
    this.menuDone = null;
    this.tip = null; this.tipT = 0; this.hintGap = 30; this.hintNext = {};
    // world marker: bouncing arrow + pulsing ring, drawn on top of everything
    const mat = new THREE.MeshBasicMaterial({ color: '#ffd23f', depthTest: false, depthWrite: false, transparent: true, opacity: 0.95 });
    const edge = new THREE.MeshBasicMaterial({ color: '#2b1a10', depthTest: false, depthWrite: false, transparent: true, opacity: 0.9, side: THREE.BackSide });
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
    this._v = new THREE.Vector3();
  }

  get step() { return STEPS[G.state.tutStep]; }

  // ------------------------------------------------------------ control
  skip() {
    const s = G.state;
    this.active = false; s.tutDone = true; s.tutStep = STEPS.length; s.tutStepProg = 0;
    this.clearUi();
    G.hud.toast('Tutorial skipped. You can replay it from the pause menu.', 'sel');
    saveState(s, true);
  }
  replay() {
    const s = G.state;
    s.tutDone = false; s.tutStep = 0; s.tutStepProg = 0;
    this.active = true; this.prog = 0; this.entered = -1; this.doneT = 0; this.walked = 0; this.looked = 0;
  }
  track(stat, n = 1) {
    if (!this.active) return;
    if (this.doneT > 0) {
      // a step just finished: credit the next one so quick players don't lose progress
      const nx = STEPS[G.state.tutStep + 1];
      if (nx && nx.stat === stat) this.early = (this.early || 0) + n;
      return;
    }
    const st = this.step;
    if (!st || st.stat !== stat) return;
    this.prog = Math.min(st.n, this.prog + n);
    G.state.tutStepProg = this.prog;
    if (this.prog >= st.n) this.complete();
    this.render(true);
  }
  complete(silent = false) {
    const s = G.state; const st = this.step;
    this.prog = st.n;
    if (!silent) {
      if (st.reward) G.progress.addCoins(st.reward);
      sfx.buy(); sfx.coin();
    }
    const nx = STEPS[s.tutStep + 1];
    const openMenu = G.menus && (G.menus.cur || G.menus.opening);
    if (openMenu && nx && nx.menu === openMenu) { this.next(); return; }   // opened the market: straight on to "sell" inside it
    this.doneT = silent ? 0.01 : 1.3;
    if (G.menus && G.menus.cur) this.menuDone = G.menus.cur;
    this.render(true);
  }
  next() {
    const s = G.state;
    s.tutStep++; s.tutStepProg = 0; this.prog = 0;
    if (s.tutStep >= STEPS.length) return this.finish();
    this.enterStep();
    const early = this.early || 0; this.early = 0;
    if (early && this.doneT <= 0) this.track(this.step.stat, early);
    saveState(s);
  }
  enterStep() {
    const st = this.step;
    this.entered = G.state.tutStep; this.doneT = 0; this.stepStart = performance.now();
    if (G.menus && !G.menus.cur) this.menuDone = null;
    if (st.enter) st.enter(this);
    this.render(true);
  }
  finish() {
    const s = G.state;
    this.active = false; s.tutDone = true; s.tutStepProg = 0;
    this.clearUi();
    G.progress.addGems(2);
    G.hud.banner(`DAY ${s.day}`, 'day', 3.2, 'The crows are coming. Protect the farm!');
    sfx.fanfare();
    saveState(s, true);
  }
  clearUi() {
    G.hud.coach(null);
    this.setSlot(-1);
    this.marker.visible = false; this.ring.visible = false; this.wp.className = '';
    document.body.classList.remove('tutorial');
  }
  setSlot(i) {
    if (this.hlSlot === i) return;
    this.hlSlot = i;
    G.hud.slots.forEach((d, k) => { d.classList.toggle('tut-hl', k === i); if (k === i) d.dataset.tip = touch() ? 'TAP HERE' : `PRESS ${k + 1}`; });
  }

  // ------------------------------------------------------------ menus
  /** Called by menus after they render, to add a pointer to the button to press. */
  decorateMenu(name, root) {
    if (!this.active) return;
    const st = this.step; if (!st) return;
    let tip = null;
    if (name !== 'shop' && name !== 'market') return;
    if (this.doneT > 0 || this.menuDone === name) tip = `✔ Done! Close this menu (${input.touch ? '✕' : `${kb('ESC')} or ✕`}) to continue.`;
    else if (st.menu === name) tip = st.menuTip;
    if (!tip) return;
    const box = root.querySelector('.menu'); if (!box) return;
    const d = document.createElement('div'); d.className = 'tut-menu'; d.innerHTML = tip;
    box.insertBefore(d, box.firstChild.nextSibling);
    if (st.menu === name && this.doneT <= 0) {
      const btn = name === 'market' ? root.querySelector('[data-act="sellall"]') : root.querySelector('.big.buy[data-act="buy"]');
      if (btn) btn.classList.add('tut-pulse');
      if (name === 'shop' && !btn) {
        const free = root.querySelector('.card[data-v="peashooter"]');
        if (free) free.classList.add('tut-pulse');
      }
    }
  }

  // ------------------------------------------------------------ targets
  targetOf(kind) {
    const pp = G.player.pos;
    const nearest = (list, f) => { let best = null, bd = 1e9; for (const x of list) { const p = f(x); const d = Math.hypot(p.x - pp.x, p.z - pp.z); if (d < bd) { bd = d; best = p; } } return best; };
    switch (kind) {
      case 'ripe': { const p = nearest(unlockedPlots().filter(q => G.farm.isRipe(q)), q => q.pos); return p && { pos: p, label: 'Ripe carrot', y: 0.9, ring: true }; }
      case 'empty': { const p = nearest(unlockedPlots().filter(q => !q.crop), q => q.pos); return p && { pos: p, label: 'Empty soil', y: 0.5, ring: true }; }
      case 'thirsty': { const p = nearest(unlockedPlots().filter(q => q.crop && q.water < 0.05 && q.growth < 1), q => q.pos); return p && { pos: p, label: 'Thirsty crop', y: 1.6, ring: true }; }
      case 'crows': { const p = nearest(G.birds.list.filter(b => b.alive && b.state !== 'dead' && b.state !== 'leave'), b => b.pos); return p && { pos: p, label: 'Crow!', y: 1.1, red: true }; }
      case 'market': return { pos: G.world.stations.market.pos, label: 'Dottie\'s Market', y: 3.4 };
      case 'pump': return { pos: G.world.stations.pump.pos, label: 'Water pump', y: 2.6 };
      case 'armory': return { pos: G.world.stations.armory.pos, label: 'Armory', y: 3.6 };
      case 'truck': return { pos: new THREE.Vector3(17.5, 0, -0.2), label: 'Gus\'s truck', y: 3.4 };
      case 'field': return { pos: fieldCenter(), label: 'Your field', y: 1.2, ring: true };
    }
    return null;
  }

  // ------------------------------------------------------------ per frame
  update(dt, rdt) {
    const s = G.state;
    if (this.active && G.started) this.updateTutorial(dt, rdt);
    else if (!this.active) this.updateTips(dt, rdt);
  }
  updateTutorial(dt, rdt) {
    const s = G.state, P = G.player;
    document.body.classList.add('tutorial');
    if (G.paused) { this.wp.className = ''; return; }
    if (this.entered !== s.tutStep) this.enterStep();   // first step, a loaded save or a replay
    const st = this.step;
    const stepT = (performance.now() - this.stepStart) / 1000;
    if (!G.menus.cur) this.menuDone = null;
    if (this.doneT > 0) {
      this.doneT -= rdt;
      if (this.doneT <= 0) { this.next(); return; }
    } else {
      // movement/look progress
      if (st.id === 'move') {
        if (this.lastPos) this.walked += Math.hypot(P.pos.x - this.lastPos.x, P.pos.z - this.lastPos.z);
        if (this.lastYaw !== null) this.looked += Math.abs(P.yaw - this.lastYaw) + Math.abs(P.pitch - this.lastPitch) * 0.5;
        const pr = st.prog(this);
        if (pr !== this.prog) { this.prog = pr; this.render(true); if (pr >= st.n) this.complete(); }
      }
      if (st.final && stepT > 0.6 && !G.menus.cur && (input.hit('KeyE') || input.hit('Enter') || input.hit('Space') || stepT > 25)) this.complete();
      if (st.tick) st.tick(this, dt);
    }
    this.lastPos = P.pos.clone(); this.lastYaw = P.yaw; this.lastPitch = P.pitch;
    // dynamic hint line
    this.hintT = (this.hintT || 0) - rdt;
    if (this.hintT <= 0) { this.hintT = 0.25; this.render(false); }
    // highlight & waypoint
    const want = st.slot === undefined || this.doneT > 0 || P.slot === st.slot ? -1 : st.slot;
    this.setSlot(want);
    const kind = this.doneT > 0 ? null : (st.altTarget && st.altTarget()) || st.target;
    this.showTarget(kind ? this.targetOf(kind) : null, rdt);
  }
  render(force) {
    const st = this.step; if (!st) return;
    const hint = this.doneT > 0 ? null : st.hint ? st.hint() : null;
    const key = `${G.state.tutStep}|${this.prog}|${this.doneT > 0}|${hint}|${input.touch}`;
    if (!force && key === this.lastKey) return;
    this.lastKey = key;
    G.hud.coach({
      icon: this.doneT > 0 ? '✔' : st.icon, title: this.doneT > 0 ? 'Nice!' + (st.reward ? ` +${st.reward} 🪙` : '') : st.title,
      text: st.text(), hint, done: this.doneT > 0,
      step: `STEP ${G.state.tutStep + 1}/${STEPS.length}`,
      prog: st.n > 1 && !st.checks ? [this.prog, st.n] : null,
      checks: st.checks ? st.checks(this) : null,
      foot: st.final ? '' : `Stuck? Pause (${K.pause()}) to skip the tutorial`,
    });
  }

  showTarget(t, rdt) {
    if (!t || G.mode !== 'fp') { this.marker.visible = false; this.ring.visible = false; this.wp.className = ''; return; }
    const cam = G.camera, time = performance.now() / 1000;
    const bob = Math.sin(time * 5) * 0.18;
    this.marker.visible = true;
    this.marker.position.set(t.pos.x, (t.pos.y || 0) + t.y + 0.25 + bob, t.pos.z);
    this.marker.rotation.y = time * 2;
    const dist = Math.hypot(t.pos.x - G.player.pos.x, t.pos.z - G.player.pos.z);
    this.marker.scale.setScalar(clamp(dist / 14, 0.7, 2.6));
    this.ring.visible = !!t.ring;
    if (t.ring) { this.ring.position.set(t.pos.x, 0.2, t.pos.z); this.ring.scale.setScalar(1 + (time * 1.5 % 1) * 0.5); this.ring.material.opacity = 0.9 - (time * 1.5 % 1) * 0.6; }
    for (const m of this.marker.children) if (m.material.depthTest === false && m.material.side !== THREE.BackSide) m.material.color.set(t.red ? '#ff5a4a' : '#ffd23f');
    // screen-space waypoint
    const top = (t.pos.y || 0) + t.y + 0.35 + 1.25 * this.marker.scale.x;   // just above the 3D arrow
    const v = this._v.set(t.pos.x, top, t.pos.z).applyMatrix4(cam.matrixWorldInverse);
    const W = innerWidth, H = innerHeight;
    let x, y, on = false, ang = 90;
    if (v.z < -0.1) {
      const p = v.clone().applyMatrix4(cam.projectionMatrix);
      x = p.x; y = p.y;
      on = Math.abs(x) < 0.9 && Math.abs(y) < 0.86;
    }
    if (!on) {
      // arrow tip is out of view but the target itself may not be (looking down at a plot)
      const b = this._v2 || (this._v2 = new THREE.Vector3());
      b.set(t.pos.x, (t.pos.y || 0) + 0.3, t.pos.z).applyMatrix4(cam.matrixWorldInverse);
      if (b.z < -0.1) { const p = b.applyMatrix4(cam.projectionMatrix); if (Math.abs(p.x) < 0.9 && Math.abs(p.y) < 0.8) { x = p.x; y = Math.min(0.8, p.y + 0.12); on = true; } }
    }
    if (!on) {
      let dx = v.x, dy = v.y;
      if (v.z >= -0.1) { dx = v.x >= 0 ? 1 : -1; dy = 0; }        // behind: point left/right to turn
      const k = Math.max(Math.abs(dx) / 0.86, Math.abs(dy) / 0.72) || 1;
      x = dx / k; y = Math.min(dy / k, 0.55);
      ang = Math.atan2(-y, x) * 180 / Math.PI;
    }
    const sx = (x + 1) / 2 * W; let sy = Math.max((1 - y) / 2 * H, H * 0.2 + (on ? 38 : 0));
    if (!on) {
      if (!this.cardT || time - this.cardT > 0.25) { this.cardT = time; const c = G.hud.e.coach; this.card = c.classList.contains('show') ? c.getBoundingClientRect() : null; }
      const r = this.card;
      if (r && sx < r.right + 40 && sx > r.left - 40 && sy < r.bottom + 50) sy = r.bottom + 50;
    }
    this.wp.className = 'show' + (on ? ' on' : ' off') + (t.red ? ' red' : '');
    this.wp.style.transform = `translate(${sx.toFixed(1)}px, ${sy.toFixed(1)}px)`;
    this.wpArrow.style.transform = `rotate(${ang.toFixed(1)}deg)`;
    const lbl = t.label + (dist > 7 ? ` · ${Math.round(dist)}m` : '');
    if (this.wpLabel.textContent !== lbl) this.wpLabel.textContent = lbl;
  }

  // ------------------------------------------------------------ tips after the tutorial
  updateTips(dt, rdt) {
    const s = G.state;
    if (this.tip) {
      this.tipT -= rdt;
      if (this.tip.target && !G.paused) this.showTarget(this.targetOf(this.tip.target), rdt); else this.showTarget(null);
      if (this.tipT <= 0 || (this.tip.until && this.tip.until())) { this.tip = null; G.hud.coach(null); this.showTarget(null); }
      return;
    }
    if (G.paused || !G.started || G.mode !== 'fp' || s.day > 4 || !G.director || G.director.phase !== 'day') return;
    this.hintGap -= dt;
    if (this.hintGap > 0) return;
    const f = G.farm, P = G.player;
    const seeds = CROPS.reduce((a, c) => a + (s.seeds[c.id] || 0), 0);
    const produce = CROPS.reduce((a, c) => a + (s.produce[c.id] || 0), 0);
    const empty = unlockedPlots().filter(p => !p.crop).length;
    const t = G.time;
    const orderNeed = s.truck && G.npcs && G.npcs.truckState === 'parked' && Object.keys(s.truck.items).some(id => (s.produce[id] || 0) > 0 && (s.truck.delivered[id] || 0) < s.truck.items[id]);
    const cheapest = [...GUNS, ...THROWABLES, ...DEFENSES].filter(i => i.lvl <= s.level && i.price > 0 && !(i.group === 'gun' && s.owned[i.id])).reduce((a, i) => Math.min(a, i.price), 1e9);
    const TIPS = [
      { id: 'thirsty', ok: () => f.thirstyCount() >= 3 && P.slot !== 2, icon: '💧', title: 'Thirsty crops!', text: () => `Crops with a 💧 stop growing. ${cap(K.slot(3))} and ${K.hold()} on them.`, cd: 45, until: () => f.thirstyCount() === 0, target: 'thirsty' },
      { id: 'pump', ok: () => P.slot === 2 && P.water < 0.02, icon: '🚰', title: 'Can is empty', text: () => 'Refill the watering can at the blue water pump.', cd: 40, until: () => P.water > 0.5, target: 'pump' },
      { id: 'ripe', ok: () => f.ripeCount() >= 4, icon: '✨', title: 'Crops are ripe!', text: () => `Look at sparkling crops and press ${K.use()} to harvest them before the crows do.`, cd: 50, until: () => f.ripeCount() === 0, target: 'ripe' },
      { id: 'plant', ok: () => empty >= 5 && seeds > 0 && P.slot !== 3, icon: '🌱', title: 'Empty soil', text: () => `Empty soil earns nothing. ${cap(K.slot(4))} and ${K.fire()} to plant seeds.`, cd: 60, until: () => P.slot === 3, target: 'empty' },
      { id: 'seeds', ok: () => seeds === 0 && empty >= 3, icon: '🛒', title: 'Out of seeds', text: () => 'Buy more seeds at Dottie\'s Market (the <b>Seeds</b> tab).', cd: 70, target: 'market' },
      { id: 'order', ok: () => orderNeed, icon: '🚚', title: 'Gus needs your crops', text: () => `You have crops for Gus's order! Press ${K.use()} at his truck to deliver them for a big reward.`, cd: 80, target: 'truck' },
      { id: 'sell', ok: () => produce >= 12, icon: '🪙', title: 'Basket is full', text: () => `Sell your crops at Dottie's Market for coins, then spend them in the shop (${touch() ? '🛒' : kb('B')}).`, cd: 90, target: 'market' },
      { id: 'afford', ok: () => s.coins >= cheapest && cheapest < 1e9, icon: '🔫', title: 'New gear!', text: () => `You can afford something new. ${K.shop()} to open the shop.`, cd: 120 },
      { id: 'defense', ok: () => DEFENSES.some(d => (s.defInv[d.id] || 0) > 0) && P.slot !== 6, icon: '🏗️', title: 'Unused defense', text: () => `${cap(K.slot(7))} and ${K.fire()} to place your defense near your crops.`, cd: 90 },
    ];
    for (const tip of TIPS) {
      if ((this.hintNext[tip.id] || 0) > t) continue;
      if (!tip.ok()) continue;
      this.hintNext[tip.id] = t + tip.cd;
      this.hintGap = 22;
      this.tip = tip; this.tipT = 7;
      G.hud.coach({ icon: tip.icon, title: tip.title, text: tip.text(), tip: true });
      sfx.click();
      return;
    }
    this.hintGap = 3;
  }
}
