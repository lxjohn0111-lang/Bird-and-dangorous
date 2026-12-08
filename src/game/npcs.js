// The townsfolk and animals: Gus and his delivery truck, Dottie at the
// market, Cousin Earl, Grandma Mabel, Pip, Biscuit the dog, chickens, the
// cow and the pig. Speech bubbles and reactions to explosions/kills.
import * as THREE from 'three';
import { G, rand, pick, clamp } from './ctx.js';
import { buildCharacter, CAST } from '../models/character.js';
import { Dog, Chicken, Cow, Pig } from '../models/animals.js';
import * as P from '../models/props.js';
import { buildGadget } from '../models/weapons.js';
import { sfx } from '../core/audio.js';
import { GUS_LINES } from './progress.js';

const _v = new THREE.Vector3();
const TRUCK_IN = [[75, -36], [40, -24], [24, -14], [21, -6], [19.5, -1], [17.5, 2.6]];
const TRUCK_OUT = [[17.5, 2.6], [17, 12], [14, 30], [8, 90]];
const LINES = {
  dottie: ['Fresh veggies make the world go round!', 'Sell me your crops, sugar!', 'Those crows owe me money.', 'Ooh, is that a Pumpkin?', 'Prices are great today!'],
  earl: ['I seen a crow wearin\' a hat once.', 'Hay is for horses. And for me.', 'Nice shootin\'!', 'Whoa there!', 'Somebody call the bird police!'],
  mabel: ['Have you eaten, dear?', 'In my day crows were polite.', 'My pies win every fair. Every. Single. One.'],
  pip: ['That was AWESOME!', 'Do it again! DO IT AGAIN!', 'Bok bok!', 'When I grow up I want a rocket launcher too!'],
  scared: ['Yikes!', 'Holy guacamole!', 'My eyebrows!', 'Warn a fella!', 'EEEP!', 'Not the hay!'],
  cheer: ['WOO-HOO!', 'Feathers everywhere!', 'Yee-haw!', 'That\'s my farmer!', 'Incredible!'],
};

class NPC {
  constructor(key, pos, rotY = 0) {
    this.key = key; this.rig = buildCharacter(CAST[key]);
    this.root = this.rig.root; this.root.position.copy(pos); this.root.rotation.y = rotY;
    this.home = pos.clone(); this.homeRot = rotY;
    this.path = null; this.speed = 0; this.poseT = 0; this.waitT = rand(2, 5);
    this.root.traverse(o => { if (o.isMesh) o.castShadow = true; });
  }
  walkTo(x, z, spd = 1.6) { this.path = [new THREE.Vector3(x, 0, z)]; this.walkSpeed = spd; }
  update(dt) {
    let speed = 0;
    if (this.path && this.path.length) {
      const t = this.path[0];
      _v.subVectors(t, this.root.position).setY(0);
      const d = _v.length();
      if (d < 0.15) { this.path.shift(); if (!this.path.length) this.path = null; }
      else {
        speed = this.walkSpeed;
        this.root.position.addScaledVector(_v.normalize(), Math.min(d, speed * dt));
        const ty = Math.atan2(_v.x, _v.z);
        let dy = ty - this.root.rotation.y; while (dy > Math.PI) dy -= Math.PI * 2; while (dy < -Math.PI) dy += Math.PI * 2;
        this.root.rotation.y += dy * Math.min(1, dt * 6);
      }
    }
    if (this.poseT > 0) { this.poseT -= dt; if (this.poseT <= 0) this.rig.pose = this.basePose || 'idle'; }
    // look at the player when near
    const pp = G.player.pos;
    const dx = pp.x - this.root.position.x, dz = pp.z - this.root.position.z;
    const dist = Math.hypot(dx, dz);
    let look = 0;
    if (dist < 7 && speed === 0) { look = Math.atan2(dx, dz) - this.root.rotation.y; while (look > Math.PI) look -= Math.PI * 2; while (look < -Math.PI) look += Math.PI * 2; look = clamp(look, -1.1, 1.1); }
    this.rig.lookYaw += (look - this.rig.lookYaw) * Math.min(1, dt * 4);
    this.rig.talk = Math.max(0, this.rig.talk - dt);
    this.rig.update(dt, speed);
    this.dist = dist;
  }
  setPose(p, t = 1.5) { this.rig.pose = p; this.poseT = t; }
}

export class NPCs {
  constructor(scene) {
    this.scene = scene;
    this.bubbleLayer = document.getElementById('bubbles');
    this.bubbles = [];
    this.npcs = {};
    const add = (key, x, z, r) => { const n = new NPC(key, new THREE.Vector3(x, 0, z), r); scene.add(n.root); this.npcs[key] = n; return n; };
    this.dottie = add('dottie', 14.2, -10.6, -Math.PI / 2 - 0.5);
    this.earl = add('earl', -9, -25, 0.5); this.earl.basePose = 'idle';
    this.mabel = add('mabel', -14.4, -2.2, Math.PI / 2);
    this.pip = add('pip', -21, 23, -0.6);
    this.gus = add('gus', 15.6, 3.4, -Math.PI / 2); this.gus.root.visible = false;
    this.gus.rig.pose = 'clipboard'; this.gus.basePose = 'clipboard';
    // a pie for Mabel
    this.pie = buildGadget({ m: { t: 'pie' } }); this.pie.scale.setScalar(2.2); this.pie.visible = false; scene.add(this.pie);
    // truck
    this.truck = P.truck(); this.truck.visible = false; scene.add(this.truck);
    this.truck.traverse(o => { if (o.isMesh) o.castShadow = true; });
    this.truckState = 'away'; this.truckPath = null; this.truckCol = { minX: 0, maxX: 0, minZ: 0, maxZ: 0 };
    // animals
    this.dog = new Dog(); this.dog.root.position.set(2, 0, 16); scene.add(this.dog.root); this.dogCool = 0; this.dogTarget = null;
    this.chickens = [];
    const run = G.world.chickenRun;
    const cols = ['#ffffff', '#ffffff', '#c87a3a', '#ffffff', '#3a3a3a', '#e8b87a'];
    for (let i = 0; i < 6; i++) { const c = new Chicken(cols[i]); c.root.position.set(run.x + rand(-3, 3), 0, run.z + rand(-2, 2)); scene.add(c.root); this.chickens.push({ a: c, tgt: null, wait: rand(0, 3), free: false }); }
    const pen = G.world.cowPen;
    this.cow = new Cow(); this.cow.root.position.set(pen.x - 2, 0, pen.z); scene.add(this.cow.root); this.cowS = { tgt: null, wait: 2 };
    this.pig = new Pig(); this.pig.root.position.set(29, 0, 28); scene.add(this.pig.root); this.pigS = { tgt: null, wait: 1 };
    for (const a of [this.dog, this.cow, this.pig, ...this.chickens.map(c => c.a)]) a.root.traverse(o => { if (o.isMesh) o.castShadow = true; });
    // interactables
    G.interactables.push({ pos: new THREE.Vector3(17.5, 0, -0.2), r: 3.6, label: () => `Deliver crops to Gus (${Math.round(G.progress.orderProgress() * 100)}%)`, cond: () => this.truckState === 'parked' && !!G.state.truck, onUse: () => G.progress.deliver() });
    G.interactables.push({ pos: this.gus.root.position, r: 2.6, label: 'Talk to Grandpa Gus', cond: () => this.truckState === 'parked', onUse: () => { this.say('gus', pick(GUS_LINES)); G.hud.openOrder(); } });
    this.dottieLineT = 0;
  }
  truckPos() { return this.truck.position.clone().setY(2); }

  // ------------------------------------------------------------ speech
  say(key, text, dur = 2.6) {
    const n = this.npcs[key]; if (!n || !n.root.visible || !this.bubbleLayer) return;
    let b = this.bubbles.find(x => x.key === key) || this.bubbles.find(x => !x.on);
    if (!b) { const el = document.createElement('div'); el.className = 'bubble'; this.bubbleLayer.appendChild(el); b = { el }; this.bubbles.push(b); }
    b.on = true; b.key = key; b.t = dur; b.npc = n; b.el.textContent = text; b.el.style.display = 'block';
    n.rig.talk = Math.min(dur, 1.5);
  }

  // ------------------------------------------------------------ truck
  truckArrive() {
    if (this.truckState !== 'away') return;
    this.truckState = 'arriving'; this.truckPath = TRUCK_IN.map(p => new THREE.Vector3(p[0], 0, p[1])); this.truck.position.copy(this.truckPath[0]); this.truck.visible = true;
    sfx.horn();
  }
  truckLeave(happy) {
    if (this.truckState !== 'parked') return;
    this.say('gus', happy ? 'Pleasure doin\' business! See ya tomorrow!' : 'See ya tomorrow, kiddo!');
    this.gus.setPose(happy ? 'cheer' : 'wave', 2.2);
    setTimeout(() => {
      this.gus.root.visible = false;
      this.truckState = 'leaving'; this.truckPath = TRUCK_OUT.map(p => new THREE.Vector3(p[0], 0, p[1]));
      const i = G.world.colliders.indexOf(this.truckCol); if (i >= 0) G.world.colliders.splice(i, 1);
      sfx.horn();
    }, 2200);
  }
  updateTruck(dt) {
    const t = this.truck;
    if (this.truckState === 'arriving' || this.truckState === 'leaving') {
      const tgt = this.truckPath[0];
      _v.subVectors(tgt, t.position).setY(0); const d = _v.length();
      const spd = this.truckState === 'arriving' && this.truckPath.length <= 2 ? Math.max(2, Math.min(12, d * 1.2 + 2)) : 12;
      if (d < 0.6) { this.truckPath.shift(); }
      else {
        t.position.addScaledVector(_v.normalize(), Math.min(d, spd * dt));
        const ty = Math.atan2(_v.x, _v.z); let dy = ty - t.rotation.y; while (dy > Math.PI) dy -= Math.PI * 2; while (dy < -Math.PI) dy += Math.PI * 2;
        t.rotation.y += dy * Math.min(1, dt * 3);
        for (const w of t.userData.wheels) w.rotation.x += spd * dt / 0.45;
        if (Math.random() < dt * 10) G.fx.dust(t.position.clone().add(_v.set(0, 0.2, 0)).addScaledVector(new THREE.Vector3(Math.sin(t.rotation.y), 0, Math.cos(t.rotation.y)), -2.6), 1, 0.5);
      }
      if (!this.truckPath.length) {
        if (this.truckState === 'arriving') {
          this.truckState = 'parked';
          this.gus.root.visible = true; this.gus.root.position.set(15.6, 0, 3.4);
          this.truckCol.minX = t.position.x - 1.1; this.truckCol.maxX = t.position.x + 1.1; this.truckCol.minZ = t.position.z - 2.7; this.truckCol.maxZ = t.position.z + 2.7;
          G.world.colliders.push(this.truckCol);
          this.say('gus', G.state.truck ? 'Howdy! New order for ya — check the list!' : 'Howdy!', 3.2);
          this.gus.setPose('wave', 2);
          sfx.horn();
        } else { this.truckState = 'away'; t.visible = false; }
      }
    } else if (this.truckState === 'parked') {
      t.rotation.y += (0 - t.rotation.y) * Math.min(1, dt * 2);
    }
  }

  // ------------------------------------------------------------ reactions
  onExplosion(pos, r) {
    for (const k in this.npcs) {
      const n = this.npcs[k]; if (!n.root.visible) continue;
      const d = n.root.position.distanceTo(pos);
      if (d < r * 2.2 + 3) { n.setPose('scared', 1.2); if (Math.random() < 0.5) this.say(k, pick(LINES.scared), 1.4); }
    }
    for (const c of this.chickens) if (c.a.root.position.distanceTo(pos) < r * 2 + 4) { c.panic = 2; sfx.cluck(); }
    if (this.cow.root.position.distanceTo(pos) < r * 2 + 4) sfx.moo();
  }
  onKill(b, combo) {
    if (combo >= 8 && combo % 4 === 0) {
      const near = Object.keys(this.npcs).filter(k => this.npcs[k].root.visible && this.npcs[k].dist < 30);
      if (near.length) { const k = pick(near); this.npcs[k].setPose('cheer', 1.8); this.say(k, pick(LINES.cheer), 1.6); }
    }
  }

  // ------------------------------------------------------------ animals
  wander(a, st, area, speed, dt) {
    if (!st.tgt) { st.wait -= dt; if (st.wait < 0) { st.tgt = new THREE.Vector3(area.x + rand(-area.w / 2 + 1, area.w / 2 - 1), 0, area.z + rand(-area.d / 2 + 1, area.d / 2 - 1)); } a.animate(dt, 0); return; }
    _v.subVectors(st.tgt, a.root.position).setY(0); const d = _v.length();
    if (d < 0.2) { st.tgt = null; st.wait = rand(1.5, 5); a.animate(dt, 0); return; }
    a.root.position.addScaledVector(_v.normalize(), Math.min(d, speed * dt));
    const ty = Math.atan2(_v.x, _v.z); let dy = ty - a.root.rotation.y; while (dy > Math.PI) dy -= Math.PI * 2; while (dy < -Math.PI) dy += Math.PI * 2;
    a.root.rotation.y += dy * Math.min(1, dt * 5);
    a.animate(dt, speed);
  }
  updateDog(dt) {
    const d = this.dog; const p = G.player.pos;
    const upg = G.state.upgrades.biscuit || 0;
    this.dogCool -= dt;
    // hunt pecking crows
    if (!this.dogTarget && this.dogCool <= 0 && G.director && G.director.isDay) {
      this.dogTarget = G.birds.nearest(d.root.position, 16 + upg * 3, (b) => b.state === 'peck' && !b.boss);
    }
    let tgt, spd;
    if (this.dogTarget) {
      const b = this.dogTarget;
      if (!b.alive || b.state !== 'peck') { this.dogTarget = null; }
      else {
        tgt = b.pos; spd = 7.5;
        if (Math.hypot(b.pos.x - d.root.position.x, b.pos.z - d.root.position.z) < 2.2) {
          d.bark = 1; sfx.bark();
          G.birds.scare(d.root.position, 4 + upg * 0.8, 0.85 + upg * 0.03);
          this.dogTarget = null; this.dogCool = Math.max(2, 7 - upg * 1.0);
          G.fx.floatText(d.root.position.clone().setY(1.2), 'WOOF!', 'woof', 0.8);
        }
      }
    }
    if (!tgt) {
      const side = new THREE.Vector3(Math.cos(G.player.yaw) * 1.6, 0, -Math.sin(G.player.yaw) * 1.6);
      tgt = _v.copy(p).add(side).add(new THREE.Vector3(Math.sin(G.player.yaw) * 1.2, 0, Math.cos(G.player.yaw) * 1.2));
      const dist = Math.hypot(tgt.x - d.root.position.x, tgt.z - d.root.position.z);
      spd = dist > 6 ? 8 : dist > 1.2 ? 4 : 0;
    }
    const dir = new THREE.Vector3(tgt.x - d.root.position.x, 0, tgt.z - d.root.position.z);
    const dist = dir.length();
    if (spd > 0 && dist > 0.6) {
      dir.normalize();
      d.root.position.addScaledVector(dir, Math.min(dist, spd * dt));
      const ty = Math.atan2(dir.x, dir.z); let dy = ty - d.root.rotation.y; while (dy > Math.PI) dy -= Math.PI * 2; while (dy < -Math.PI) dy += Math.PI * 2;
      d.root.rotation.y += dy * Math.min(1, dt * 7);
      G.world.collide(d.root.position, 0.35);
    } else spd = 0;
    if (dist > 40) d.root.position.set(p.x + 2, 0, p.z + 2);
    d.animate(dt, spd);
  }

  update(dt) {
    for (const k in this.npcs) if (this.npcs[k].root.visible) this.npcs[k].update(dt);
    this.updateTruck(dt);
    // Dottie calls out when the player walks by with produce
    this.dottieLineT -= dt;
    if (this.dottie.dist < 9 && this.dottieLineT < 0) { this.dottieLineT = 25; this.say('dottie', pick(LINES.dottie)); this.dottie.setPose('wave', 1.5); }
    // Earl wanders around the barn yard
    const e = this.earl;
    if (!e.path) { e.waitT -= dt; if (e.waitT < 0) { e.waitT = rand(3, 7); const pts = [[-12, -26], [-3, -25], [2, -24], [-10, -21], [-4, -20]]; const q = pick(pts); e.walkTo(q[0], q[1], 1.4); if (Math.random() < 0.15) this.say('earl', pick(LINES.earl)); } }
    // Pip runs around near the coop
    const pi = this.pip;
    if (!pi.path) { pi.waitT -= dt; if (pi.waitT < 0) { pi.waitT = rand(2, 5); const q = [[-21, 24], [-23, 20], [-19, 26], [-20, 21]]; const pp = pick(q); pi.walkTo(pp[0], pp[1], 2.4); } }
    // pie
    if (this.pie.visible) { const m = this.mabel.root; this.pie.position.copy(m.position).add(new THREE.Vector3(Math.sin(m.rotation.y) * 0.45, 1.05, Math.cos(m.rotation.y) * 0.45)); this.pie.rotation.y = m.rotation.y; }
    // animals
    this.updateDog(dt);
    const run = G.world.chickenRun;
    for (const c of this.chickens) {
      if (c.free) { this.wander(c.a, c, { x: 0, z: 2, w: 40, d: 40 }, c.panic > 0 ? 5 : 3, dt); if (Math.random() < dt * 0.5) sfx.cluck(); continue; }
      if (c.panic > 0) { c.panic -= dt; if (!c.tgt) c.tgt = new THREE.Vector3(run.x + rand(-3.5, 3.5), 0, run.z + rand(-2.5, 2.5)); this.wander(c.a, c, run, 4, dt); continue; }
      this.wander(c.a, c, run, 1.2, dt);
      if (!c.tgt) c.a.peck = (c.a.peck || 0);
    }
    if (!this.cowAbducted) this.wander(this.cow, this.cowS, G.world.cowPen, 0.8, dt);
    this.wander(this.pig, this.pigS, { x: 29, z: 27.5, w: 5, d: 4 }, 0.9, dt);
    if (Math.random() < dt * 0.02) sfx.moo();
    // bubbles
    if (this.bubbleLayer) {
      const w = innerWidth, h = innerHeight;
      for (const b of this.bubbles) {
        if (!b.on) continue;
        b.t -= dt;
        if (b.t <= 0 || !b.npc.root.visible) { b.on = false; b.el.style.display = 'none'; continue; }
        _v.copy(b.npc.root.position).setY(2.15).project(G.camera);
        const dist = b.npc.root.position.distanceTo(G.camera.position);
        if (_v.z > 1 || dist > 40) { b.el.style.display = 'none'; continue; }
        b.el.style.display = 'block';
        const sc = clamp(12 / dist, 0.55, 1.15);
        b.el.style.transform = `translate(${(_v.x * 0.5 + 0.5) * w}px, ${(-_v.y * 0.5 + 0.5) * h}px) translate(-50%, -100%) scale(${sc})`;
      }
    }
  }
}
