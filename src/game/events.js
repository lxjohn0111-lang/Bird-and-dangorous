// Random funny events that keep every day different: golden crows, rain &
// rainbows, heatwaves, supply drops, Grandma's pie, the Crow Mafia, ninja
// crows, pigeon parades, giant veggies, inspections, meteor showers, a UFO
// that wants the cow, a chicken breakout, seagulls, lucky hours and more.
import * as THREE from 'three';
import { G, rand, randi, pick, clamp, fmt } from './ctx.js';
import { CROP, THROWABLES, STRIKES, ITEMS } from '../data.js';
import { MAT } from '../core/materials.js';
import { Builder, sphere, cyl, cone, torus, rbox, ico } from '../models/geo.js';
import * as P from '../models/props.js';
import { buildCharacter, CAST } from '../models/character.js';
import { sfx } from '../core/audio.js';
import { sdk } from '../core/sdk.js';
import { ic } from '../ui/ic.js';

const _v = new THREE.Vector3();

export const EVENT_DEFS = [
  { id: 'golden', name: 'Golden Crow!', icon: ic('sparkle'), desc: 'A Golden Crow is zipping around the farm. Poof it for a fortune!', minDay: 2, w: 3 },
  { id: 'rain', name: 'Rain Shower', icon: ic('rain'), desc: 'Free watering! Every crop is getting a drink.', minDay: 2, w: 2 },
  { id: 'heat', name: 'Heatwave', icon: ic('hot'), desc: 'Crops are drying out twice as fast. Keep that can handy!', minDay: 3, w: 1.5 },
  { id: 'supply', name: 'Supply Drop', icon: ic('box'), desc: 'Gus\'s cousin dropped a crate from his plane. Go grab it!', minDay: 2, w: 2.5 },
  { id: 'pie', name: 'Grandma\'s Pie', icon: ic('pie'), desc: 'Grandma Mabel baked a pie! Eat a slice for a big power boost.', minDay: 2, w: 2 },
  { id: 'mafia', name: 'The Crow Mafia', icon: ic('tophat'), desc: 'The Don and his goons want a cut of your harvest!', minDay: 5, w: 2 },
  { id: 'ninja', name: 'Ninja Crows', icon: ic('ninja'), desc: 'Ninja crows just appeared out of nowhere. Very rude.', minDay: 6, w: 1.8 },
  { id: 'pigeons', name: 'Pigeon Parade', icon: ic('dove'), desc: 'A HUGE flock of pigeons is passing through. Combo time!', minDay: 3, w: 2 },
  { id: 'giant', name: 'Giant Veggie', icon: ic('carrot'), desc: 'One of your crops went GIANT! Protect it — it yields 5x.', minDay: 2, w: 2 },
  { id: 'toby', name: 'Farm Inspection', icon: ic('doc'), desc: 'Inspector Toby is here. Don\'t lose more than 2 crops for 60 seconds!', minDay: 4, w: 1.5 },
  { id: 'meteor', name: 'Meteor Shower', icon: ic('comet'), desc: 'Space rocks are falling! They only hurt crows. Collect the star crystals!', minDay: 5, w: 1.5 },
  { id: 'ufo', name: 'UFO Sighting', icon: ic('ufo'), desc: 'A UFO is trying to beam up the cow! Shoot it down!', minDay: 6, w: 1.4 },
  { id: 'chickens', name: 'Chicken Breakout', icon: ic('chicken'), desc: 'The chickens escaped! Catch them [E] and bring them home.', minDay: 3, w: 1.5 },
  { id: 'seagulls', name: 'Seagull Storm', icon: ic('gull'), desc: 'Seagulls from the pond! They\'re loud and they want your crops.', minDay: 4, w: 1.5 },
  { id: 'lucky', name: 'Lucky Hour', icon: ic('clover'), desc: 'Double XP for 60 seconds!', minDay: 2, w: 1.5 },
  { id: 'coffee', name: 'Crows Found Coffee', icon: ic('coffee'), desc: 'The crows drank Earl\'s coffee. They peck twice as fast!', minDay: 4, w: 1.2 },
  { id: 'market', name: 'Market Craze', icon: ic('chart'), desc: 'Dottie says one crop sells for DOUBLE today!', minDay: 3, w: 1.5 },
];

export class Events {
  constructor(scene) {
    this.scene = scene;
    this.active = [];
    this.decoys = [];
    this.growMult = 1; this.heat = false; this.rain = false; this.birdRage = 1; this.pieBuff = false; this.coinMult = 1; this.xpMult = 1; this.marketBoom = null;
    this.schedule = [];
    this.weather = 0;
    this.pickups = [];
    // rain lines
    const N = 900; const g = new THREE.BufferGeometry(); this.rainPos = new Float32Array(N * 6); g.setAttribute('position', new THREE.BufferAttribute(this.rainPos, 3));
    this.rainLines = new THREE.LineSegments(g, new THREE.LineBasicMaterial({ color: '#cfe8ff', transparent: true, opacity: 0.55 })); this.rainLines.frustumCulled = false; this.rainLines.visible = false; scene.add(this.rainLines);
    for (let i = 0; i < N; i++) this.resetDrop(i, true);
    // rainbow
    const rb = new THREE.TorusGeometry(150, 9, 6, 80, Math.PI); const col = new Float32Array(rb.attributes.position.count * 3);
    const cols = ['#ff4a4a', '#ff9a2a', '#ffe14a', '#5ad05a', '#4a9aff', '#9a5aff'].map(c => new THREE.Color(c));
    for (let i = 0; i < rb.attributes.position.count; i++) { const x = rb.attributes.position.getX(i), y = rb.attributes.position.getY(i); const r = Math.hypot(x, y); const k = clamp((r - 141) / 18, 0, 0.999); const c = cols[Math.floor(k * 6)]; col[i * 3] = c.r; col[i * 3 + 1] = c.g; col[i * 3 + 2] = c.b; }
    rb.setAttribute('color', new THREE.BufferAttribute(col, 3));
    this.rainbow = new THREE.Mesh(rb, new THREE.MeshBasicMaterial({ vertexColors: true, transparent: true, opacity: 0, fog: false, depthWrite: false }));
    this.rainbow.position.set(30, -30, -260); scene.add(this.rainbow); this.rainbow.visible = false; this.rainbowT = 0;
    this.toby = null;
  }
  resetDrop(i, any) {
    const p = G.player ? G.player.pos : new THREE.Vector3();
    const x = p.x + rand(-25, 25), z = p.z + rand(-25, 25), y = any ? rand(0, 25) : rand(18, 25);
    const a = this.rainPos; a[i * 6] = x; a[i * 6 + 1] = y; a[i * 6 + 2] = z; a[i * 6 + 3] = x + 0.08; a[i * 6 + 4] = y - 0.7; a[i * 6 + 5] = z;
  }

  // ------------------------------------------------------------ scheduling
  scheduleDay(day, waveTimes) {
    this.schedule = [];
    if (day < 2) return;
    const n = day < 4 ? 1 : day < 8 ? 2 : 3;
    const pool = EVENT_DEFS.filter(e => e.minDay <= day);
    const used = new Set();
    for (let k = 0; k < n; k++) {
      let ev = null, guard = 0;
      while (!ev && guard++ < 50) { let tot = 0; for (const e of pool) if (!used.has(e.id)) tot += e.w; let r = Math.random() * tot; for (const e of pool) { if (used.has(e.id)) continue; r -= e.w; if (r <= 0) { ev = e; break; } } }
      if (!ev) break;
      used.add(ev.id);
      let t, g2 = 0;
      do { t = rand(0.14, 0.84); } while (waveTimes.some(w => Math.abs(w - t) < 0.06) && g2++ < 20);
      this.schedule.push({ t, id: ev.id });
    }
    this.schedule.sort((a, b) => a.t - b.t);
  }
  tick(frac) {
    while (this.schedule.length && frac >= this.schedule[0].t) this.start(this.schedule.shift().id);
  }

  // ------------------------------------------------------------ start
  start(id) {
    const def = EVENT_DEFS.find(e => e.id === id); if (!def) return;
    const s = G.state; const day = s.day;
    const ev = { id, def, t: 0, dur: 45, data: {} };
    let ok = true;
    switch (id) {
      case 'golden': { const b = G.birds.spawn('golden', { radius: 80 }); if (b) { b.noTarget = true; ev.data.b = b; } ev.dur = 32; sfx.fanfare(); break; }
      case 'rain': this.rain = true; ev.dur = 40; this.rainLines.visible = true; break;
      case 'heat': this.heat = true; ev.dur = 45; break;
      case 'supply': this.supplyDrop(); ev.dur = 1; break;
      case 'pie': {
        const m = G.npcs.mabel; m.rig.pose = 'pie'; m.basePose = 'pie'; G.npcs.pie.visible = true; G.npcs.say('mabel', 'Fresh pie! Come get a slice, dear!', 4);
        ev.dur = 70; ev.data.it = { pos: m.root.position, r: 3, label: 'Eat a slice of Grandma\'s pie', cond: () => !ev.data.eaten, onUse: () => { ev.data.eaten = true; this.eatPie(); ev.t = ev.dur; } };
        G.interactables.push(ev.data.it); break;
      }
      case 'mafia': {
        const a = rand(0, 6.28);
        G.birds.spawnFlock(8 + Math.floor(day / 2), 'mafia', a);
        const don = G.birds.spawn('mafia', { angle: a, radius: 120, hpMul: 6, scale: 1.5, tag: 'don' });
        ev.dur = 1; sfx.whistle(); break;
      }
      case 'ninja': {
        const plots = G.farm.targets(); const n = 5 + Math.floor(day / 2);
        for (let i = 0; i < n; i++) { const p = plots.length ? pick(plots) : null; const pos = p ? new THREE.Vector3(p.x + rand(-3, 3), rand(5, 8), p.z + rand(-3, 3)) : new THREE.Vector3(rand(-10, 10), 8, rand(-10, 10)); const b = G.birds.spawn('ninja', { pos }); if (b) { G.fx.smokePuff(pos, 6, 1.2, '#4a4a5a', 2, 0.8); } }
        sfx.poof(true); ev.dur = 1; break;
      }
      case 'pigeons': G.birds.spawnFlock(36 + day * 3, 'pigeon'); ev.dur = 1; break;
      case 'giant': {
        const list = G.farm.plots.filter(p => p.crop && p.growth < 0.9 && p.r < G.farm.unlockedRows);
        if (!list.length) { ok = false; break; }
        const p = pick(list); p.giant = true; p.maxHp *= 4; p.hp = p.maxHp; p.pop = 1;
        G.fx.sparkle(p.pos.clone().setY(1.5), '#fff2a0', 30, 1.5, 0.6);
        def.desc = `Your ${CROP[p.crop].name} went GIANT! Protect it — it yields 5x.`;
        ev.dur = 1; break;
      }
      case 'toby': {
        if (!this.toby) { this.toby = buildCharacter(CAST.toby); this.toby.root.traverse(o => { if (o.isMesh) o.castShadow = true; }); this.scene.add(this.toby.root); }
        this.toby.root.visible = true; this.toby.root.position.set(12, 0, 22); this.toby.pose = 'clipboard';
        ev.data.lost = 0; ev.dur = 60; ev.data.walk = [new THREE.Vector3(9.5, 0, 12), new THREE.Vector3(9.5, 0, -6), new THREE.Vector3(9.5, 0, 6)];
        break;
      }
      case 'meteor': ev.dur = 22; ev.data.next = 0; break;
      case 'ufo': this.startUFO(ev); break;
      case 'chickens': {
        G.npcs.chickens.forEach(c => { c.free = true; c.tgt = null; c.a.root.position.set(G.world.chickenRun.x + rand(-1, 1), 0, G.world.chickenRun.z - 3); });
        ev.data.its = G.npcs.chickens.map(c => { const it = { pos: c.a.root.position, r: 2.4, label: 'Catch the chicken!', cond: () => c.free, onUse: () => { c.free = false; c.panic = 0; c.tgt = null; c.a.root.position.set(G.world.chickenRun.x + rand(-2, 2), 0, G.world.chickenRun.z + rand(-1.5, 1.5)); sfx.cluck(); G.progress.addCoins(30 + day * 5, G.player.pos.clone().setY(1.5)); G.hud.toast(`${ic('chicken')} Chicken caught!`, 'ok'); } }; G.interactables.push(it); return it; });
        G.npcs.say('pip', 'The chickens got out! Help me catch them!', 3.5); sfx.cluck(); ev.dur = 90; break;
      }
      case 'seagulls': G.birds.spawnFlock(18 + day, 'seagull', Math.atan2(30, -40)); ev.dur = 1; break;
      case 'lucky': this.xpMult = 2; ev.dur = 60; break;
      case 'coffee': this.birdRage = 2; ev.dur = 45; G.npcs.say('earl', 'Hey! Who drank my coffee?!', 3); break;
      case 'market': { const owned = Object.keys(CROP).filter(id2 => CROP[id2].lvl <= s.level); this.marketBoom = pick(owned); def.desc = `Dottie says ${CROP[this.marketBoom].name} sells for DOUBLE today!`; G.npcs.say('dottie', `${CROP[this.marketBoom].name}! I need ${CROP[this.marketBoom].name}!`, 3.5); ev.dur = 1; break; }
    }
    if (!ok) return;
    s.seenEvents[id] = (s.seenEvents[id] || 0) + 1;
    G.hud && G.hud.eventCard(def.icon, def.name, def.desc);
    sfx.whistle();
    this.active.push(ev);
  }

  supplyDrop() {
    let x, z, g = 0;
    do { const a = rand(0, 6.28), r = rand(12, 26); x = Math.cos(a) * r; z = Math.sin(a) * r; } while (G.world.colliders.some(c => x > c.minX - 1.5 && x < c.maxX + 1.5 && z > c.minZ - 1.5 && z < c.maxZ + 1.5) && g++ < 30);
    const grp = new THREE.Group();
    const crate = new THREE.Mesh(P.crate(), MAT.toon); crate.scale.setScalar(1.6); crate.castShadow = true; grp.add(crate);
    const cb = new Builder(); cb.add(sphere(2.2, 16, 8), (p) => new THREE.Color(Math.sin(Math.atan2(p.z, p.x) * 4) > 0 ? '#ff8a2a' : '#ffffff'), { p: [0, 4.5, 0], s: [1, 0.5, 1] });
    for (let i = 0; i < 4; i++) { const a = i * Math.PI / 2 + 0.78; cb.add(cyl(0.015, 0.015, 3.6, 3), '#e8e0c8', { p: [Math.cos(a) * 0.9, 2.5, Math.sin(a) * 0.9], r: [Math.sin(a) * 0.32, 0, -Math.cos(a) * 0.32] }); }
    const chute = new THREE.Mesh(cb.build(), MAT.toonDS); grp.add(chute);
    grp.position.set(x, 50, z); this.scene.add(grp);
    const drop = { grp, chute, landed: false, pos: grp.position };
    const it = { pos: grp.position, r: 2.8, label: 'Open the Supply Drop', cond: () => drop.landed && !drop.opened, onUse: () => { drop.opened = true; this.openSupply(drop); } };
    drop.it = it; G.interactables.push(it);
    this.pickups.push({ kind: 'supply', drop });
    G.hud.toast(`${ic('box')} Supply drop incoming! Look for the orange parachute.`, 'ok');
  }
  openSupply(drop) {
    const s = G.state; const day = s.day; const got = [];
    const thr = THROWABLES.filter(t => t.lvl <= s.level + 3);
    const str = STRIKES.filter(t => t.lvl <= s.level + 4);
    const t = pick(thr); s.throwables[t.id] = (s.throwables[t.id] || 0) + 3; got.push(`3x ${t.name}`);
    if (str.length && Math.random() < 0.6) { const st = pick(str); s.strikes[st.id] = (s.strikes[st.id] || 0) + 1; got.push(`1x ${st.name}`); }
    const coins = 80 + day * 45; G.progress.addCoins(coins); got.push(`${fmt(coins)} coins`);
    if (Math.random() < 0.5) { G.progress.addGems(1); got.push('1 gem'); }
    sfx.fanfare(); G.fx.confettiBurst(drop.pos.clone().setY(1), 50, 7);
    G.hud.banner('SUPPLY DROP: ' + got.join(' · '), 'gold', 3.5);
    this.scene.remove(drop.grp);
    G.interactables.splice(G.interactables.indexOf(drop.it), 1);
    this.pickups = this.pickups.filter(p => p.drop !== drop);
    G.hud.refreshHotbar();
  }
  eatPie() {
    this.pieBuff = true; this.pieT = 60;
    const m = G.npcs.mabel; m.rig.pose = 'idle'; m.basePose = 'idle'; G.npcs.pie.visible = false;
    G.npcs.say('mabel', 'Eat up! You\'re too skinny to fight crows.', 3);
    sfx.fanfare(); G.hud.banner('PIE POWER! +25% DAMAGE · FASTER FIRING · FASTER FEET (60s)', 'gold', 3);
    G.fx.sparkle(G.player.pos.clone().setY(1.5), '#ffd23a', 20, 1, 0.5);
  }
  startUFO(ev) {
    const b = new Builder();
    b.add(sphere(1, 28, 10), (p, n) => new THREE.Color(n.y > 0 ? '#c8d0d8' : '#8a929a'), { s: [4.2, 0.9, 4.2] });
    b.add(sphere(1.6, 20, 12), '#8af0c0', { p: [0, 0.6, 0], s: [1, 0.8, 1] });
    b.add(torus(4.1, 0.15, 6, 40), '#5a626a', { r: [Math.PI / 2, 0, 0] });
    b.add(cyl(1.3, 1.8, 0.4, 20), '#6a727a', { p: [0, -0.9, 0] });
    const ufo = new THREE.Group(); ufo.add(new THREE.Mesh(b.build(), MAT.toon));
    const lb = new Builder(); for (let i = 0; i < 12; i++) { const a = i / 12 * Math.PI * 2; lb.add(sphere(0.22, 8, 6), i % 2 ? '#ff4f86' : '#ffe14a', { p: [Math.cos(a) * 3.7, -0.15, Math.sin(a) * 3.7] }); }
    const lights = new THREE.Mesh(lb.build(), MAT.glow); ufo.add(lights);
    const beam = new THREE.Mesh(new THREE.CylinderGeometry(0.6, 2.2, 10, 20, 1, true), new THREE.MeshBasicMaterial({ color: '#8affc0', transparent: true, opacity: 0.25, depthWrite: false, side: THREE.DoubleSide }));
    beam.position.y = -5.5; ufo.add(beam);
    ufo.traverse(o => { if (o.isMesh) o.castShadow = o !== beam; });
    const pen = G.world.cowPen;
    ufo.position.set(pen.x - 60, 40, pen.z - 40); this.scene.add(ufo);
    const hp = 900 + G.state.day * 80;
    const tgt = { pos: ufo.position, radius: 4.2, hp, maxHp: hp, name: 'UFO', onHit: (dmg) => { tgt.hp -= dmg; ufo.userData.flash = 1; if (tgt.hp <= 0 && !ev.data.dead) { ev.data.dead = true; this.ufoDown(ev); } } };
    G.extraTargets.push(tgt);
    ev.data = { ufo, lights, beam, tgt, phase: 'enter', cowY: 0 };
    ev.dur = 999; sfx.siren();
  }
  ufoDown(ev) {
    const d = ev.data; const p = d.ufo.position.clone();
    for (let i = 0; i < 5; i++) G.combat.later(i * 0.15, () => G.fx.explosion(p.clone().add(_v.set(rand(-3, 3), rand(-1, 1), rand(-3, 3))), 8, i % 2 ? 'plasma' : 'normal'));
    G.fx.confettiBurst(p, 80, 10); sfx.explosion(2); sfx.fanfare();
    const coins = 400 + G.state.day * 80; G.progress.addCoins(coins, p); G.progress.addGems(3, p);
    G.hud.banner(`UFO DOWN! THE COW IS SAFE! +${fmt(coins)} ${ic('coin')}`, 'gold', 3);
    sdk.happytime();
    ev.data.phase = 'falling'; ev.data.fallV = 0;
    G.extraTargets.splice(G.extraTargets.indexOf(d.tgt), 1);
  }

  // ------------------------------------------------------------ hooks
  onCropLost() { for (const e of this.active) if (e.id === 'toby') e.data.lost++; }
  track() { }

  // ------------------------------------------------------------ update
  update(dt) {
    const pp = G.player.pos;
    // weather blend
    const wt = this.rain ? 1 : 0;
    this.weather += (wt - this.weather) * Math.min(1, dt * 0.5);
    if (this.rainLines.visible) {
      const a = this.rainPos; const N = a.length / 6;
      for (let i = 0; i < N; i++) { a[i * 6 + 1] -= 26 * dt; a[i * 6 + 4] -= 26 * dt; if (a[i * 6 + 4] < 0) { if (this.rain) this.resetDrop(i); else { a[i * 6 + 1] = a[i * 6 + 4] = -10; } } }
      this.rainLines.geometry.attributes.position.needsUpdate = true;
      this.rainLines.material.opacity = 0.55 * this.weather;
      if (!this.rain && this.weather < 0.02) this.rainLines.visible = false;
    }
    if (this.rainbow.visible) { this.rainbowT -= dt; this.rainbow.material.opacity = clamp(Math.min(this.rainbowT / 4, (30 - this.rainbowT) / 4), 0, 0.6); if (this.rainbowT <= 0) this.rainbow.visible = false; }
    if (this.pieBuff) { this.pieT -= dt; if (this.pieT <= 0) { this.pieBuff = false; G.hud.toast('Pie power wore off.', 'sel'); } }
    // supply drops / pickups
    for (const p of this.pickups) {
      if (p.kind === 'supply') {
        const d = p.drop;
        if (!d.landed) { d.grp.position.y -= dt * 6; d.grp.rotation.y += dt * 0.5; if (d.grp.position.y <= 0.5) { d.grp.position.y = 0.5; d.landed = true; d.chute.visible = false; G.fx.dust(d.grp.position, 8, 0.8); sfx.click(); } }
        else if (Math.random() < dt * 2) G.fx.sparkle(d.grp.position.clone().setY(1.6), '#ffd23a', 2, 0.6, 0.35);
      } else if (p.kind === 'crystal') {
        p.t -= dt; p.mesh.rotation.y += dt * 2; p.mesh.position.y = 0.6 + Math.sin(G.time * 3 + p.ph) * 0.12;
        if (Math.hypot(p.mesh.position.x - pp.x, p.mesh.position.z - pp.z) < 1.6) { p.t = 0; G.progress.addCoins(25 + G.state.day * 6, p.mesh.position.clone()); sfx.gem(); G.fx.sparkle(p.mesh.position, '#8af0ff', 10, 0.4); }
        if (p.t <= 0) this.scene.remove(p.mesh);
      }
    }
    this.pickups = this.pickups.filter(p => p.kind === 'supply' || p.t > 0);
    // active events
    for (let i = this.active.length - 1; i >= 0; i--) {
      const ev = this.active[i]; ev.t += dt;
      const d = ev.data;
      switch (ev.id) {
        case 'golden': if (d.b && d.b.alive && d.b.state !== 'dead' && Math.random() < dt * 12) G.fx.sparkle(d.b.pos, '#ffe066', 1, 0.3, 0.35);
          if (d.b && d.b.alive && d.b.state !== 'dead' && ev.t > ev.dur - 0.1) { G.birds.setState(d.b, 'leave'); G.hud.toast('The Golden Crow got away...', 'bad'); }
          break;
        case 'meteor':
          d.next -= dt;
          if (d.next < 0 && ev.t < ev.dur - 2) {
            d.next = rand(0.5, 1.1);
            const tb = G.birds.alive().filter(b => b.state !== 'dead' && Math.hypot(b.pos.x, b.pos.z) < 45);
            const tp = tb.length && Math.random() < 0.7 ? pick(tb).pos.clone() : new THREE.Vector3(rand(-35, 35), 0, rand(-35, 35));
            const from = tp.clone().add(_v.set(rand(-30, 30), 80, rand(-30, 30)));
            const p = G.combat.spawnProj('meteor', from, tp.clone().sub(from).normalize().multiplyScalar(50), { dmg: 260 + G.state.day * 20, radius: 6, owner: 'strike', src: 'explosion' });
            p.onBoom = (pos) => { if (Math.hypot(pos.x, pos.z) < 50) this.spawnCrystal(pos); };
          }
          break;
        case 'toby': {
          const r = this.toby; const w = d.walk;
          if (w.length) { _v.subVectors(w[0], r.root.position).setY(0); const dd = _v.length(); if (dd < 0.2) w.shift(); else { r.root.position.addScaledVector(_v.normalize(), Math.min(dd, 1.6 * dt)); r.root.rotation.y = Math.atan2(_v.x, _v.z); } r.update(dt, dd > 0.2 ? 1.6 : 0); }
          else r.update(dt, 0);
          r.pose = 'clipboard';
          G.hud.setEventTimer(`${ic('doc')} Inspection: ${Math.ceil(ev.dur - ev.t)}s · crops lost ${d.lost}/2`);
          if (ev.t >= ev.dur) {
            G.hud.setEventTimer(null);
            if (d.lost <= 2) { const c = 150 + G.state.day * 60; G.progress.addCoins(c); G.progress.addGems(2); G.hud.banner(`INSPECTION PASSED: GRADE A+! +${fmt(c)} ${ic('coin')} +2 ${ic('gem')}`, 'gold', 3); sfx.fanfare(); }
            else { G.hud.banner('INSPECTION FAILED: GRADE C-. TOBY IS DISAPPOINTED.', 'bad', 3); sfx.error(); }
            r.root.visible = false;
          }
          break;
        }
        case 'ufo': {
          const u = d.ufo; const pen = G.world.cowPen; const cow = G.npcs.cow;
          u.rotation.y += dt * 1.5; d.lights.rotation.y -= dt * 3;
          if (u.userData.flash) { u.userData.flash = Math.max(0, u.userData.flash - dt * 6); }
          G.hud.setBoss(d.phase === 'beam' || d.phase === 'enter' ? { name: `${ic('ufo')} UFO`, hp: d.tgt.hp, max: d.tgt.maxHp } : null);
          if (d.phase === 'enter') { _v.set(pen.x, 11, pen.z).sub(u.position); const dd = _v.length(); u.position.addScaledVector(_v.normalize(), Math.min(dd, 18 * dt)); d.beam.visible = false; if (dd < 0.5) { d.phase = 'beam'; G.npcs.cowAbducted = true; d.cowStart = cow.root.position.clone(); } }
          else if (d.phase === 'beam') {
            d.beam.visible = true; d.beam.material.opacity = 0.18 + Math.sin(G.time * 10) * 0.06;
            u.position.x += (cow.root.position.x - u.position.x) * dt; u.position.z += (cow.root.position.z - u.position.z) * dt;
            d.cowY += dt * 0.22; cow.root.position.y = d.cowY; cow.root.rotation.z = Math.sin(G.time * 2) * 0.3; cow.animate(dt, 3);
            if (Math.random() < dt * 0.6) sfx.moo();
            if (Math.random() < dt * 10) G.fx.sparkle(cow.root.position.clone().setY(d.cowY + 1), '#8affc0', 1, 1, 0.3);
            if (d.cowY > 8.5) { d.phase = 'leave'; cow.root.visible = false; G.hud.banner('THE COW HAS BEEN ABDUCTED! (SHE\'LL BE BACK TOMORROW)', 'bad', 3); G.extraTargets.splice(G.extraTargets.indexOf(d.tgt), 1); }
          } else if (d.phase === 'leave') { d.beam.visible = false; u.position.y += dt * 25; u.position.x += dt * 30; if (u.position.y > 120) { this.scene.remove(u); ev.t = ev.dur = 0; } }
          else if (d.phase === 'falling') {
            u.visible = false; d.fallV += dt * 3; d.cowY = Math.max(0, d.cowY - d.fallV * dt); cow.root.position.y = d.cowY; cow.root.rotation.z *= 0.95;
            if (d.cowY <= 0) { G.npcs.cowAbducted = false; cow.root.position.y = 0; cow.root.rotation.z = 0; sfx.moo(); this.scene.remove(u); ev.t = ev.dur = 0; }
          }
          if (ev.dur === 0) G.hud.setBoss(null);
          break;
        }
        case 'chickens': if (G.npcs.chickens.every(c => !c.free)) { ev.t = ev.dur; G.hud.toast(`All chickens are home! ${ic('chicken')}`, 'ok'); G.progress.addGems(1); } break;
      }
      if (ev.t >= ev.dur) this.end(ev, i);
    }
  }
  spawnCrystal(pos) {
    const mesh = new THREE.Mesh(new THREE.OctahedronGeometry(0.35, 0), new THREE.MeshBasicMaterial({ color: '#8af0ff', toneMapped: false }));
    mesh.scale.set(1, 1.5, 1); mesh.position.set(pos.x, 0.6, pos.z); this.scene.add(mesh);
    this.pickups.push({ kind: 'crystal', mesh, t: 40, ph: rand(0, 6) });
  }
  end(ev, i) {
    this.active.splice(i, 1);
    switch (ev.id) {
      case 'rain': this.rain = false; this.rainbow.visible = true; this.rainbowT = 30; G.hud.toast(`${ic('rainbow')} A rainbow! Lucky day.`, 'ok'); break;
      case 'heat': this.heat = false; break;
      case 'pie': { const m = G.npcs.mabel; m.rig.pose = 'idle'; m.basePose = 'idle'; G.npcs.pie.visible = false; const k = G.interactables.indexOf(ev.data.it); if (k >= 0) G.interactables.splice(k, 1); break; }
      case 'lucky': this.xpMult = 1; break;
      case 'coffee': this.birdRage = 1; break;
      case 'chickens': for (const it of ev.data.its) { const k = G.interactables.indexOf(it); if (k >= 0) G.interactables.splice(k, 1); } G.npcs.chickens.forEach(c => { if (c.free) { c.free = false; c.tgt = null; c.a.root.position.set(G.world.chickenRun.x, 0, G.world.chickenRun.z); } }); break;
    }
  }
  /** Called at night: clean up timed events. */
  endAll() {
    for (let i = this.active.length - 1; i >= 0; i--) { const ev = this.active[i]; if (ev.id === 'ufo') { const d = ev.data; if (d.ufo) this.scene.remove(d.ufo); const k = G.extraTargets.indexOf(d.tgt); if (k >= 0) G.extraTargets.splice(k, 1); G.hud.setBoss(null); } if (ev.id === 'toby' && this.toby) { this.toby.root.visible = false; G.hud.setEventTimer(null); } this.end(ev, i); }
    this.marketBoom = null; this.schedule = [];
    G.npcs.cowAbducted = false; const cow = G.npcs.cow; cow.root.visible = true; cow.root.position.y = 0; cow.root.rotation.z = 0;
  }
}
