// Combat: hitscan bullets, projectiles (rockets, grenades, veggies, cows...),
// flame/blower cones, beams (laser, freeze, tesla, rail), thrown explosives
// and their special behaviours (fire pools, mines, bees, vortexes, storms).
import * as THREE from 'three';
import { G, rand, randi, pick, clamp } from './ctx.js';
import { ITEMS } from '../data.js';
import { MAT } from '../core/materials.js';
import { Builder, sphere, cyl, cone, capsule, torus, rbox, box, ico } from '../models/geo.js';
import { buildGadget } from '../models/weapons.js';
import { Cow } from '../models/animals.js';
import { cloudGeo } from '../models/props.js';
import { heightAt } from './world.js';
import { sfx } from '../core/audio.js';
import { ic } from '../ui/ic.js';

const _v = new THREE.Vector3(), _v2 = new THREE.Vector3(), _v3 = new THREE.Vector3();
const RX = Math.PI / 2;

const SHOT_SOUND = { Pistol: 'pistol', Revolver: 'revolver', SMG: 'smg', Rifle: 'rifle', Marksman: 'revolver', Sniper: 'sniper', Shotgun: 'shotgun', LMG: 'rifle', Minigun: 'minigun', Launcher: 'launcher', Energy: 'laser' };

// ------------------------------------------------------------------ projectile models
const geoCache = {};
function pgeo(type) {
  if (geoCache[type]) return geoCache[type];
  const b = new Builder();
  switch (type) {
    case 'rocket': case 'missile': {
      const k = type === 'missile' ? 1.5 : 1;
      b.add(cyl(0.06 * k, 0.06 * k, 0.45 * k, 10), type === 'missile' ? '#e8e8e0' : '#6b7a3a', { r: [RX, 0, 0] });
      b.add(cone(0.06 * k, 0.16 * k, 10), '#d83a2a', { p: [0, 0, 0.3 * k], r: [RX, 0, 0] });
      for (let i = 0; i < 4; i++) b.add(rbox(0.008, 0.1 * k, 0.12 * k, 0.003), '#3a3a3a', { p: [Math.cos(i * RX) * 0.07 * k, Math.sin(i * RX) * 0.07 * k, -0.18 * k], r: [0, 0, i * RX] });
      b.add(cyl(0.045 * k, 0.035 * k, 0.05, 10), '#2a2a2a', { p: [0, 0, -0.245 * k], r: [RX, 0, 0] });
      break;
    }
    case 'grenade': case 'mini':
      b.add(sphere(type === 'mini' ? 0.07 : 0.1, 12, 10), '#5d6b3a', { s: [1, 1, 1.3] });
      b.add(torus(0.1, 0.015, 4, 12), '#c8a040', { r: [0, 0, 0] });
      break;
    case 'tomato':
      b.add(sphere(0.17, 14, 12), '#ff3b2f', { s: [1, 0.85, 1] });
      for (let i = 0; i < 5; i++) b.add(cone(0.035, 0.12, 3), '#3f8a2a', { p: [Math.cos(i * 1.26) * 0.05, 0.14, Math.sin(i * 1.26) * 0.05], r: [Math.sin(i * 1.26) * 1.5, 0, -Math.cos(i * 1.26) * 1.5], s: [1, 1, 0.3] });
      break;
    case 'pumpkin':
      b.add(sphere(0.3, 16, 12), (p) => new THREE.Color(Math.sin(Math.atan2(p.z, p.x) * 8) > 0.2 ? '#ff9a2a' : '#e87a1a'), { s: [1, 0.8, 1] });
      b.add(cyl(0.04, 0.05, 0.14, 6), '#5a6a2a', { p: [0, 0.27, 0] });
      for (const s of [-1, 1]) b.add(cone(0.06, 0.07, 3), '#ffe27a', { p: [s * 0.1, 0.06, 0.28], r: [RX, 0, 0] });
      b.add(box(0.2, 0.04, 0.04), '#ffe27a', { p: [0, -0.06, 0.28] });
      break;
    case 'firework':
      b.add(cyl(0.045, 0.045, 0.3, 10), (p) => new THREE.Color(Math.sin(p.z * 60) > 0 ? '#ff4f86' : '#ffd23a'), { r: [RX, 0, 0] });
      b.add(cone(0.05, 0.1, 10), '#4fe3ff', { p: [0, 0, 0.2], r: [RX, 0, 0] });
      b.add(cyl(0.006, 0.006, 0.4, 4), '#c8a070', { p: [0.04, 0, -0.25], r: [RX, 0, 0] });
      break;
    case 'egg': b.add(sphere(0.09, 12, 10), '#fff8ea', { s: [1, 1, 1.3] }); break;
    case 'bossegg': b.add(sphere(0.3, 14, 12), (p) => new THREE.Color(Math.sin(p.x * 30) * Math.sin(p.z * 30) > 0.6 ? '#c8a87a' : '#fff6e6'), { s: [1, 1.3, 1] }); break;
    case 'bomb':
      b.add(sphere(0.25, 14, 10), '#4a5260', { s: [1, 1, 1.8] });
      b.add(cone(0.18, 0.3, 4), '#3a4250', { p: [0, 0, -0.5], r: [-RX, 0, 0] });
      b.add(torus(0.22, 0.02, 4, 14), '#ffd23a', { p: [0, 0, 0.15] });
      break;
    case 'shell':
      b.add(cyl(0.1, 0.1, 0.4, 10), '#c8a040', { r: [RX, 0, 0] });
      b.add(cone(0.1, 0.2, 10), '#5a5a5a', { p: [0, 0, 0.3], r: [RX, 0, 0] });
      break;
    case 'net':
      b.add(torus(0.4, 0.03, 4, 16), '#c8a070', { r: [RX, 0, 0] });
      for (let i = 0; i < 4; i++) b.add(cyl(0.01, 0.01, 0.8, 3), '#e8d8b0', { r: [RX, i * 0.78, 0] });
      for (let i = 0; i < 4; i++) b.add(sphere(0.05, 6, 4), '#5a5a5a', { p: [Math.cos(i * RX) * 0.4, Math.sin(i * RX) * 0.4, 0] });
      break;
    default: b.add(sphere(0.12, 10, 8), '#ffffff');
  }
  geoCache[type] = b.build();
  return geoCache[type];
}
function glowGeo(type) {
  const key = 'g_' + type;
  if (geoCache[key]) return geoCache[key];
  const b = new Builder();
  if (type === 'note') {
    b.add(sphere(0.12, 12, 8), '#ffe066', { s: [1.2, 0.85, 0.7] });
    b.add(cyl(0.025, 0.025, 0.4, 6), '#ffe066', { p: [0.12, 0.2, 0] });
    b.add(rbox(0.16, 0.06, 0.04, 0.02), '#ffe066', { p: [0.19, 0.38, 0], r: [0, 0, -0.4] });
  } else b.add(sphere(0.18, 14, 10), '#ffffff');
  geoCache[key] = b.build();
  return geoCache[key];
}
const bubbleMat = new THREE.MeshToonMaterial({ color: '#bff4ff', transparent: true, opacity: 0.38, depthWrite: false });

export class Combat {
  constructor(scene) {
    this.scene = scene;
    this.proj = [];
    this.thrown = [];
    this.pools = []; this.mines = []; this.vortexes = []; this.storms = []; this.boxes = []; this.timers = [];
    this.contSoundT = 0; this.acc = new Map();
    // bees (instanced)
    const bb = new Builder();
    bb.add(sphere(0.07, 10, 8), (p) => new THREE.Color(Math.sin(p.z * 70) > 0 ? '#ffd23a' : '#2a2a2a'), { s: [1, 1, 1.4] });
    for (const s of [-1, 1]) bb.add(sphere(0.06, 8, 6), '#e8f8ff', { p: [s * 0.06, 0.06, 0], s: [1, 0.3, 0.6] });
    this.beeMesh = new THREE.InstancedMesh(bb.build(), MAT.toon, 200); this.beeMesh.count = 0; this.beeMesh.frustumCulled = false; scene.add(this.beeMesh);
    this.bees = [];
  }
  later(t, fn) { this.timers.push({ t, fn }); }

  // ------------------------------------------------------------ modifiers
  dmgMult(item, owner) {
    const s = G.state;
    let m = 1 + (s.perks.hollow || 0) * 0.08;
    if (owner === 'turret') m = 1 + (s.perks.tinker || 0) * 0.12;
    if (item && (item.beam || item.cat === 'Energy')) m *= 1 + (s.perks.overcharge || 0) * 0.2;
    if (G.events && G.events.pieBuff) m *= 1.25;
    return m;
  }
  boomMult() { return 1 + (G.state.perks.boom || 0) * 0.12; }

  // ------------------------------------------------------------ guns
  fire(gun, origin, dirs, muzzle, owner = 'player') {
    const snd = gun.id === 'chickenrifle' ? 'squeak' : gun.id === 'bubbleblaster' ? 'bubble' : gun.id === 'banjo' ? 'banjo' : gun.id === 'eggblaster' || (gun.proj && gun.proj.type === 'grenade') ? 'thump' : gun.id === 'cornpopper' ? 'shotgun' : gun.beam === 'tesla' ? 'tesla' : gun.beam === 'rail' ? 'rail' : SHOT_SOUND[gun.cat] || 'pistol';
    if (owner === 'player') sfx.shot(snd); else sfx.shot(snd, 0.45);
    const dm = this.dmgMult(gun, owner);
    if (gun.proj) {
      for (const d of dirs) {
        const tgt = _v.copy(origin).addScaledVector(d, 80);
        const hits = G.birds.rayHits(origin, d, 120, 0.3);
        if (hits.length) tgt.copy(origin).addScaledVector(d, hits[0].t);
        const vdir = tgt.clone().sub(muzzle).normalize();
        this.spawnProj(gun.proj.type, muzzle.clone(), vdir.multiplyScalar(gun.proj.speed), { dmg: gun.dmg * dm, radius: gun.proj.radius * this.boomMult(), grav: gun.proj.grav, homing: gun.proj.homing, fuse: gun.proj.fuse, rainbow: gun.proj.rainbow, owner, src: 'gun' });
      }
      return;
    }
    if (gun.beam === 'tesla') { this.tesla(origin, dirs[0], muzzle, gun.dmg * dm, gun.chain || 4, owner); return; }
    if (gun.beam === 'rail') { this.rail(origin, dirs[0], muzzle, gun.dmg * dm, owner); return; }
    const pierceBase = (gun.pierce || 1) + (owner === 'player' ? (G.state.perks.pierce || 0) : 0);
    const crit = (gun.crit || 0) + (owner === 'player' ? (G.state.perks.lucky || 0) * 0.04 : 0);
    const range = gun.range || 160;
    for (const d of dirs) {
      const hits = G.birds.rayHits(origin, d, range, owner === 'player' ? 0.12 : 0.2);
      let end = null, pierce = pierceBase;
      for (const h of hits) {
        if (pierce <= 0) break;
        const isCrit = Math.random() < crit;
        let dmg = gun.dmg * dm * (isCrit ? 2.5 : 1);
        G.birds.damage(h.b, dmg, { crit: isCrit, dir: d, src: owner === 'player' ? 'gun' : 'turret', burn: gun.burn, knock: d.clone().multiplyScalar(gun.cat === 'Shotgun' || gun.cat === 'Sniper' ? 6 : 2), owner });
        if (owner === 'player') { G.hud && G.hud.hitmarker(isCrit, h.b.hp <= 0); if (isCrit) sfx.crit(); else sfx.hit(); }
        if (gun.id === 'twinkle') G.fx.sparkle(h.b.pos, '#ff8fd0', 6, 0.4);
        end = origin.clone().addScaledVector(d, h.t);
        pierce--;
      }
      if (pierce > 0) for (const x of G.extraTargets) {
        _v.subVectors(x.pos, origin); const tt = _v.dot(d); if (tt < 0 || tt > range) continue;
        const d2 = _v.lengthSq() - tt * tt; if (d2 > x.radius * x.radius) continue;
        if (end && origin.distanceTo(end) < tt) continue;
        const dmg = gun.dmg * dm; x.onHit(dmg); end = origin.clone().addScaledVector(d, tt - Math.sqrt(x.radius * x.radius - d2));
        G.fx.floatText(end, Math.round(dmg), 'dmg', 0.6); G.fx.impact(end);
        if (owner === 'player') { G.hud && G.hud.hitmarker(false, false); sfx.hit(); }
        break;
      }
      if (!end) {
        let t = range;
        if (d.y < -0.001) { const tg = -origin.y / d.y; if (tg < t) { t = tg; end = origin.clone().addScaledVector(d, t); G.fx.impact(end); } }
        if (!end) end = origin.clone().addScaledVector(d, Math.min(t, 90));
      }
      const col = gun.burn ? '#ff8a3a' : gun.id === 'twinkle' ? '#ff8fd0' : gun.id === 'goldpistol' || gun.id === 'sixgold' || gun.id === 'goldsmg' || gun.id === 'goldar' || gun.id === 'goldlmg' || gun.id === 'finalharvest' ? '#ffe066' : '#fff0b0';
      if (dirs.length <= 4 || Math.random() < 0.5) G.fx.tracer(muzzle, end, col);
    }
  }

  tesla(origin, dir, muzzle, dmg, chain, owner) {
    let first = G.birds.rayHits(origin, dir, 45, 1.2)[0];
    let target = first ? first.b : null;
    if (!target) {
      let best = null, bs = 0.97;
      for (const b of G.birds.list) { if (!b.alive || b.state === 'dead' || b.state === 'held') continue; _v.subVectors(b.pos, origin); const d = _v.length(); if (d > 40) continue; const c = _v.dot(dir) / d; if (c > bs) { bs = c; best = b; } }
      target = best;
    }
    if (!target) { G.fx.lightning(muzzle, origin.clone().addScaledVector(dir, 12), '#a8e8ff', 0.05, 6); return; }
    let from = muzzle.clone(); const hit = new Set();
    for (let i = 0; i <= chain && target; i++) {
      hit.add(target);
      G.fx.lightning(from, target.pos, '#a8e8ff', i === 0 ? 0.08 : 0.06, 7);
      G.birds.damage(target, dmg * (i === 0 ? 1 : 0.8), { src: owner === 'player' ? 'beam' : 'turret', dir, owner });
      if (owner === 'player' && i === 0) G.hud && G.hud.hitmarker(false, target.hp <= 0);
      from = target.pos.clone();
      target = G.birds.nearest(from, 9, (b) => !hit.has(b) && b.state !== 'dead');
    }
    sfx.zap();
  }
  rail(origin, dir, muzzle, dmg, owner) {
    const hits = G.birds.rayHits(origin, dir, 250, 0.5);
    for (const h of hits) G.birds.damage(h.b, dmg, { crit: true, dir, src: owner === 'player' ? 'beam' : 'strike', knock: dir.clone().multiplyScalar(20), owner });
    const end = origin.clone().addScaledVector(dir, 250);
    G.fx.streak(muzzle, end, '#7fd8ff', 0.25, 0.35);
    G.fx.streak(muzzle, end, '#ffffff', 0.09, 0.35);
    for (let i = 0; i < 20; i++) G.fx.glowAt(muzzle.clone().lerp(end, i / 20 * 0.4), '#7fd8ff', 0.8, 0.3);
    if (hits.length && owner === 'player') G.hud && G.hud.hitmarker(true, true);
    G.shake = Math.max(G.shake, 0.25);
  }

  /** Flames, leaf blower, laser and freeze beams (called every frame while firing). */
  continuous(gun, origin, dir, muzzle, dt) {
    const dm = this.dmgMult(gun, 'player');
    const dps = gun.dmg * gun.rpm / 60 * dm;
    this.contSoundT -= dt;
    if (gun.flame) {
      const range = gun.range || 15;
      const n = Math.ceil(dt * 70);
      for (let i = 0; i < n; i++) {
        const d = dir.clone(); d.x += rand(-0.06, 0.06); d.y += rand(-0.04, 0.06); d.z += rand(-0.06, 0.06); d.normalize();
        if (gun.wind) G.fx.smoke.spawn({ x: muzzle.x, y: muzzle.y, z: muzzle.z, vx: d.x * range * 1.6, vy: d.y * range * 1.6, vz: d.z * range * 1.6, drag: 2.5, life: 0.45, s0: 0.05, s1: 0.35, curve: 1, r: 1, gg: 1, b: 1, ground: false });
        else G.fx.flame(muzzle, d.multiplyScalar(range * 1.5), 0.55, gun.blue);
      }
      if (this.contSoundT < 0) { this.contSoundT = 0.1; sfx.shot(gun.wind ? 'flame' : 'flame'); }
      const cosA = Math.cos(THREE.MathUtils.degToRad((gun.spread || 4) + 9));
      for (const b of G.birds.list) {
        if (!b.alive || b.state === 'dead' || b.state === 'held') continue;
        _v.subVectors(b.pos, origin); const d = _v.length();
        if (d > range + b.radius) continue;
        if (_v.dot(dir) / d < cosA) continue;
        this.accum(b, dps * dt);
        G.birds.damage(b, dps * dt, { src: 'fire', silent: true, noNumber: true, burn: gun.wind ? 0 : gun.burn || 10, knock: gun.wind ? dir.clone().multiplyScalar(60 * dt) : null });
        if (gun.wind && b.state !== 'dead') { b.vel.addScaledVector(dir, 50 * dt); b.vel.y += 20 * dt; if (b.state === 'peck' || b.state === 'descend') G.birds.setState(b, 'flee'); }
      }
      return;
    }
    // beams
    const range = 140;
    const hits = G.birds.rayHits(origin, dir, range, 0.15);
    let end = origin.clone().addScaledVector(dir, range);
    if (dir.y < 0) { const tg = -origin.y / dir.y; if (tg < range) end = origin.clone().addScaledVector(dir, tg); }
    const freeze = gun.beam === 'freeze';
    const col = freeze ? '#bff4ff' : gun.id === 'quantum' ? `hsl(${(G.time * 300) % 360},100%,70%)` : '#ff4a6a';
    if (hits.length) {
      const h = hits[0]; end = origin.clone().addScaledVector(dir, h.t);
      this.accum(h.b, dps * dt);
      G.birds.damage(h.b, dps * dt, { src: 'beam', silent: true, noNumber: true, freeze: freeze ? dt * 1.6 : 0 });
      if (Math.random() < dt * 20) G.fx.featherHit(h.b.pos, '#2a2d3a', 1);
      if (gun.chain) { let k = 0; for (const o of G.birds.inRadius(h.b.pos, 10)) { if (o === h.b || k >= gun.chain) continue; k++; G.fx.streak(h.b.pos, o.pos, col, 0.05, 0.04); G.birds.damage(o, dps * dt * 0.6, { src: 'beam', silent: true, noNumber: true }); this.accum(o, dps * dt * 0.6); } }
      G.hud && Math.random() < dt * 10 && G.hud.hitmarker(false, false);
    }
    G.fx.streak(muzzle, end, col, freeze ? 0.09 : 0.07, 0.035);
    G.fx.streak(muzzle, end, '#ffffff', 0.025, 0.035);
    G.fx.glowAt(end, col, 0.8, 0.05);
    G.fx.glowAt(muzzle, col, 0.3, 0.04);
    if (freeze && Math.random() < dt * 30) G.fx.ice(end, 1);
    if (this.contSoundT < 0) { this.contSoundT = 0.07; sfx.shot('laser', 0.7); }
  }
  stopContinuous() { }
  accum(b, d) {
    const a = this.acc.get(b) || { v: 0, t: 0 };
    a.v += d; this.acc.set(b, a);
  }
  flushAcc(dt) {
    for (const [b, a] of this.acc) {
      a.t += dt;
      if (a.t > 0.3) { if (a.v >= 1) G.fx.floatText(b.pos.clone().setY(b.pos.y + b.radius + 0.3), Math.round(a.v), 'dmg', 0.6, { scale: 0.85 }); this.acc.delete(b); }
    }
  }

  // ------------------------------------------------------------ projectiles
  spawnProj(type, pos, vel, o = {}) {
    let mesh;
    if (type === 'plasma' || type === 'note') { mesh = new THREE.Mesh(glowGeo(type), new THREE.MeshBasicMaterial({ color: type === 'note' ? '#ffe066' : o.rainbow ? '#ffffff' : '#8afcff', toneMapped: false })); }
    else if (type === 'bubble') { mesh = new THREE.Mesh(new THREE.SphereGeometry(0.4, 16, 12), bubbleMat); }
    else if (type === 'meteor') { mesh = new THREE.Mesh(new THREE.IcosahedronGeometry(0.8, 0), new THREE.MeshBasicMaterial({ color: '#ffb04a', toneMapped: false })); }
    else if (type === 'cow') { const c = new Cow(); mesh = c.root; mesh.scale.setScalar(0.55); mesh.userData.cow = c; }
    else mesh = new THREE.Mesh(pgeo(type), MAT.toon);
    mesh.position.copy(pos); this.scene.add(mesh);
    const p = Object.assign({ type, pos, vel, mesh, life: o.life || 6, t: 0, grav: o.grav ?? 0, homing: o.homing || 0, fuse: o.fuse || 0, dmg: o.dmg || 50, radius: o.radius || 5, owner: o.owner || 'player', trailT: 0, bounces: 0 }, o);
    p.pos = pos; p.vel = vel;
    this.proj.push(p);
    return p;
  }
  updateProj(dt) {
    for (let i = this.proj.length - 1; i >= 0; i--) {
      const p = this.proj[i];
      p.t += dt;
      const prev = _v3.copy(p.pos);
      p.vel.y -= p.grav * dt;
      if (p.homing) {
        if (!p.target || !p.target.alive || p.target.state === 'dead') {
          const fwd = p.vel.clone().normalize();
          let best = null, bs = -1;
          for (const b of G.birds.list) { if (!b.alive || b.state === 'dead' || b.state === 'held') continue; _v.subVectors(b.pos, p.pos); const d = _v.length(); if (d > 70) continue; const s = _v.dot(fwd) / d - d / 140 + (p.preferTarget === b ? 1 : 0); if (s > bs) { bs = s; best = b; } }
          p.target = best;
        }
        if (p.target && p.t > 0.12) {
          const sp = p.vel.length();
          _v.subVectors(p.target.pos, p.pos).normalize().multiplyScalar(sp);
          p.vel.lerp(_v, Math.min(1, dt * p.homing)).setLength(sp);
        }
      }
      p.pos.addScaledVector(p.vel, dt);
      // orientation
      if (p.type === 'cow') { p.mesh.rotation.x += dt * 6; p.mesh.rotation.z += dt * 4; p.mesh.userData.cow.animate(dt, 4); if (Math.random() < dt * 8) G.fx.confettiBurst(p.pos, 2, 2); }
      else if (p.type === 'bubble' || p.type === 'plasma' || p.type === 'note' || p.type === 'egg' || p.type === 'bossegg' || p.type === 'grenade' || p.type === 'mini' || p.type === 'tomato' || p.type === 'pumpkin') { p.mesh.rotation.x += dt * 8; p.mesh.rotation.y += dt * 5; }
      else p.mesh.lookAt(_v.copy(p.pos).add(p.vel));
      p.mesh.position.copy(p.pos);
      if (p.rainbow) p.mesh.material.color.setHSL((G.time * 2 + p.t) % 1, 1, 0.65);
      // trails
      p.trailT -= dt;
      if (p.trailT < 0) {
        p.trailT = 0.025;
        if (p.type === 'meteor') { G.fx.flame(p.pos, _v.set(rand(-1, 1), rand(1, 3), rand(-1, 1)), 1.6); G.fx.smokePuff(p.pos, 1, 0.9, '#5a5a5a', 0.4, 1.4); }
        else if (p.type === 'rocket' || p.type === 'missile' || p.type === 'shell') { G.fx.smokePuff(p.pos, 1, p.type === 'missile' ? 0.5 : 0.35, '#e8e8e0', 0.2, 0.9); G.fx.glowAt(p.pos, '#ffb050', 0.5, 0.05); }
        else if (p.type === 'firework') { G.fx.sparkle(p.pos, pick(['#ffd23a', '#ff4f86', '#4fe3ff']), 1, 0.05, 0.3); }
        else if (p.type === 'plasma') G.fx.glowAt(p.pos, p.rainbow ? `hsl(${(G.time * 700) % 360},100%,65%)` : '#4fe3ff', 0.9, 0.18);
        else if (p.type === 'note') G.fx.sparkle(p.pos, '#ffe066', 1, 0.1, 0.25);
        else if (p.type === 'pumpkin') G.fx.glowAt(p.pos, '#ffb040', 0.6, 0.06);
      }
      // collisions
      let boom = false;
      if (p.type !== 'net' || true) {
        const r = p.type === 'bubble' ? 0.6 : p.type === 'cow' ? 1.2 : 0.45;
        for (const b of G.birds.list) {
          if (!b.alive || b.state === 'dead' || b.state === 'held' || (p.type === 'bossegg')) continue;
          if (segDist(b.pos, prev, p.pos) < r + b.radius) { boom = b; break; }
        }
      }
      if (!boom && p.owner !== 'boss') for (const x of G.extraTargets) if (segDist(x.pos, prev, p.pos) < x.radius + 0.4) { boom = 'extra'; break; }
      const gy = heightAt(p.pos.x, p.pos.z);
      if (!boom && p.pos.y <= gy + 0.05) {
        if ((p.type === 'grenade' || p.type === 'mini') && p.fuse && p.t < p.fuse && p.bounces < 4) { p.pos.y = gy + 0.06; p.vel.y = Math.abs(p.vel.y) * 0.4; p.vel.x *= 0.6; p.vel.z *= 0.6; p.bounces++; if (p.bounces === 1) G.fx.dust(p.pos, 1, 0.3); }
        else boom = 'ground';
      }
      if (!boom && p.fuse && p.t >= p.fuse) boom = 'fuse';
      if (!boom && p.t > p.life) boom = 'life';
      if (boom) { this.detonate(p, boom === true ? null : boom); this.scene.remove(p.mesh); this.proj.splice(i, 1); }
    }
  }
  detonate(p, hit) {
    const t = p.type;
    if (t === 'bubble') {
      const victims = G.birds.inRadius(p.pos, p.radius);
      for (const b of victims) { if (b.boss || b.state === 'dead') { G.birds.damage(b, p.dmg, { src: 'gun' }); continue; } b.state = 'bubble'; b.stateT = 0; if (!b.bubbleMesh) { b.bubbleMesh = new THREE.Mesh(new THREE.SphereGeometry(1, 16, 12), bubbleMat); this.scene.add(b.bubbleMesh); } b.bubbleMesh.visible = true; }
      G.fx.explosion(p.pos, 2, 'bubble'); sfx.pop();
      return;
    }
    if (t === 'net') {
      for (const b of G.birds.inRadius(p.pos, p.radius)) { if (b.boss || b.state === 'dead') continue; G.birds.damage(b, p.dmg, { src: 'turret', silent: true }); if (b.alive && b.state !== 'dead') { G.birds.setState(b, 'netted'); b.net = 6; b.vel.set(0, -2, 0); } }
      G.fx.smokePuff(p.pos, 4, 0.6, '#e8d8b0', 2, 0.5);
      return;
    }
    if (t === 'bossegg') {
      G.fx.explosion(p.pos, 3, 'egg');
      for (const pl of G.farm.plotsNear(p.pos, 2.6)) G.farm.damage(pl, 18);
      sfx.splash();
      return;
    }
    if (p.onBoom) p.onBoom(p.pos);
    const style = { tomato: 'tomato', egg: 'egg', pumpkin: 'normal', firework: 'firework', plasma: p.rainbow ? 'firework' : 'plasma', note: 'firework', cow: 'cow', shell: 'normal', bomb: 'normal' }[t] || 'normal';
    this.explode(p.pos, p.radius, p.dmg, style, { owner: p.owner, src: p.src || (p.owner === 'turret' ? 'turret' : p.owner === 'strike' ? 'strike' : 'explosion'), direct: hit && hit.isVector3 === undefined ? hit : null });
    if (t === 'cow') { sfx.moo(); G.fx.floatText(p.pos.clone().setY(p.pos.y + 2), 'MOO!', 'crit', 1); }
    if (p.cluster) for (let i = 0; i < p.cluster; i++) this.spawnProj('mini', p.pos.clone().setY(Math.max(0.5, p.pos.y + 0.3)), new THREE.Vector3(rand(-7, 7), rand(5, 9), rand(-7, 7)), { grav: 14, fuse: rand(0.6, 1.2), dmg: p.dmg * 0.4, radius: p.radius * 0.6, owner: p.owner, src: p.src });
  }

  /** Damage + visual explosion. */
  explode(pos, radius, dmg, style = 'normal', o = {}) {
    G.fx.explosion(pos, radius, style);
    sfx.explosion(radius / 6);
    const victims = G.birds.inRadius(pos, radius);
    let kills = 0;
    for (const b of victims) {
      const d = b.pos.distanceTo(pos);
      const k = 1 - clamp(d / (radius + b.radius), 0, 1) * 0.55;
      const dir = _v.subVectors(b.pos, pos); if (dir.lengthSq() < 0.01) dir.set(0, 1, 0); dir.normalize();
      const knock = dir.clone().multiplyScalar(6 + radius * 1.2).add(_v2.set(0, 4, 0));
      if (G.birds.damage(b, dmg * k * (b === o.direct ? 1.25 : 1), { explosive: true, src: o.src || 'explosion', knock, style: style === 'popcorn' || style === 'nuke' ? 'popcorn' : undefined, owner: o.owner })) kills++;
    }
    for (const x of G.extraTargets.slice()) { const d = x.pos.distanceTo(pos); if (d < radius + x.radius) { const dd = dmg * (1 - clamp(d / (radius + x.radius), 0, 1) * 0.5); x.onHit(dd); G.fx.floatText(x.pos.clone().setY(x.pos.y + x.radius), Math.round(dd), 'dmg', 0.7); if (o.owner === 'player') G.hud && G.hud.hitmarker(false, false); } }
    if (o.owner === 'player' && victims.length) G.hud && G.hud.hitmarker(false, kills > 0);
    G.birds.scare(pos, radius * 2.5, 0.6);
    G.npcs && G.npcs.onExplosion(pos, radius);
    if (G.state.perks.aftershock && !o.after) this.later(0.35, () => this.explode(pos.clone().add(_v.set(rand(-1, 1), 0.5, rand(-1, 1))), radius * 0.6, dmg * 0.5, style, Object.assign({}, o, { after: true })));
    return kills;
  }

  // ------------------------------------------------------------ throwables
  throwItem(item, pos, vel) {
    const mesh = buildGadget(item); mesh.scale.setScalar(1.5);
    mesh.position.copy(pos); this.scene.add(mesh);
    const t = { item, mesh, pos: pos.clone(), vel: vel.clone(), t: 0, spin: new THREE.Vector3(rand(-8, 8), rand(-8, 8), rand(-8, 8)), landed: false, stuck: null };
    if (item.id === 'molotov') t.fireTrail = true;
    this.thrown.push(t);
  }
  updateThrown(dt) {
    for (let i = this.thrown.length - 1; i >= 0; i--) {
      const t = this.thrown[i]; const it = t.item;
      t.t += dt;
      if (t.stuck) {
        if (!t.stuck.alive) t.stuck = null; else t.pos.copy(t.stuck.pos).add(_v.set(0, t.stuck.radius, 0));
      } else if (!t.landed) {
        const prev = _v3.copy(t.pos);
        t.vel.y -= 16 * dt; t.pos.addScaledVector(t.vel, dt);
        t.mesh.rotation.x += t.spin.x * dt; t.mesh.rotation.y += t.spin.y * dt; t.mesh.rotation.z += t.spin.z * dt;
        // bird contact
        let hitBird = null;
        for (const b of G.birds.list) { if (!b.alive || b.state === 'dead' || b.state === 'held') continue; if (segDist(b.pos, prev, t.pos) < b.radius + 0.35) { hitBird = b; break; } }
        if (hitBird) {
          if (it.sticky) { t.stuck = hitBird; sfx.pop(); G.fx.floatText(hitBird.pos, 'STUCK!', 'crit', 0.8); }
          else if (it.impact) { this.trigger(t); this.remove(i); continue; }
          else { t.vel.multiplyScalar(-0.2); G.birds.damage(hitBird, 8, { src: 'throw' }); }
        }
        const gy = heightAt(t.pos.x, t.pos.z) + 0.08;
        if (t.pos.y < gy) {
          t.pos.y = gy;
          if (it.impact) { this.trigger(t); this.remove(i); continue; }
          if (Math.abs(t.vel.y) < 2 || it.mine || it.fireworks) { t.landed = true; t.vel.set(0, 0, 0); t.mesh.rotation.set(0, t.mesh.rotation.y, 0); if (it.mine) { sfx.click(); G.fx.dust(t.pos, 2, 0.3); G.hud.toast('Seed Mine armed!', 'ok'); } }
          else { t.vel.y = -t.vel.y * 0.35; t.vel.x *= 0.6; t.vel.z *= 0.6; G.fx.dust(t.pos, 1, 0.25); sfx.click(); }
        }
        if (t.fireTrail && Math.random() < dt * 30) G.fx.flame(t.pos, _v.set(0, 1, 0), 0.15);
      }
      t.mesh.position.copy(t.pos);
      // fuse visuals
      if (it.fuse && !it.impact && !it.mine) {
        if (Math.random() < dt * 20) G.fx.glowAt(t.pos.clone().setY(t.pos.y + 0.2), '#ffb040', 0.25, 0.08, 1);
        if (t.t >= it.fuse) { this.trigger(t); this.remove(i); continue; }
      }
      if (it.mine && t.landed) {
        t.armT = (t.armT || 0) + dt;
        if (Math.random() < dt) G.fx.glowAt(t.pos.clone().setY(0.25), '#ff3a2a', 0.3, 0.15);
        if (t.armT > 0.8 && G.birds.list.some(b => b.alive && b.state !== 'dead' && b.state !== 'held' && b.pos.y < 3.5 && Math.hypot(b.pos.x - t.pos.x, b.pos.z - t.pos.z) < 2.8)) { this.trigger(t); this.remove(i); continue; }
      }
      if (it.fireworks && t.landed) { this.boxes.push({ pos: t.pos.clone(), left: it.fireworks, t: 0, mesh: t.mesh, item: it }); this.thrown.splice(i, 1); continue; }
    }
  }
  remove(i) { const t = this.thrown[i]; this.scene.remove(t.mesh); this.thrown.splice(i, 1); }
  trigger(t) {
    const it = t.item; const pos = t.pos.clone(); if (pos.y < 0.3) pos.y = 0.3;
    const dm = this.dmgMult(null, 'player'), bm = this.boomMult();
    const o = { owner: 'player', src: 'explosion' };
    switch (it.id) {
      case 'molotov':
        this.explode(pos, 2.5 * bm, it.dmg * dm, 'normal', o);
        this.pools.push({ pos: pos.setY(0.1), r: it.radius * bm, t: it.fire, dps: it.burn * dm, tick: 0 });
        sfx.burn(); break;
      case 'glitter': {
        this.explode(pos, it.radius * bm, it.dmg * dm, 'glitter', o);
        for (const b of G.birds.inRadius(pos, it.radius * bm * 1.4)) if (b.alive && b.state !== 'dead' && !b.boss) { b.stun = it.stun; G.birds.setState(b, 'stunned'); }
        break;
      }
      case 'beehive': {
        this.explode(pos, 3, it.dmg * dm, 'normal', o);
        for (let k = 0; k < it.bees; k++) this.bees.push({ pos: pos.clone().add(_v.set(rand(-0.5, 0.5), rand(0, 1), rand(-0.5, 0.5))), vel: new THREE.Vector3(rand(-3, 3), rand(2, 5), rand(-3, 3)), t: 0, life: 14, target: null, sting: 0, dmg: it.dmg * dm });
        G.hud.toast(`${ic('bee')} BZZZZZ!`, 'ok'); break;
      }
      case 'blackhole': {
        const c = pos.clone().setY(Math.max(3, pos.y + 2.5));
        const g = new THREE.Group();
        const core = new THREE.Mesh(new THREE.SphereGeometry(0.8, 20, 14), new THREE.MeshBasicMaterial({ color: '#0a0014' })); g.add(core);
        const ringM = new THREE.Mesh(new THREE.TorusGeometry(1.6, 0.18, 8, 40), new THREE.MeshBasicMaterial({ color: '#c08aff', toneMapped: false })); ringM.rotation.x = RX; g.add(ringM);
        g.position.copy(c); this.scene.add(g);
        this.vortexes.push({ pos: c, r: it.radius * bm, t: 0, dur: it.vortex, dmg: it.dmg * dm, mesh: g, ring: ringM });
        sfx.shot('rail', 0.6); break;
      }
      case 'popcornbomb':
        this.explode(pos, it.radius * 0.6 * bm, it.dmg * dm, 'popcorn', o);
        for (let k = 0; k < it.cluster; k++) this.later(0.15 + k * 0.1, () => this.explode(pos.clone().add(_v.set(rand(-1, 1) * it.radius * 0.6, rand(0.5, 5), rand(-1, 1) * it.radius * 0.6)), 5 * bm, it.dmg * 0.35 * dm, 'popcorn', o));
        break;
      case 'thunderjar': {
        const cl = new THREE.Mesh(cloudGeo(7), new THREE.MeshToonMaterial({ color: '#5a6070' })); cl.scale.set(2.2, 1.3, 2.2);
        cl.position.set(pos.x, 16, pos.z); this.scene.add(cl);
        this.storms.push({ pos: cl.position, r: it.radius * bm, t: 0, dur: it.storm, dmg: it.dmg * dm, mesh: cl, strikeT: 0 });
        sfx.explosion(0.4); break;
      }
      case 'piebomb':
        this.explode(pos, it.radius * bm, it.dmg * dm, 'pie', o);
        G.fx.floatText(pos.clone().setY(3), 'GRANDMA SAYS HI!', 'crit', 1.6, { scale: 1.4 });
        break;
      default:
        this.explode(pos, it.radius * bm, it.dmg * dm, it.id === 'dynamite' ? 'normal' : 'normal', o);
        if (it.cluster) for (let k = 0; k < it.cluster; k++) this.spawnProj('mini', pos.clone().setY(pos.y + 0.4), new THREE.Vector3(rand(-6, 6), rand(5, 9), rand(-6, 6)), { grav: 14, fuse: rand(0.6, 1.3), dmg: it.dmg * 0.6 * dm, radius: 4.5 * bm, owner: 'player' });
    }
  }

  bossEgg(pos) { this.spawnProj('bossegg', pos.clone().add(_v.set(0, -1.5, 0)), new THREE.Vector3(rand(-2, 2), -2, rand(-2, 2)), { grav: 14, owner: 'boss' }); }

  // ------------------------------------------------------------ area effects
  updateAreas(dt) {
    // fire pools
    for (let i = this.pools.length - 1; i >= 0; i--) {
      const p = this.pools[i]; p.t -= dt; p.tick -= dt;
      const n = Math.ceil(dt * 40 * Math.min(1, p.t));
      for (let k = 0; k < n; k++) { const a = rand(0, 6.28), r = Math.sqrt(Math.random()) * p.r; G.fx.flame(_v.set(p.pos.x + Math.cos(a) * r, 0.15, p.pos.z + Math.sin(a) * r), _v2.set(rand(-0.3, 0.3), rand(1.5, 3.5), rand(-0.3, 0.3)), rand(0.4, 0.8)); }
      if (Math.random() < dt * 5) G.fx.smokePuff(_v.set(p.pos.x + rand(-p.r, p.r) * 0.6, 1.5, p.pos.z + rand(-p.r, p.r) * 0.6), 1, 0.6, '#6a6a6a', 0.6, 1.5);
      if (p.tick < 0) { p.tick = 0.25; for (const b of G.birds.inRadius(p.pos, p.r)) if (b.pos.y < 4.5) G.birds.damage(b, p.dps * 0.25, { src: 'fire', burn: p.dps, silent: true, noNumber: true }); sfx.burn(); }
      if (p.t <= 0) this.pools.splice(i, 1);
    }
    // vortexes
    for (let i = this.vortexes.length - 1; i >= 0; i--) {
      const v = this.vortexes[i]; v.t += dt;
      v.mesh.rotation.y += dt * 6; v.ring.rotation.z += dt * 8; const pul = 1 + Math.sin(v.t * 20) * 0.08; v.mesh.scale.setScalar(Math.min(1, v.t * 4) * pul * (1 + v.t * 0.25));
      for (const b of G.birds.inRadius(v.pos, v.r)) { if (b.boss || b.state === 'dead') continue; if (b.state !== 'vortex') { b.state = 'vortex'; b.stateT = 0; b.vortexC = v.pos; b.vortexT = v.dur + 1; } }
      for (let k = 0; k < 4; k++) { const a = rand(0, 6.28), r = rand(2, v.r * 0.6); G.fx.glow.spawn({ x: v.pos.x + Math.cos(a) * r, y: v.pos.y + rand(-1, 1), z: v.pos.z + Math.sin(a) * r, vx: -Math.cos(a) * r * 2, vy: 0, vz: -Math.sin(a) * r * 2, life: 0.4, s0: 0.3, s1: 0.05, r: 0.7, gg: 0.4, b: 1, ground: false }); }
      if (v.t >= v.dur) {
        this.scene.remove(v.mesh);
        this.explode(v.pos, 9, v.dmg, 'plasma', { owner: 'player', src: 'explosion' });
        for (const b of G.birds.list) if (b.state === 'vortex' && b.vortexC === v.pos) G.birds.damage(b, v.dmg, { explosive: true, src: 'explosion' });
        this.vortexes.splice(i, 1);
      }
    }
    // storms
    for (let i = this.storms.length - 1; i >= 0; i--) {
      const s = this.storms[i]; s.t += dt; s.strikeT -= dt;
      s.mesh.rotation.y += dt * 0.5;
      for (let k = 0; k < 3; k++) G.fx.glow.spawn({ x: s.pos.x + rand(-5, 5), y: s.pos.y - 1, z: s.pos.z + rand(-5, 5), vy: -18, life: 0.8, s0: 0.08, s1: 0.08, sy: 4, r: 0.5, gg: 0.7, b: 1, ground: false, fade: 0.2 });
      if (s.strikeT < 0) {
        s.strikeT = 0.32;
        const victims = G.birds.inRadius(_v.set(s.pos.x, 8, s.pos.z), s.r).filter(b => b.state !== 'dead');
        const b = victims.length ? pick(victims) : null;
        const tgt = b ? b.pos.clone() : new THREE.Vector3(s.pos.x + rand(-6, 6), 0, s.pos.z + rand(-6, 6));
        G.fx.lightning(s.pos.clone().add(_v.set(rand(-2, 2), -1, rand(-2, 2))), tgt, '#e8f4ff', 0.14, 10, 0.2);
        G.fx.light(tgt, '#cfe8ff', 25, 0.15, 30);
        if (b) G.birds.damage(b, s.dmg, { src: 'explosion', explosive: true, crit: true }); else G.fx.dust(tgt, 3, 0.6);
        sfx.zap(); if (Math.random() < 0.4) sfx.explosion(0.3);
      }
      if (s.t > s.dur) { this.scene.remove(s.mesh); this.storms.splice(i, 1); }
    }
    // firework boxes
    for (let i = this.boxes.length - 1; i >= 0; i--) {
      const f = this.boxes[i]; f.t += dt;
      if (f.t > 0.18) {
        f.t = 0; f.left--;
        this.spawnProj('firework', f.pos.clone().setY(0.5), new THREE.Vector3(rand(-3, 3), 26, rand(-3, 3)), { grav: 2, homing: 2.5, dmg: f.item.dmg * this.dmgMult(), radius: f.item.radius * this.boomMult(), life: 3, owner: 'player', src: 'explosion' });
        sfx.throwWhoosh(); G.fx.smokePuff(f.pos, 1, 0.4, '#e8e8e0', 1, 0.6);
      }
      if (f.left <= 0) { this.scene.remove(f.mesh); this.boxes.splice(i, 1); }
    }
    // bees
    let n = 0; const m = new THREE.Matrix4(), q = new THREE.Quaternion();
    for (let i = this.bees.length - 1; i >= 0; i--) {
      const b = this.bees[i]; b.t += dt; b.sting -= dt;
      if (!b.target || !b.target.alive || b.target.state === 'dead') b.target = G.birds.nearest(b.pos, 40, (x) => x.state !== 'dead');
      if (b.target) {
        _v.subVectors(b.target.pos, b.pos); const d = _v.length();
        b.vel.lerp(_v.normalize().multiplyScalar(15).add(_v2.set(rand(-5, 5), rand(-5, 5), rand(-5, 5))), Math.min(1, dt * 5));
        if (d < b.target.radius + 0.4 && b.sting < 0) { b.sting = 0.5; G.birds.damage(b.target, b.dmg, { src: 'explosion' }); }
      } else b.vel.lerp(_v.set(Math.sin(b.t * 3) * 3, Math.sin(b.t * 5), Math.cos(b.t * 3) * 3), dt * 2);
      b.pos.addScaledVector(b.vel, dt);
      if (b.t > b.life) { this.bees.splice(i, 1); continue; }
      q.setFromUnitVectors(_v.set(0, 0, 1), _v2.copy(b.vel).normalize());
      m.compose(b.pos, q, _v.set(1.6, 1.6, 1.6)); this.beeMesh.setMatrixAt(n++, m);
    }
    this.beeMesh.count = n; this.beeMesh.instanceMatrix.needsUpdate = true;
  }

  update(dt) {
    for (let i = this.timers.length - 1; i >= 0; i--) { const t = this.timers[i]; t.t -= dt; if (t.t <= 0) { this.timers.splice(i, 1); t.fn(); } }
    this.updateProj(dt);
    this.updateThrown(dt);
    this.updateAreas(dt);
    this.flushAcc(dt);
  }
}

export function segDist(p, a, b) {
  const abx = b.x - a.x, aby = b.y - a.y, abz = b.z - a.z;
  const l2 = abx * abx + aby * aby + abz * abz;
  let t = l2 > 0 ? ((p.x - a.x) * abx + (p.y - a.y) * aby + (p.z - a.z) * abz) / l2 : 0;
  t = t < 0 ? 0 : t > 1 ? 1 : t;
  const x = a.x + abx * t - p.x, y = a.y + aby * t - p.y, z = a.z + abz * t - p.z;
  return Math.sqrt(x * x + y * y + z * z);
}
