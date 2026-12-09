// Placeable defenses: ghost placement, permits, and the AI for every type
// (scarecrows, sprinklers, turrets, zappers, flamers, rockets, nets, tesla,
// mortar, flak, lasers, decoy pie stands, missile silo, doom beam).
import * as THREE from 'three';
import { G, rand, pick, clamp } from './ctx.js';
import { ITEMS, DEFENSES } from '../data.js';
import { buildDefense } from '../models/weapons.js';
import { sfx } from '../core/audio.js';
import { FIELD } from './world.js';
import { ic } from '../ui/ic.js';

const _v = new THREE.Vector3(), _v2 = new THREE.Vector3();
const ghostOk = new THREE.MeshBasicMaterial({ color: '#5aff7a', transparent: true, opacity: 0.45, depthWrite: false });
const ghostBad = new THREE.MeshBasicMaterial({ color: '#ff4a3a', transparent: true, opacity: 0.45, depthWrite: false });

export class Defenses {
  constructor(scene) {
    this.scene = scene; this.list = [];
    this.ghost = null; this.ghostId = null; this.ghostOn = false; this.ghostValid = false;
    this.rangeRing = new THREE.Mesh(new THREE.RingGeometry(0.96, 1, 64), new THREE.MeshBasicMaterial({ color: '#ffffff', transparent: true, opacity: 0.5, depthWrite: false, side: THREE.DoubleSide }));
    this.rangeRing.rotation.x = -Math.PI / 2; this.rangeRing.visible = false; scene.add(this.rangeRing);
    for (const d of G.state.defPlaced || []) if (ITEMS[d.id]) this.add(d.id, d.x, d.z, d.ry, true);
  }
  get maxPlaced() { return 4 + (G.state.upgrades.permit || 0) * 2; }

  add(id, x, z, ry = 0, silent = false) {
    const def = ITEMS[id];
    const g = buildDefense(def);
    g.position.set(x, 0, z); g.rotation.y = ry;
    g.traverse(o => { if (o.isMesh) { o.castShadow = true; o.receiveShadow = true; } });
    const head = g.userData.head; if (head) head.rotation.order = 'YXZ';
    this.scene.add(g);
    const d = { id, def, g, head, pos: new THREE.Vector3(x, 0, z), ry, cool: rand(0, 1), t: rand(0, 10), target: null, yaw: 0, pitch: 0, wiggle: 0, alt: 0, spin: 0 };
    this.list.push(d);
    if (def.type === 'decoy') { G.events.decoys = G.events.decoys || []; G.events.decoys.push(d.pos); }
    if (!silent) { sfx.buy(); G.fx.dust(d.pos, 6, 0.7); G.fx.sparkle(d.pos.clone().setY(1), '#fff2a0', 10, 0.8); }
    this.save();
    return d;
  }
  remove(d) {
    this.scene.remove(d.g);
    this.list.splice(this.list.indexOf(d), 1);
    if (d.def.type === 'decoy' && G.events.decoys) G.events.decoys = G.events.decoys.filter(p => p !== d.pos);
    this.save();
  }
  save() { G.state.defPlaced = this.list.map(d => ({ id: d.id, x: +d.pos.x.toFixed(2), z: +d.pos.z.toFixed(2), ry: +d.ry.toFixed(2) })); }

  // ------------------------------------------------------------ placement
  setGhost(on) {
    this.ghostOn = on;
    if (!on) { if (this.ghost) this.ghost.visible = false; this.rangeRing.visible = false; return; }
    const id = G.player.selDefense();
    if (id !== this.ghostId) {
      if (this.ghost) this.scene.remove(this.ghost);
      this.ghost = null; this.ghostId = id;
      if (id) {
        this.ghost = buildDefense(ITEMS[id]);
        this.ghost.traverse(o => { if (o.isMesh) { o.material = ghostOk; o.castShadow = false; } });
        this.scene.add(this.ghost);
      }
    }
  }
  updateGhost() {
    if (!this.ghostOn || !this.ghost) { this.rangeRing.visible = false; return; }
    const r = G.player.ray;
    if (r.direction.y > -0.03) { this.ghost.visible = false; this.rangeRing.visible = false; this.ghostValid = false; return; }
    let t = -r.origin.y / r.direction.y; t = Math.min(t, 12);
    const p = r.origin.clone().addScaledVector(r.direction, t); p.y = 0;
    this.ghost.visible = true; this.ghost.position.copy(p); this.ghost.rotation.y = G.player.yaw;
    const def = ITEMS[this.ghostId];
    let ok = true; this.reason = '';
    if (this.list.length >= this.maxPlaced) { ok = false; this.reason = `Defense limit reached (${this.maxPlaced}). Upgrade your Defense Permit!`; }
    for (const d of this.list) if (d.pos.distanceTo(p) < 1.6) { ok = false; this.reason = 'Too close to another defense'; }
    for (const c of G.world.colliders) if (p.x > c.minX - 0.4 && p.x < c.maxX + 0.4 && p.z > c.minZ - 0.4 && p.z < c.maxZ + 0.4) { ok = false; this.reason = 'Blocked'; }
    if (Math.hypot(p.x, p.z) > 48) { ok = false; this.reason = 'Too far from the farm'; }
    const onField = Math.abs(p.x) < FIELD.cols * FIELD.step / 2 + 0.1 && p.z < FIELD.zSouth + 1.1 && p.z > FIELD.zSouth - FIELD.rows * FIELD.step + 1.1;
    if (onField && !(def.type === 'scare' || def.type === 'water')) { ok = false; this.reason = 'Only scarecrows and sprinklers fit on the field'; }
    this.ghostValid = ok;
    const mat = ok ? ghostOk : ghostBad;
    this.ghost.traverse(o => { if (o.isMesh) o.material = mat; });
    this.rangeRing.visible = !!def.range; this.rangeRing.position.set(p.x, 0.08, p.z); this.rangeRing.scale.setScalar(def.range || 1);
    this.rangeRing.material.color.set(ok ? '#ffffff' : '#ff6a5a');
  }
  place() {
    const id = this.ghostId;
    if (!id) { sfx.error(); G.hud.toast(`No defenses in your inventory! Buy some at the Armory ${ic('hammer')}`, 'warn'); return; }
    if (!this.ghostValid) { sfx.error(); G.hud.toast(this.reason || 'Can\'t place here', 'warn'); return; }
    G.state.defInv[id]--;
    this.add(id, this.ghost.position.x, this.ghost.position.z, G.player.yaw);
    G.progress.track('place', 1);
    const next = G.player.selDefense();
    G.player.refreshVM(); this.setGhost(true); G.hud.refreshHotbar();
    if (!next) G.hud.toast('All defenses placed!', 'ok');
  }
  focused(ray) {
    let best = null, bd = 1.3;
    for (const d of this.list) {
      _v.subVectors(d.pos, ray.origin).setY(d.pos.y + 1 - ray.origin.y);
      const t = _v.dot(ray.direction); if (t < 0 || t > 5) continue;
      const dist = Math.sqrt(Math.max(0, _v.lengthSq() - t * t));
      if (dist < bd) { bd = dist; best = d; }
    }
    return best;
  }
  pickupFocused() {
    const d = this.focused(G.player.ray);
    if (!d) return;
    this.remove(d);
    G.state.defInv[d.id] = (G.state.defInv[d.id] || 0) + 1;
    sfx.click(); G.hud.toast(`Picked up ${d.def.name}`, 'ok'); G.hud.refreshHotbar();
    if (G.player.slot === 6) { G.player.refreshVM(); this.setGhost(true); }
  }

  /** Called by crows: chance of being scared by scarecrows/the dog. */
  scareAt(pos, k) {
    for (const d of this.list) {
      if (d.def.type !== 'scare') continue;
      if (Math.hypot(d.pos.x - pos.x, d.pos.z - pos.z) < d.def.range && Math.random() < k * (d.def.m.deluxe ? 1.1 : 0.7)) { d.wiggle = 1; return true; }
    }
    return false;
  }

  // ------------------------------------------------------------ AI
  muzzle(d) {
    const h = d.head || d.g;
    h.updateWorldMatrix(true, false);
    return _v2.set(0, 0, d.g.userData.muzzleZ || -0.6).applyMatrix4(h.matrixWorld).clone();
  }
  acquire(d, range, pred) {
    let best = null, bs = -1e9;
    const from = _v.copy(d.pos).setY(d.g.userData.headY || 1);
    for (const b of G.birds.list) {
      if (!b.alive || b.state === 'dead' || b.state === 'held' || b.state === 'thrown') continue;
      if (pred && !pred(b)) continue;
      const dist = b.pos.distanceTo(from); if (dist > range) continue;
      let s = -dist + (b.state === 'peck' ? 25 : 0) + (b.state === 'descend' ? 10 : 0) + (b.boss ? 15 : 0) + (b === d.target ? 6 : 0);
      if (d.def.id === 'sniperNest') s = b.hp + (b.boss ? 1e4 : 0);
      if (s > bs) { bs = s; best = b; }
    }
    return best;
  }
  aim(d, b, dt) {
    if (!d.head) return true;
    const hy = d.g.userData.headY || 1;
    _v.subVectors(b.pos, d.pos.clone().setY(hy));
    const ty = Math.atan2(-_v.x, -_v.z) - d.ry;
    const tp = Math.atan2(_v.y, Math.hypot(_v.x, _v.z));
    let dy = ty - d.yaw; while (dy > Math.PI) dy -= Math.PI * 2; while (dy < -Math.PI) dy += Math.PI * 2;
    d.yaw += dy * Math.min(1, dt * 10); d.pitch += (clamp(tp, -0.3, 1.3) - d.pitch) * Math.min(1, dt * 10);
    d.head.rotation.y = d.yaw; d.head.rotation.x = d.pitch;
    return Math.abs(dy) < 0.25;
  }
  update(dt) {
    const tm = 1 + (G.state.perks.tinker || 0) * 0.12;
    const night = G.director && !G.director.isDay;
    for (const d of this.list) {
      const def = d.def; d.t += dt; d.cool -= dt * tm;
      if (d.wiggle > 0) { d.wiggle -= dt * 2; d.g.rotation.z = Math.sin(d.t * 30) * 0.06 * d.wiggle; } else d.g.rotation.z = 0;
      if (night) { if (d.head && def.type !== 'water') d.head.rotation.y += dt * 0.3; continue; }
      switch (def.type) {
        case 'scare': d.g.rotation.z += Math.sin(d.t * 1.3) * 0.015; break;
        case 'water': {
          if (d.head) d.head.rotation.y += dt * (def.m.mega ? 3 : 2);
          const a = d.t * (def.m.mega ? 3 : 2);
          for (let k = 0; k < (def.m.mega ? 3 : 2); k++) {
            const aa = a + k * Math.PI * 2 / (def.m.mega ? 3 : 2);
            G.fx.glow.spawn({ x: d.pos.x, y: def.m.mega ? 1.4 : 0.8, z: d.pos.z, vx: Math.sin(aa) * def.range * 0.9, vy: 2.5, vz: Math.cos(aa) * def.range * 0.9, g: 9.8, life: 0.5, s0: 0.12, s1: 0.08, r: 0.55, gg: 0.82, b: 1, fade: 0.5 });
          }
          if (d.cool <= 0) { d.cool = 1; for (const p of G.farm.plotsNear(d.pos, def.range + 1)) G.farm.water(p, def.rate); }
          break;
        }
        case 'gun': {
          const b = d.target = this.acquire(d, def.range);
          if (d.def.m.t === 'gatlingtower' && d.head) { d.spin = clamp(d.spin + (b ? dt * 2 : -dt), 0, 1); if (d.head.userData && d.head.userData.spinner) d.head.userData.spinner.rotation.z += d.spin * dt * 40; }
          if (!b) break;
          const ready = this.aim(d, b, dt);
          if (ready && d.cool <= 0) {
            d.cool = 1 / def.rate;
            const m = this.muzzle(d);
            const dir = b.pos.clone().add(_v.set(rand(-0.2, 0.2), rand(-0.2, 0.2), rand(-0.2, 0.2))).sub(m).normalize();
            G.combat.fire({ id: def.id, dmg: def.dmg, cat: def.id === 'sniperNest' ? 'Sniper' : def.id === 'gatlingtower' ? 'Minigun' : 'Rifle', range: def.range + 5, pierce: def.id === 'sniperNest' ? 3 : 1, spread: 0 }, m.clone(), [dir], m, 'turret');
            G.fx.muzzle(m, '#ffd27a', def.id === 'sniperNest' ? 1.6 : 0.8);
            d.recoil = 1;
          }
          break;
        }
        case 'zap': {
          if (d.cool > 0) break;
          const b = this.acquire(d, def.range);
          if (!b) break;
          d.cool = 1 / def.rate;
          const top = d.pos.clone().setY(2.2);
          G.fx.lightning(top, b.pos, '#9adfff', 0.1, 6);
          G.birds.damage(b, def.dmg * tm, { src: 'turret' }); sfx.zap();
          break;
        }
        case 'flame': {
          const b = this.acquire(d, def.range);
          if (!b) break;
          this.aim(d, b, dt);
          const m = this.muzzle(d); const dir = b.pos.clone().sub(m).normalize();
          for (let k = 0; k < 3; k++) G.fx.flame(m, dir.clone().add(_v.set(rand(-0.08, 0.08), rand(-0.05, 0.08), rand(-0.08, 0.08))).multiplyScalar(def.range * 1.3), 0.45);
          for (const o of G.birds.inRadius(b.pos, 2.2)) G.birds.damage(o, def.dmg * def.rate * dt * tm, { src: 'turret', burn: def.burn, silent: true, noNumber: true });
          if (Math.random() < dt * 8) sfx.shot('flame', 0.4);
          break;
        }
        case 'rocket': {
          const b = this.acquire(d, def.range);
          if (!b) break;
          if (d.head) this.aim(d, b, dt);
          if (d.cool <= 0) {
            d.cool = 1 / def.rate;
            const n = def.salvo || 1;
            for (let k = 0; k < n; k++) {
              const m = def.m.t === 'silo' ? d.pos.clone().add(_v.set(rand(-0.6, 0.6), 2.2, rand(-0.6, 0.6))) : this.muzzle(d);
              const v = def.m.t === 'silo' ? new THREE.Vector3(rand(-2, 2), 30, rand(-2, 2)) : b.pos.clone().sub(m).normalize().multiplyScalar(34);
              const p = G.combat.spawnProj(def.m.t === 'silo' ? 'missile' : 'rocket', m, v, { dmg: def.dmg * tm, radius: def.radius, homing: def.m.t === 'silo' ? 3 : 2.2, owner: 'turret', src: 'turret', life: 7 });
              p.preferTarget = b;
            }
            sfx.shot('launcher', 0.5);
          }
          break;
        }
        case 'net': {
          const b = this.acquire(d, def.range, (x) => !x.boss && x.state !== 'netted');
          if (!b) break;
          const ready = this.aim(d, b, dt);
          if (ready && d.cool <= 0) {
            d.cool = 1 / def.rate;
            const m = this.muzzle(d);
            G.combat.spawnProj('net', m, b.pos.clone().sub(m).normalize().multiplyScalar(30), { dmg: def.dmg * tm, radius: 4, owner: 'turret', homing: 2 });
            sfx.shot('thump', 0.5);
          }
          break;
        }
        case 'tesla': {
          if (d.cool > 0) break;
          const b = this.acquire(d, def.range);
          if (!b) break;
          d.cool = 1 / def.rate;
          const top = d.pos.clone().setY(3.2);
          G.combat.tesla(top, b.pos.clone().sub(top).normalize(), top, def.dmg * tm, def.chain || 5, 'turret');
          break;
        }
        case 'mortar': {
          if (d.cool > 0) break;
          const b = this.acquire(d, def.range, (x) => x.state === 'peck' || x.pos.y < 4);
          if (!b) break;
          d.cool = 1 / def.rate;
          const m = d.pos.clone().setY(1.2); const T = 1.6, g = 16;
          const v = new THREE.Vector3((b.pos.x - m.x) / T, (b.pos.y - m.y + 0.5 * g * T * T) / T, (b.pos.z - m.z) / T);
          G.combat.spawnProj('shell', m, v, { grav: g, dmg: def.dmg * tm, radius: def.radius, owner: 'turret', src: 'turret' });
          sfx.shot('thump', 0.7); G.fx.smokePuff(m, 3, 0.6, '#d8d8d0', 1.5, 0.8);
          break;
        }
        case 'flak': {
          const b = this.acquire(d, def.range, (x) => x.pos.y > 3);
          if (!b) break;
          const ready = this.aim(d, b, dt);
          if (ready && d.cool <= 0) {
            d.cool = 1 / def.rate;
            const m = this.muzzle(d); const tp = b.pos.clone().add(_v.set(rand(-1, 1), rand(-1, 1), rand(-1, 1)));
            G.fx.tracer(m, tp, '#ffd27a');
            G.combat.later(0.15, () => G.combat.explode(tp, def.radius, def.dmg * tm, 'normal', { owner: 'turret', src: 'turret' }));
            sfx.shot('launcher', 0.4);
          }
          break;
        }
        case 'laser': {
          const b = this.acquire(d, def.range);
          if (!b) break;
          this.aim(d, b, dt);
          const m = this.muzzle(d);
          G.fx.streak(m, b.pos, '#ff3a6a', 0.06, 0.04); G.fx.glowAt(b.pos, '#ff3a6a', 0.6, 0.05);
          G.birds.damage(b, def.dmg * def.rate * dt * tm, { src: 'turret', silent: true, noNumber: true });
          G.combat.accum(b, def.dmg * def.rate * dt * tm);
          if (Math.random() < dt * 8) sfx.shot('laser', 0.3);
          break;
        }
        case 'decoy': {
          if (d.cool > 0) break;
          const near = G.birds.inRadius(d.pos, def.radius).filter(b => b.state !== 'dead');
          if (near.length >= 2) {
            d.cool = 1 / def.rate;
            G.combat.explode(d.pos.clone().setY(1.2), def.radius, def.dmg * tm, 'pie', { owner: 'turret', src: 'turret' });
          }
          break;
        }
        case 'beam': {
          if (d.g.userData.crystal) { d.g.userData.crystal.rotation.y += dt * 2; d.g.userData.crystal.position.y = Math.sin(d.t * 2) * 0.15; }
          if (d.cool > 0) break;
          const b = this.acquire(d, def.range);
          if (!b) break;
          d.cool = 1 / def.rate;
          const top = d.pos.clone().setY(4.2);
          const dir = b.pos.clone().sub(top).normalize();
          const hits = G.birds.rayHits(top, dir, def.range, 0.8);
          for (const h of hits) G.birds.damage(h.b, def.dmg * tm, { src: 'turret', crit: true, knock: dir.clone().multiplyScalar(10) });
          const end = top.clone().addScaledVector(dir, def.range);
          G.fx.streak(top, end, '#ff6aff', 0.35, 0.3); G.fx.streak(top, end, '#ffffff', 0.12, 0.3);
          G.fx.glowAt(top, '#ff6aff', 2.5, 0.3); sfx.shot('rail', 0.5);
          break;
        }
      }
      if (d.recoil) { d.recoil = Math.max(0, d.recoil - dt * 8); if (d.head) d.head.position.z = d.recoil * 0.06; }
    }
    this.updateGhost();
  }
}
