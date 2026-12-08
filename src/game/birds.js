// Crows! Instanced per species with shader-driven flapping/folding/pecking.
// AI: approach -> descend -> peck crops -> flee/steal; plus physics states
// for kills, grabs, throws, freezing, nets, bubbles, vortexes and the boss.
import * as THREE from 'three';
import { G, rand, randi, pick, clamp, weightedPick } from './ctx.js';
import { BIRDS, CROP } from '../data.js';
import { MAT } from '../core/materials.js';
import { buildBird, buildBossBird, BIRD_TYPES } from '../models/birds.js';
import { heightAt } from './world.js';
import { sfx } from '../core/audio.js';

export const BSCALE = 1.7;
const MAXN = { crow: 260, pigeon: 200, fatcrow: 90, magpie: 90, raven: 90, armored: 70, ninja: 70, mafia: 70, buzzard: 30, golden: 6, seagull: 90, boss: 1 };
const FEATHER = { crow: '#2a2d3a', pigeon: '#9aa4b4', fatcrow: '#2a2d3a', magpie: '#1a1d2a', raven: '#1a1c28', armored: '#2a2d3a', ninja: '#1a1a22', mafia: '#2a2a30', buzzard: '#6a4a32', golden: '#ffd23a', seagull: '#f2f2ee', boss: '#1a1c28' };
const _m = new THREE.Matrix4(), _q = new THREE.Quaternion(), _e = new THREE.Euler(0, 0, 0, 'YXZ'), _s = new THREE.Vector3(), _v = new THREE.Vector3(), _v2 = new THREE.Vector3();

let uid = 1;
// early days are gentle: crows nibble slowly and ramp up to full appetite by day 7
export const peckMult = (day) => clamp(0.3 + (day - 1) * 0.12, 0.3, 1);
class Bird {
  constructor(type) {
    this.id = uid++;
    this.type = type; this.def = BIRDS[type];
    this.pos = new THREE.Vector3(); this.vel = new THREE.Vector3();
    this.yaw = 0; this.pitch = 0; this.roll = 0; this.spin = new THREE.Vector3();
    this.state = 'approach'; this.t = 0; this.stateT = 0;
    this.flapPh = Math.random() * 6; this.flapAmp = 0.8; this.fold = 0; this.peck = 0; this.glow = 0;
    this.scale = this.def.size * BSCALE * rand(0.92, 1.08);
    const hpMul = 1 + Math.max(0, (G.state.day - 1)) * 0.04;
    this.maxHp = this.def.hp * (type === 'boss' ? 1 + G.state.day * 0.08 : hpMul); this.hp = this.maxHp;
    this.speed = this.def.speed * rand(0.9, 1.1);
    this.target = null; this.off = new THREE.Vector3(rand(-8, 8), rand(-3, 3), rand(-8, 8));
    this.burn = 0; this.frozen = 0; this.stun = 0; this.net = 0; this.carry = null; this.alive = true;
    this.hopT = rand(1, 3); this.cawT = rand(2, 8); this.landPos = new THREE.Vector3();
    this.boss = type === 'boss';
  }
  get radius() { return 0.3 * this.scale; }
  get landY() { return 0.25 * this.scale + 0.12; }
}

export class Birds {
  constructor(scene) {
    this.scene = scene;
    this.list = [];
    this.meshes = {};
    for (const t of [...BIRD_TYPES, 'boss']) {
      const geo = t === 'boss' ? buildBossBird() : buildBird(t);
      const n = MAXN[t] || 60;
      const anim = new THREE.InstancedBufferAttribute(new Float32Array(n * 4), 4);
      anim.setUsage(THREE.DynamicDrawUsage);
      geo.setAttribute('aAnim', anim);
      const m = new THREE.InstancedMesh(geo, MAT.crow, n);
      m.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
      m.count = 0; m.frustumCulled = false; m.castShadow = true;
      scene.add(m);
      this.meshes[t] = { mesh: m, anim, max: n };
    }
    this.bossBird = null;
    this.ray = new THREE.Ray();
  }

  // ------------------------------------------------------------ queries
  alive() { return this.list.filter(b => b.alive); }
  count() { let n = 0; for (const b of this.list) if (b.alive) n++; return n; }
  hostiles() { let n = 0; for (const b of this.list) if (b.alive && b.state !== 'leave') n++; return n; }
  inRadius(pos, r, out = []) {
    for (const b of this.list) if (b.alive && b.state !== 'held' && b.pos.distanceToSquared(pos) < (r + b.radius) ** 2) out.push(b);
    return out;
  }
  nearest(pos, r, filter) {
    let best = null, bd = r * r;
    for (const b of this.list) {
      if (!b.alive || b.state === 'held') continue;
      if (filter && !filter(b)) continue;
      const d = b.pos.distanceToSquared(pos);
      if (d < bd) { bd = d; best = b; }
    }
    return best;
  }
  /** Birds intersected by a ray, sorted by distance. */
  rayHits(origin, dir, maxDist, extra = 0) {
    const hits = [];
    for (const b of this.list) {
      if (!b.alive || b.state === 'held') continue;
      const r = b.radius * (b.boss ? 0.95 : 1.45) + extra;   // generous hitboxes: crows are small and fast
      _v.subVectors(b.pos, origin);
      const t = _v.dot(dir);
      if (t < 0 || t > maxDist + r) continue;
      const d2 = _v.lengthSq() - t * t;
      if (d2 < r * r) hits.push({ b, t: t - Math.sqrt(Math.max(0, r * r - d2)) });
    }
    hits.sort((a, c) => a.t - c.t);
    return hits;
  }
  /** Grab-able bird near the aim ray. */
  grabbable(origin, dir, reach = 4) {
    let best = null, bs = 1e9;
    for (const b of this.list) {
      if (!b.alive || b.boss || b.type === 'buzzard') continue;
      const ok = b.state === 'peck' || b.state === 'netted' || b.stun > 0 || (b.frozen > 0 && b.pos.y < 1.5) || (b.state === 'descend' && b.pos.y < 1.6);
      if (!ok) continue;
      _v.subVectors(b.pos, origin); const t = _v.dot(dir);
      if (t < 0 || t > reach) continue;
      const d = Math.sqrt(Math.max(0, _v.lengthSq() - t * t));
      if (d < 0.9 && d + t * 0.1 < bs) { bs = d + t * 0.1; best = b; }
    }
    return best;
  }

  // ------------------------------------------------------------ spawning
  spawn(type, opts = {}) {
    const mm = this.meshes[type];
    const n = this.list.filter(b => b.type === type).length;
    if (!mm || n >= mm.max) return null;
    const b = new Bird(type);
    if (opts.pos) b.pos.copy(opts.pos);
    else {
      const a = opts.angle ?? rand(0, Math.PI * 2), R = opts.radius ?? rand(90, 120);
      b.pos.set(Math.cos(a) * R, rand(16, 34), Math.sin(a) * R);
    }
    b.vel.set(-b.pos.x, 0, -b.pos.z).normalize().multiplyScalar(b.speed);
    b.yaw = Math.atan2(b.vel.x, b.vel.z);
    b.state = opts.state || 'approach';
    if (opts.hpMul) { b.maxHp *= opts.hpMul; b.hp = b.maxHp; }
    if (opts.scale) b.scale *= opts.scale;
    if (opts.tag) b.tag = opts.tag;
    this.list.push(b);
    if (b.boss) this.bossBird = b;
    return b;
  }
  /** Wave composition for a day. */
  pickType(day) {
    const pool = Object.keys(BIRDS).filter(k => BIRDS[k].minDay <= day);
    return weightedPick(pool, (k) => ({ crow: 10, pigeon: 5, fatcrow: 3, magpie: 2.5, raven: 2, armored: 1.6, ninja: 1.4, mafia: 1.3, buzzard: 0.5 })[k] || 0.1);
  }
  spawnFlock(n, type, angle) {
    const a = angle ?? rand(0, Math.PI * 2);
    const out = [];
    for (let i = 0; i < n; i++) {
      const b = this.spawn(type || this.pickType(G.state.day), { angle: a + rand(-0.35, 0.35), radius: rand(90, 125) });
      if (b) out.push(b);
    }
    return out;
  }

  // ------------------------------------------------------------ damage
  damage(b, dmg, o = {}) {
    if (!b.alive || b.state === 'dead') return false;
    if (b.type === 'armored' && !o.explosive && !o.crit && o.src !== 'beam') { dmg *= 0.45; if (Math.random() < 0.25) G.fx.floatText(b.pos, 'CLANK!', 'clank', 0.6); }
    if (b.frozen > 0 || b.stun > 0) dmg *= 1.5;
    if (b.state === 'bubble') dmg *= 1.2;
    b.hp -= dmg; b.glow = 1;
    if (o.burn) b.burn = Math.max(b.burn, 3), b.burnDps = Math.max(b.burnDps || 0, o.burn * (1 + (G.state.perks.hothands || 0) * 0.2));
    if (o.freeze) { b.frost = (b.frost || 0) + o.freeze; if (b.frost > 1 && !b.boss) { b.frozen = 5; b.frost = 0; if (b.state !== 'dead') this.setState(b, 'frozen'); } }
    if (!o.silent) {
      G.fx.featherHit(b.pos, FEATHER[b.type], o.explosive ? 4 : 2);
      if (!o.noNumber) G.fx.floatText(b.pos.clone().add(_v.set(0, b.radius + 0.3, 0)), (o.crit ? Math.round(dmg) + '!' : Math.round(dmg)), o.crit ? 'crit' : 'dmg', o.crit ? 0.9 : 0.7, { scale: o.crit ? 1.35 : clamp(0.8 + dmg / 300, 0.8, 1.4) });
    }
    if (o.knock && !b.boss) b.vel.addScaledVector(o.knock, 1 / Math.max(0.6, b.def.size));
    if (b.hp <= 0) { this.kill(b, o); return true; }
    // startled
    if (!b.boss && (b.state === 'peck' || b.state === 'descend') && Math.random() < 0.5) this.setState(b, 'flee');
    if (Math.random() < 0.3) sfx.caw(rand(1.1, 1.5), 0.25);
    return false;
  }
  kill(b, o = {}) {
    b.hp = 0; b.state = 'dead'; b.stateT = 0; b.glow = 1;
    const imp = o.knock ? o.knock.clone() : (o.dir ? o.dir.clone().multiplyScalar(6) : new THREE.Vector3());
    imp.y += o.explosive ? rand(6, 12) : rand(2, 5);
    if (o.explosive) imp.add(_v.set(rand(-3, 3), 0, rand(-3, 3)));
    b.vel.copy(imp);
    b.spin.set(rand(-12, 12), rand(-12, 12), rand(-12, 12));
    const style = o.style || (b.type === 'golden' ? 'gold' : b.frozen > 0 ? 'ice' : 'normal');
    G.fx.poof(b.pos, FEATHER[b.type], b.boss ? 4 : Math.max(0.9, b.def.size), style);
    sfx.poof(b.def.size > 1.3);
    if (Math.random() < 0.6) sfx.caw(rand(1.4, 1.9), 0.3);
    if (b.target) { b.target.targetedBy = Math.max(0, b.target.targetedBy - 1); b.target = null; }
    if (b.carry) { G.state.produce[b.carry] = (G.state.produce[b.carry] || 0) + 1; G.fx.floatText(b.pos, `RECOVERED ${CROP[b.carry].icon}`, 'harvest', 1.2); b.carry = null; }
    G.progress && G.progress.onKill(b, o);
    if (b.boss) this.bossDeath(b);
  }
  bossDeath(b) {
    for (let i = 0; i < 8; i++) setTimeout(() => G.combat && G.fx.explosion(b.pos.clone().add(_v.set(rand(-4, 4), rand(-2, 3), rand(-4, 4))), 7, i % 2 ? 'firework' : 'normal'), i * 140);
    G.fx.confettiBurst(b.pos, 80, 10);
    this.bossBird = null;
  }
  /** Scare birds within a radius (they flee). */
  scare(pos, radius, chance = 1) {
    for (const b of this.list) {
      if (!b.alive || b.boss) continue;
      if ((b.state === 'peck' || b.state === 'descend' || b.state === 'approach') && b.pos.distanceTo(pos) < radius && Math.random() < chance) this.setState(b, 'flee', pos);
    }
  }
  leaveAll() { for (const b of this.list) if (b.alive && !['dead', 'held', 'thrown'].includes(b.state)) this.setState(b, 'leave'); }

  setState(b, s, from) {
    if (b.state === 'dead') return;
    if (b.target && s !== 'peck' && s !== 'descend') { b.target.targetedBy = Math.max(0, b.target.targetedBy - 1); b.target = null; }
    b.state = s; b.stateT = 0;
    if (s === 'flee') {
      const away = _v.subVectors(b.pos, from || G.player.pos).setY(0).normalize();
      if (away.lengthSq() < 0.1) away.set(rand(-1, 1), 0, rand(-1, 1)).normalize();
      b.fleeDir = away.clone(); b.fleeT = rand(2, 3.5);
      b.vel.y = Math.max(b.vel.y, 5);
      if (Math.random() < 0.4) sfx.caw(rand(1.2, 1.6), 0.25);
    }
    if (s === 'leave') { b.fleeDir = _v.set(b.pos.x, 0, b.pos.z).normalize().clone(); if (b.fleeDir.lengthSq() < 0.1) b.fleeDir.set(1, 0, 0); }
  }

  // ------------------------------------------------------------ steering
  steer(b, tx, ty, tz, speed, dt, turn = 2.5) {
    _v.set(tx - b.pos.x, ty - b.pos.y, tz - b.pos.z);
    const d = _v.length();
    if (d > 0.001) _v.multiplyScalar(speed / d);
    const k = Math.min(1, dt * turn);
    b.vel.lerp(_v, k);
    return d;
  }
  orient(b, dt) {
    const v = b.vel; const h = Math.hypot(v.x, v.z);
    if (h > 0.3) {
      const ny = Math.atan2(v.x, v.z);
      let dy = ny - b.yaw; while (dy > Math.PI) dy -= Math.PI * 2; while (dy < -Math.PI) dy += Math.PI * 2;
      b.yaw += dy * Math.min(1, dt * 6);
      b.roll += (clamp(-dy * 2.2, -0.9, 0.9) - b.roll) * Math.min(1, dt * 4);
    } else b.roll *= 0.9;
    const tp = -Math.atan2(v.y, Math.max(h, 0.5)) * 0.7;
    b.pitch += (tp - b.pitch) * Math.min(1, dt * 5);
  }

  // ------------------------------------------------------------ update
  update(dt) {
    const farm = G.farm;
    const day = G.director ? G.director.isDay : true;
    for (let i = this.list.length - 1; i >= 0; i--) {
      const b = this.list[i];
      if (!b.alive) { this.list.splice(i, 1); continue; }
      b.t += dt; b.stateT += dt;
      b.glow = Math.max(0, b.glow - dt * 6);
      // status effects
      if (b.burn > 0 && b.state !== 'dead') {
        b.burn -= dt;
        if (Math.random() < dt * 14) G.fx.flame(b.pos, _v.set(rand(-0.5, 0.5), 1.5, rand(-0.5, 0.5)), 0.35 * b.def.size);
        if (Math.random() < dt * 4) G.fx.smokePuff(b.pos, 1, 0.3, '#5a5a5a', 0.5, 0.8);
        b.burnT = (b.burnT || 0) + dt;
        if (b.burnT > 0.25) { b.burnT = 0; this.damage(b, (b.burnDps || 10) * 0.25, { src: 'fire', silent: true, noNumber: true }); }
        if (b.state === 'peck' || b.state === 'descend') this.setState(b, 'flee');
      }
      if (b.stun > 0) { b.stun -= dt; if (Math.random() < dt * 5) G.fx.sparkle(b.pos.clone().setY(b.pos.y + b.radius + 0.2), '#ffe066', 1, 0.2, 0.25); }
      if (b.state !== 'peck' && b.state !== 'dead' && !b.boss) {
        b.cawT -= dt; if (b.cawT < 0) { b.cawT = rand(4, 12); if (b.pos.distanceTo(G.player.pos) < 45) sfx.caw(rand(0.85, 1.15) / Math.sqrt(b.def.size), 0.12); }
      }
      if (b.boss) { this.updateBoss(b, dt); continue; }
      switch (b.state) {
        case 'approach': {
          if (!day) { this.setState(b, 'leave'); break; }
          if (!b.noTarget && (!b.target || !b.target.crop)) {
            if (b.target) b.target.targetedBy = Math.max(0, b.target.targetedBy - 1);
            b.target = farm.pickTarget(b.pos);
            if (b.target) b.target.targetedBy++;
          }
          let tx, ty, tz;
          if (b.target) { tx = b.target.x + b.off.x; ty = 7 + b.off.y; tz = b.target.z + b.off.z; }
          else { const a = b.t * 0.3 + b.id; tx = Math.cos(a) * 18; ty = 14 + b.off.y; tz = Math.sin(a) * 18; }
          const d = this.steer(b, tx, ty, tz, b.speed, dt, 1.6);
          b.off.multiplyScalar(1 - dt * 0.15);
          if (b.target && Math.hypot(b.pos.x - b.target.x, b.pos.z - b.target.z) < 14) {
            b.state = 'descend'; b.stateT = 0;
            b.landPos.set(b.target.x + rand(-0.45, 0.45), b.landY, b.target.z + rand(-0.45, 0.45));
          }
          if (!b.target && b.stateT > 25) this.setState(b, 'leave');
          if (d < 2 && !b.target) b.off.set(rand(-8, 8), rand(-3, 3), rand(-8, 8));
          this.flap(b, dt, 1);
          break;
        }
        case 'descend': {
          if (!b.target || !b.target.crop) { this.setState(b, 'approach'); break; }
          const d = this.steer(b, b.landPos.x, b.landPos.y, b.landPos.z, Math.max(3, b.speed * 0.8), dt, 3.2);
          this.flap(b, dt, b.pos.y > 3 ? 0.35 : 1.4);
          if (d < 0.5) { b.state = 'peck'; b.stateT = 0; b.vel.set(0, 0, 0); b.pos.copy(b.landPos); G.fx.dust(b.pos.clone().setY(0.15), 2, 0.25); }
          if (G.defenses && G.defenses.scareAt(b.pos, dt * 0.6)) this.setState(b, 'flee');
          break;
        }
        case 'peck': {
          const p = b.target;
          if (!day) { this.setState(b, 'leave'); break; }
          if (!p || !p.crop) {
            const ate = p && p.eaten && b.ateIt;
            if (ate && Math.random() < 0.6) { b.carry = b.carry || b.lastCrop; this.setState(b, 'flee'); b.fleeT = 99; G.fx.floatText(b.pos.clone().setY(b.pos.y + 0.8), 'STOLEN!', 'bad', 1); break; }
            const np = farm.pickTarget(b.pos);
            if (np && Math.hypot(np.x - b.pos.x, np.z - b.pos.z) < 8) { b.target = np; np.targetedBy++; b.state = 'descend'; b.landPos.set(np.x + rand(-0.4, 0.4), b.landY, np.z + rand(-0.4, 0.4)); b.vel.y = 4; }
            else this.setState(b, 'approach');
            break;
          }
          b.fold = Math.min(1, b.fold + dt * 5);
          b.flapAmp *= 0.9;
          // face the crop
          const ty = Math.atan2(p.x - b.pos.x, p.z - b.pos.z);
          let dy = ty - b.yaw; while (dy > Math.PI) dy -= Math.PI * 2; while (dy < -Math.PI) dy += Math.PI * 2;
          b.yaw += dy * Math.min(1, dt * 5);
          b.pitch += (0.25 - b.pitch) * Math.min(1, dt * 6); b.roll *= 0.9;
          const pk = Math.max(0, Math.sin(b.t * 9 + b.id));
          b.peck = pk * pk;
          // pecking damage
          const mult = ((G.events && G.events.birdRage) || 1) * peckMult(G.state.day) * (b.tutorial ? 0.35 : 1);
          b.lastCrop = p.crop;
          if (farm.damage(p, b.def.peck * dt * mult)) b.ateIt = true;
          if (Math.random() < dt * 0.8) G.fx.chunk.spawn({ x: p.x + rand(-0.2, 0.2), y: 0.3, z: p.z + rand(-0.2, 0.2), vx: rand(-1, 1), vy: rand(1.5, 3), vz: rand(-1, 1), g: 10, life: 0.8, s0: 0.04, curve: 2, r: 0.4, gg: 0.75, b: 0.25 });
          // hop around
          b.hopT -= dt;
          if (b.hopT < 0) { b.hopT = rand(1.5, 4); b.hop = 0.35; b.hopFrom = b.pos.clone(); b.hopTo = new THREE.Vector3(p.x + rand(-0.5, 0.5), b.landY, p.z + rand(-0.5, 0.5)); }
          if (b.hop > 0) { b.hop -= dt; const k = 1 - b.hop / 0.35; b.pos.lerpVectors(b.hopFrom, b.hopTo, k); b.pos.y = b.landY + Math.sin(k * Math.PI) * 0.35; b.fold = 0.5; b.flapPh += dt * 30; b.flapAmp = 0.6; }
          if (G.defenses && G.defenses.scareAt(b.pos, dt)) this.setState(b, 'flee');
          break;
        }
        case 'flee': {
          const dir = b.fleeDir;
          _v2.set(b.pos.x + dir.x * 20, Math.max(b.pos.y + 4, 14), b.pos.z + dir.z * 20);
          this.steer(b, _v2.x, _v2.y, _v2.z, b.speed * 1.25, dt, 3);
          this.flap(b, dt, 1.6);
          b.fold = Math.max(0, b.fold - dt * 6);
          if (b.carry) { if (Math.hypot(b.pos.x, b.pos.z) > 105) { G.progress && G.progress.cropStolen(b.carry); b.alive = false; } }
          else if (b.stateT > b.fleeT) this.setState(b, day ? 'approach' : 'leave');
          break;
        }
        case 'leave': {
          const dir = b.fleeDir;
          this.steer(b, b.pos.x + dir.x * 30, 30, b.pos.z + dir.z * 30, b.speed * 1.1, dt, 1.5);
          this.flap(b, dt, 1.2); b.fold = Math.max(0, b.fold - dt * 4);
          if (Math.hypot(b.pos.x, b.pos.z) > 130) b.alive = false;
          break;
        }
        case 'dead': {
          b.vel.y -= 22 * dt;
          b.vel.multiplyScalar(1 - dt * 0.4);
          b.pos.addScaledVector(b.vel, dt);
          b.yaw += b.spin.y * dt; b.pitch += b.spin.x * dt; b.roll += b.spin.z * dt;
          b.fold = 0.3; b.flapAmp = 1.2; b.flapPh += dt * 20;
          const gy = heightAt(b.pos.x, b.pos.z) + 0.2;
          if (b.pos.y < gy || b.stateT > 2.5) {
            G.fx.poof(b.pos.clone().setY(Math.max(b.pos.y, gy)), FEATHER[b.type], Math.max(0.7, b.def.size * 0.7));
            G.fx.dust(b.pos.clone().setY(gy), 3, 0.5);
            b.alive = false;
          }
          break;
        }
        case 'held': {
          b.flapPh += dt * 34; b.flapAmp = 1.0; b.fold = 0; b.peck = 0.5 + Math.sin(b.t * 20) * 0.5;
          if (Math.random() < dt * 2) sfx.caw(rand(1.4, 1.8), 0.2);
          break;
        }
        case 'thrown': {
          b.vel.y -= 14 * dt; b.pos.addScaledVector(b.vel, dt);
          b.yaw += 14 * dt; b.pitch += 9 * dt;
          b.flapPh += dt * 40; b.flapAmp = 1;
          const hits = this.inRadius(b.pos, 1.3).filter(x => x !== b);
          if (hits.length || b.pos.y < 0.3 || b.stateT > 3) {
            G.fx.explosion(b.pos, 3.5, 'egg'); G.fx.poof(b.pos, FEATHER[b.type], 1.6);
            for (const h of this.inRadius(b.pos, 3.5)) if (h !== b) this.damage(h, 90, { explosive: true, knock: _v.subVectors(h.pos, b.pos).normalize().multiplyScalar(8).clone(), src: 'throw' });
            this.kill(b, { src: 'throw', style: 'normal', thrown: true });
            G.progress && G.progress.track('crowbowl', 1);
          }
          break;
        }
        case 'frozen': {
          b.frozen -= dt; b.flapAmp = 0; b.fold = 0.2;
          if (b.pos.y > b.landY) { b.vel.y -= 9 * dt; b.vel.x *= 0.95; b.vel.z *= 0.95; b.pos.addScaledVector(b.vel, dt); if (b.pos.y < b.landY) { b.pos.y = b.landY; b.vel.set(0, 0, 0); G.fx.ice(b.pos, 4); } }
          if (b.frozen <= 0) this.setState(b, 'flee');
          break;
        }
        case 'netted': {
          b.net -= dt; b.fold = 0.7; b.flapPh += dt * 24; b.flapAmp = 0.35;
          if (b.pos.y > b.landY) { b.vel.y -= 14 * dt; b.pos.addScaledVector(b.vel, dt); if (b.pos.y < b.landY) { b.pos.y = b.landY; b.vel.set(0, 0, 0); G.fx.dust(b.pos, 2, 0.3); } }
          if (b.net <= 0) this.setState(b, 'flee');
          break;
        }
        case 'bubble': {
          b.vel.set(Math.sin(b.t * 2) * 0.5, 2.2, Math.cos(b.t * 1.7) * 0.5); b.pos.addScaledVector(b.vel, dt);
          b.flapPh += dt * 20; b.flapAmp = 0.5; b.yaw += dt * 2;
          if (b.bubbleMesh) { b.bubbleMesh.position.copy(b.pos); b.bubbleMesh.scale.setScalar(b.radius * 2.6 * (1 + Math.sin(b.t * 6) * 0.04)); }
          if (b.stateT > 3) { if (b.bubbleMesh) b.bubbleMesh.visible = false; G.fx.explosion(b.pos, 2, 'bubble'); this.kill(b, { src: 'bubble', style: 'normal' }); }
          break;
        }
        case 'vortex': {
          const c = b.vortexC;
          _v.subVectors(c, b.pos); const d = _v.length();
          _v2.set(-_v.z, 0, _v.x).normalize().multiplyScalar(8);
          b.vel.lerp(_v.normalize().multiplyScalar(Math.min(14, 4 + 30 / Math.max(1, d))).add(_v2), Math.min(1, dt * 4));
          b.pos.addScaledVector(b.vel, dt);
          b.yaw += dt * 10; b.roll += dt * 7; b.flapPh += dt * 30;
          if (b.stateT > (b.vortexT || 3)) this.setState(b, 'flee');
          break;
        }
        case 'stunned': {
          b.vel.multiplyScalar(0.9); b.pos.addScaledVector(b.vel, dt);
          b.yaw += dt * 6; this.flap(b, dt, 0.6);
          if (b.stun <= 0) this.setState(b, 'flee');
          break;
        }
      }
      if (b.state === 'approach' || b.state === 'descend' || b.state === 'flee' || b.state === 'leave') {
        if (b.stun > 0 && b.state !== 'stunned') { b.state = 'stunned'; }
        b.pos.addScaledVector(b.vel, dt);
        if (b.pos.y < 0.6 && b.state !== 'descend') b.pos.y = 0.6;
        this.orient(b, dt);
        if (b.state !== 'descend') b.fold = Math.max(0, b.fold - dt * 4);
      }
      if (b.state === 'dead' || b.state === 'thrown') { /* euler already spun */ }
    }
    this.render(dt);
  }
  flap(b, dt, effort) {
    b.flapPh += dt * (10 + effort * 10) * (1 / Math.sqrt(b.def.size));
    const target = effort * 0.75;
    b.flapAmp += (target - b.flapAmp) * Math.min(1, dt * 4);
    b.fold = Math.max(0, b.fold - dt * 4);
    b.peck *= 0.9;
  }

  // ------------------------------------------------------------ boss
  updateBoss(b, dt) {
    b.bossT = (b.bossT || 0) + dt;
    if (b.state === 'dead') {
      b.vel.y -= 12 * dt; b.pos.addScaledVector(b.vel, dt); b.roll += dt * 3; b.pitch += dt * 2;
      if (b.pos.y < 2) { G.fx.explosion(b.pos, 16, 'firework'); G.fx.poof(b.pos, '#1a1c28', 5); b.alive = false; }
      this.flap(b, dt, 0.3); return;
    }
    if (b.state === 'stunned' || b.state === 'frozen' || b.state === 'netted' || b.state === 'bubble' || b.state === 'vortex') b.state = 'bossCircle';
    if (!b.phase) { b.phase = 'enter'; b.pos.set(0, 40, -110); }
    const ph = b.phase;
    if (ph === 'enter') {
      const d = this.steer(b, 0, 22, -10, b.speed * 3, dt, 1.2);
      if (d < 6) { b.phase = 'circle'; b.phaseT = 0; sfx.bossRoar(); G.shake = 0.6; }
    } else if (ph === 'circle') {
      b.phaseT += dt;
      const a = b.bossT * 0.22;
      this.steer(b, Math.cos(a) * 24, 20 + Math.sin(b.bossT * 0.7) * 3, Math.sin(a) * 24, b.speed * 2.2, dt, 1.4);
      if (b.phaseT > 7) { b.phaseT = 0; b.phase = pick(['swoop', 'summon', 'eggs']); b.swoopTarget = G.farm.pickTarget(b.pos); if (b.phase === 'summon') { sfx.bossRoar(); G.hud && G.hud.banner('BARON VON BEAK CALLS HIS GOONS!', 'boss', 2); } }
    } else if (ph === 'swoop') {
      b.phaseT += dt;
      const t = b.swoopTarget;
      if (!t) { b.phase = 'circle'; } else {
        const d = this.steer(b, t.x, 2.5, t.z, b.speed * 3.6, dt, 2.2);
        if (d < 3 || b.phaseT > 6) {
          for (const p of G.farm.plotsNear(t.pos, 3.5)) G.farm.damage(p, 45);
          G.fx.dust(t.pos, 10, 1.2); G.shake = 0.5; sfx.caw(0.5, 0.6);
          b.phase = 'climb'; b.phaseT = 0;
        }
      }
    } else if (ph === 'climb') {
      b.phaseT += dt;
      this.steer(b, b.pos.x * 0.5, 24, b.pos.z * 0.5, b.speed * 2.5, dt, 2);
      if (b.phaseT > 2.5) b.phase = 'circle';
    } else if (ph === 'summon') {
      b.phaseT += dt;
      this.steer(b, 0, 26, 0, b.speed * 1.2, dt, 1.5);
      if (b.phaseT > 1 && !b.summoned) { b.summoned = true; for (let i = 0; i < 6 + G.state.day / 2; i++) { const m = this.spawn(pick(['crow', 'crow', 'fatcrow', 'raven']), { pos: b.pos.clone().add(_v.set(rand(-4, 4), rand(-2, 2), rand(-4, 4))), state: 'approach' }); } }
      if (b.phaseT > 2.5) { b.phase = 'circle'; b.summoned = false; }
    } else if (ph === 'eggs') {
      b.phaseT += dt;
      const a = b.bossT * 0.35;
      this.steer(b, Math.cos(a) * 10, 18, Math.sin(a) * 10, b.speed * 2, dt, 1.5);
      b.eggT = (b.eggT || 0) - dt;
      if (b.eggT < 0) { b.eggT = 0.45; G.combat && G.combat.bossEgg(b.pos.clone()); }
      if (b.phaseT > 5) b.phase = 'circle';
    }
    b.pos.addScaledVector(b.vel, dt);
    this.orient(b, dt);
    this.flap(b, dt, ph === 'swoop' ? 0.3 : 0.9);
    b.flapPh -= dt * 8;
  }

  // ------------------------------------------------------------ render
  render() {
    for (const k in this.meshes) this.meshes[k].mesh.count = 0;
    for (const b of this.list) {
      if (!b.alive) continue;
      const M = this.meshes[b.type]; const m = M.mesh;
      const i = m.count; if (i >= M.max) continue;
      _e.set(b.pitch, b.yaw, b.roll, 'YXZ');
      _q.setFromEuler(_e);
      let sc = b.scale;
      if (b.glow > 0.5) sc *= 1 + (b.glow - 0.5) * 0.25;
      _m.compose(b.pos, _q, _s.set(sc, sc, sc));
      m.setMatrixAt(i, _m);
      const flap = b.state === 'peck' || b.state === 'frozen' ? 0 : Math.sin(b.flapPh) * b.flapAmp * 0.95 + 0.1;
      const glow = b.frozen > 0 ? 0.45 : b.glow;
      M.anim.setXYZW(i, flap, b.fold, b.peck, glow);
      m.count++;
    }
    for (const k in this.meshes) { const M = this.meshes[k]; M.mesh.instanceMatrix.needsUpdate = true; M.anim.needsUpdate = true; }
  }

  clear() { for (const b of this.list) { if (b.bubbleMesh) b.bubbleMesh.visible = false; } this.list.length = 0; this.bossBird = null; }
}
