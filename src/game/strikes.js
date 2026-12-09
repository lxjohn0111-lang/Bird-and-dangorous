// Air support called on the radio: steerable drone missile (thermal cam),
// helicopter gunship ride, bombing runs, artillery barrages, cluster
// missiles, orbital laser, satellite railgun and the (harmless) popcorn nuke.
import * as THREE from 'three';
import { G, rand, pick, clamp } from './ctx.js';
import { ITEMS } from '../data.js';
import { MAT } from '../core/materials.js';
import { Builder, sphere, cyl, cone, capsule, rbox, box, torus } from '../models/geo.js';
import { input } from '../core/input.js';
import { sfx, setMusicMode } from '../core/audio.js';
import { sdk } from '../core/sdk.js';
import { ic } from '../ui/ic.js';

const _v = new THREE.Vector3(), _v2 = new THREE.Vector3(), _e = new THREE.Euler(0, 0, 0, 'YXZ');
const RX = Math.PI / 2;

function planeModel(kind = 'biplane') {
  const g = new THREE.Group(); const b = new Builder();
  const big = kind === 'bomber';
  const k = big ? 2.2 : 1;
  const body = big ? '#7a8a96' : '#d8423a', wing = big ? '#8a9aa6' : '#f4ead2';
  b.add(capsule(0.55 * k, 3.4 * k, 6, 14), body, { r: [RX, 0, 0] });
  b.add(sphere(0.45 * k, 12, 10), '#9adfff', { p: [0, 0.45 * k, 0.6 * k], s: [0.8, 0.6, 1.1] });
  b.add(rbox(7 * k, 0.12 * k, 1.3 * k, 0.05), wing, { p: [0, 0.0, 0.4 * k] });
  if (!big) { b.add(rbox(7, 0.12, 1.3, 0.05), wing, { p: [0, 1.2, 0.4] }); for (const s of [-1, 1]) for (const z of [-0.1, 0.8]) b.add(cyl(0.04, 0.04, 1.2, 5), '#5a3a2a', { p: [s * 2.6, 0.6, z] }); }
  b.add(rbox(2.4 * k, 0.1, 0.8 * k, 0.04), wing, { p: [0, 0.2 * k, -2.3 * k] });
  b.add(rbox(0.1, 1.1 * k, 0.9 * k, 0.04), body, { p: [0, 0.7 * k, -2.3 * k] });
  for (const s of [-1, 1]) b.add(sphere(0.13 * k, 8, 6), '#ffffff', { p: [s * 3.4 * k, 0, 0.4 * k] });
  if (big) for (const s of [-1, 1]) for (const x of [1.4, 2.6]) b.add(cyl(0.3, 0.35, 1.2, 10), '#5a6a76', { p: [s * x * k, -0.2, 1.0 * k], r: [RX, 0, 0] });
  else { b.add(cyl(0.05, 0.05, 1.0, 5), '#3a3a3a', { p: [-0.6, -0.9, 0.6], r: [0, 0, 0.4] }); b.add(cyl(0.05, 0.05, 1.0, 5), '#3a3a3a', { p: [0.6, -0.9, 0.6], r: [0, 0, -0.4] }); for (const s of [-1, 1]) b.add(cyl(0.3, 0.3, 0.15, 12), '#2a2a2a', { p: [s * 0.8, -1.35, 0.6], r: [0, 0, RX] }); }
  g.add(new THREE.Mesh(b.build(), MAT.toon));
  const pb = new Builder(); pb.add(rbox(0.12, 2.2 * k, 0.05, 0.03), '#3a2a1a'); pb.add(sphere(0.18 * k, 8, 6), '#ffd23a', { p: [0, 0, 0.05] });
  const prop = new THREE.Mesh(pb.build(), MAT.toon); prop.position.set(0, 0, 2.3 * k); g.add(prop); g.userData.prop = prop;
  g.traverse(o => { if (o.isMesh) o.castShadow = true; });
  return g;
}
function heliModel(cannon) {
  const g = new THREE.Group(); const b = new Builder();
  const body = cannon ? '#4a5a3a' : '#3a7a8a';
  b.add(sphere(1, 18, 14), body, { p: [0, 0, 0.3], s: [1.35, 1.25, 2.1] });
  b.add(sphere(1, 16, 12), '#a8e4ff', { p: [0, 0.25, 1.4], s: [1.0, 0.85, 0.9] });
  b.add(capsule(0.28, 4.2, 4, 10), body, { p: [0, 0.35, -3.3], r: [RX + 0.08, 0, 0] });
  b.add(rbox(0.12, 1.4, 0.9, 0.05), body, { p: [0, 1.0, -5.4] });
  b.add(rbox(1.6, 0.1, 0.6, 0.05), body, { p: [0, 0.4, -5.2] });
  for (const s of [-1, 1]) { b.add(capsule(0.07, 3.2, 3, 8), '#2a2a2a', { p: [s * 1.1, -1.45, 0.3], r: [RX, 0, 0] }); for (const z of [-0.6, 1.0]) b.add(cyl(0.05, 0.05, 0.5, 5), '#2a2a2a', { p: [s * 0.95, -1.15, z], r: [0, 0, s * 0.4] }); }
  b.add(cyl(0.18, 0.25, 0.5, 10), '#2a2a2a', { p: [0, 1.35, 0.2] });
  for (const s of [-1, 1]) { b.add(rbox(0.9, 0.12, 0.5, 0.04), body, { p: [s * 1.5, -0.2, 0.2] }); b.add(cyl(0.16, 0.16, 1.1, 10), cannon ? '#3a3a3a' : '#c8352c', { p: [s * 2.0, -0.35, 0.3], r: [RX, 0, 0] }); }
  b.add(rbox(0.5, 0.5, 0.06, 0.05), '#ffd23a', { p: [1.36, 0.1, -0.3], r: [0, RX, 0] });
  g.add(new THREE.Mesh(b.build(), MAT.toon));
  const rb = new Builder(); for (let i = 0; i < 4; i++) rb.add(rbox(0.32, 0.05, 5.4, 0.02), '#2a2a2a', { p: [0, 0, 2.7], r: [0, i * RX, 0], m: new THREE.Matrix4().makeRotationY(i * RX).multiply(new THREE.Matrix4().makeTranslation(0, 0, 2.6)) });
  const rotor = new THREE.Mesh(rb.build(), MAT.toon); rotor.position.set(0, 1.65, 0.2); g.add(rotor); g.userData.rotor = rotor;
  const tb = new Builder(); tb.add(rbox(0.06, 1.3, 0.15, 0.02), '#2a2a2a'); tb.add(rbox(0.06, 0.15, 1.3, 0.02), '#2a2a2a');
  const tail = new THREE.Mesh(tb.build(), MAT.toon); tail.position.set(0.15, 1.0, -5.5); g.add(tail); g.userData.tail = tail;
  g.traverse(o => { if (o.isMesh) o.castShadow = true; });
  return g;
}

export class Strikes {
  constructor(scene) {
    this.scene = scene;
    this.active = []; // timed sequences
    this.markers = [];
    this.orbital = null; this.railMode = null; this.drone = null; this.heli = null;
    this.overlay = document.getElementById('strikeOverlay');
  }
  consume(id) {
    const s = G.state;
    if (!(s.strikes[id] > 0)) return false;
    if (Math.random() < (s.perks.airmail || 0) * 0.15) { G.hud.toast(`${ic('radio')} Air Mail! Charge not used.`, 'ok'); }
    else s.strikes[id]--;
    G.progress.track('strike', 1);
    G.hud.refreshHotbar();
    return true;
  }
  busy() { return !!(this.drone || this.heli || this.orbital || this.railMode || this.nuking); }
  aimPoint(max = 160) {
    const r = G.player.ray;
    if (r.direction.y < -0.02) { const t = -r.origin.y / r.direction.y; if (t < max) return r.origin.clone().addScaledVector(r.direction, t).setY(0); }
    return r.origin.clone().addScaledVector(_v.copy(r.direction).setY(0).normalize(), 40).setY(0);
  }
  request(id) {
    const it = ITEMS[id];
    if (this.busy()) { sfx.error(); G.hud.toast('Air support is busy!', 'warn'); return; }
    if (!G.director.isDay && it.mode !== 'nuke') { sfx.error(); G.hud.toast('No crows to strike right now.', 'warn'); return; }
    if (!this.consume(id)) return;
    sfx.click(); G.player.vmPunch = 0.3;
    switch (it.mode) {
      case 'drone': this.startDrone(it); break;
      case 'heli': this.startHeli(it); break;
      case 'laser': this.orbital = { it, t: 0, pos: this.aimPoint(120), dur: it.duration }; G.hud.banner('ORBITAL LASER ONLINE — AIM WITH YOUR MOUSE', 'strike', 2); sfx.siren(); break;
      case 'rail': this.railMode = { it, left: it.count, t: 0 }; G.hud.banner(`SATELLITE RAILGUN — ${it.count} SHOTS. CLICK TO FIRE!`, 'strike', 2.5); break;
      case 'nuke': this.startNuke(it); break;
      default: {
        const p = this.aimPoint();
        this.marker(p);
        G.hud.banner(`${it.name.toUpperCase()} INCOMING!`, 'strike', 2);
        sfx.whistle();
        this.active.push({ it, pos: p, t: -2.0, dir: _v.copy(G.player.ray.direction).setY(0).normalize().clone(), fired: 0 });
      }
    }
  }
  marker(p) {
    const m = { pos: p.clone(), t: 3.5 };
    this.markers.push(m);
    G.fx.ring(p.clone().setY(0.1), 10, '#ff3a2a', 1.2);
  }

  // ------------------------------------------------------------ drone
  startDrone(it) {
    const p = new THREE.Vector3(G.player.pos.x * 0.3, 70, G.player.pos.z * 0.3 + 30);
    this.drone = { it, pos: p, yaw: 0, pitch: -1.15, speed: 16, t: 0, boost: 0, done: 0 };
    G.mode = 'drone';
    document.body.classList.add('thermal');
    this.overlay.className = 'drone'; this.overlay.style.display = 'block';
    G.hud.banner('DRONE MISSILE — STEER WITH MOUSE, CLICK TO BOOST', 'strike', 2.5);
    sfx.whistle();
  }
  updateDrone(dt) {
    const d = this.drone; const cam = G.camera;
    d.t += dt;
    if (d.done > 0) { d.done -= dt; if (d.done <= 0) this.endDrone(); return; }
    d.yaw -= input.mouse.dx * 0.0018; d.pitch = clamp(d.pitch - input.mouse.dy * 0.0018, -1.5, -0.15);
    if (input.touch) { d.yaw -= input.touchLook.x * 0.005; d.pitch = clamp(d.pitch - input.touchLook.y * 0.005, -1.5, -0.15); input.touchLook.x = input.touchLook.y = 0; }
    if (input.mouse.left || input.touchFire) d.boost = Math.min(1, d.boost + dt * 3);
    const sp = 16 + d.boost * 45 + d.t * 3;
    _e.set(d.pitch, d.yaw, 0, 'YXZ'); cam.quaternion.setFromEuler(_e);
    const fwd = _v.set(0, 0, -1).applyQuaternion(cam.quaternion);
    d.pos.addScaledVector(fwd, sp * dt);
    cam.position.copy(d.pos);
    if (Math.abs(cam.fov - 62) > 0.1) { cam.fov = 62; cam.updateProjectionMatrix(); }
    if (Math.random() < dt * 20) G.fx.smokePuff(d.pos.clone().addScaledVector(fwd, -1.5), 1, 0.4, '#e8e8e0', 0.2, 0.6);
    G.hud.setDroneAlt(d.pos.y, sp);
    const hit = G.birds.list.some(b => b.alive && b.state !== 'dead' && b.pos.distanceTo(d.pos) < b.radius + 1.2);
    if (d.pos.y <= 0.5 || hit || d.t > 14) {
      const p = d.pos.clone(); p.y = Math.max(0.5, p.y);
      G.combat.explode(p, d.it.radius * G.combat.boomMult(), d.it.dmg * G.combat.dmgMult(), 'normal', { owner: 'player', src: 'strike' });
      d.done = 1.1; G.shake = 1;
      cam.position.copy(p).add(_v.set(0, 14, 16)); cam.lookAt(p);
      this.overlay.className = 'drone static';
    }
  }
  endDrone() {
    this.drone = null; G.mode = 'fp';
    document.body.classList.remove('thermal');
    this.overlay.style.display = 'none'; this.overlay.className = '';
    G.hud.setDroneAlt(null);
  }

  // ------------------------------------------------------------ helicopter
  startHeli(it) {
    const m = heliModel(it.cannon);
    this.scene.add(m);
    this.heli = { it, m, t: 0, a: Math.atan2(G.player.pos.z, G.player.pos.x), yaw: 0, pitch: -0.35, cool: 0, rcool: 0, enter: 1 };
    G.mode = 'heli';
    this.overlay.className = 'heli'; this.overlay.style.display = 'block';
    G.hud.banner(`${it.name.toUpperCase()} — LMB: ${it.cannon ? 'CANNON' : 'DOOR GUN'} · RMB: ROCKETS`, 'strike', 3);
    G.player.vmRoot.visible = false;
  }
  updateHeli(dt) {
    const h = this.heli; const cam = G.camera; const it = h.it;
    h.t += dt;
    h.enter = Math.max(0, h.enter - dt * 0.5);
    h.a += dt * 0.16;
    const R = 26 + h.enter * 50, Y = 20 + h.enter * 20 + Math.sin(h.t * 0.8) * 1.5;
    const pos = _v.set(Math.cos(h.a) * R, Y, Math.sin(h.a) * R);
    h.m.position.copy(pos);
    // heli faces tangent direction
    const tang = _v2.set(-Math.sin(h.a), 0, Math.cos(h.a));
    h.m.rotation.set(0.12, Math.atan2(tang.x, tang.z), -0.18);
    h.m.userData.rotor.rotation.y += dt * 30; h.m.userData.tail.rotation.x += dt * 40;
    if (Math.random() < dt * 8) sfx.rotor();
    // camera at the right-hand door looking inward
    h.m.updateMatrixWorld();
    const doorPos = new THREE.Vector3(-1.85, 0.35, 0.5).applyMatrix4(h.m.matrixWorld);
    cam.position.copy(doorPos);
    h.yaw -= input.mouse.dx * 0.002 * (G.state.settings.sens || 1); h.pitch = clamp(h.pitch - input.mouse.dy * 0.002 * (G.state.settings.sens || 1), -1.45, 0.4);
    if (input.touch) { h.yaw -= input.touchLook.x * 0.005; h.pitch = clamp(h.pitch - input.touchLook.y * 0.005, -1.45, 0.4); input.touchLook.x = input.touchLook.y = 0; }
    const baseYaw = Math.atan2(pos.x, pos.z); // look inward at the farm
    _e.set(h.pitch, baseYaw + h.yaw, 0, 'YXZ'); cam.quaternion.setFromEuler(_e);
    if (Math.abs(cam.fov - 70) > 0.1) { cam.fov = 70; cam.updateProjectionMatrix(); }
    cam.updateMatrixWorld();
    const dir = new THREE.Vector3(0, 0, -1).applyQuaternion(cam.quaternion);
    const muzzle = cam.localToWorld(new THREE.Vector3(0.4, -0.4, -1.2));
    h.cool -= dt; h.rcool -= dt;
    if ((input.mouse.left || input.touchFire) && h.cool <= 0) {
      if (it.cannon) { h.cool = 0.28; G.combat.spawnProj('shell', muzzle.clone(), dir.clone().multiplyScalar(90), { dmg: it.dmg * G.combat.dmgMult(), radius: it.radius, owner: 'player', src: 'strike' }); sfx.shot('launcher'); G.shake = 0.15; }
      else { h.cool = 0.045; const d = dir.clone().add(_v.set(rand(-0.02, 0.02), rand(-0.02, 0.02), rand(-0.02, 0.02))).normalize(); G.combat.fire({ id: 'doorgun', dmg: it.dmg * 0.6, cat: 'Minigun', range: 160, pierce: 2 }, cam.position.clone(), [d], muzzle, 'player'); G.shake = Math.max(G.shake, 0.06); }
      G.fx.muzzle(muzzle, '#ffd27a', 1.2);
    }
    if ((input.mouse.right || input.touchAim) && h.rcool <= 0) {
      h.rcool = 0.5;
      for (const s of [-1, 1]) { const m = new THREE.Vector3(s * 2.0, -0.35, 1.0).applyMatrix4(h.m.matrixWorld); const tgt = cam.position.clone().addScaledVector(dir, 60); G.combat.spawnProj('rocket', m, tgt.sub(m).normalize().multiplyScalar(55), { dmg: it.dmg * 3 * G.combat.dmgMult(), radius: 7, owner: 'player', src: 'strike', homing: 1 }); }
      sfx.shot('launcher');
    }
    G.hud.setStrikeTimer(Math.max(0, it.duration - h.t), it.duration);
    if (h.t > it.duration) this.endHeli();
  }
  endHeli() {
    this.scene.remove(this.heli.m); this.heli = null; G.mode = 'fp';
    this.overlay.style.display = 'none'; this.overlay.className = '';
    G.hud.setStrikeTimer(null);
    G.player.vmRoot.visible = true;
  }

  // ------------------------------------------------------------ nuke
  startNuke(it) {
    const f = new THREE.Vector3(-Math.sin(G.player.yaw), 0, -Math.cos(G.player.yaw));
    const gz = G.player.pos.clone().setY(0).addScaledVector(f, 55); if (gz.length() > 62) gz.setLength(62);
    this.nuking = { it, t: 0, phase: 0, gz };
    sfx.siren(); setMusicMode('nuke');
    G.hud.banner(it.mega ? 'CORN-UCOPIA DOOMSDAY INBOUND!!!' : 'POPCORN NUKE INBOUND!', 'nuke', 3.5);
    const plane = planeModel('bomber'); plane.position.set(gz.x - 200, 90, gz.z); plane.rotation.y = Math.PI / 2; this.scene.add(plane);
    this.nuking.plane = plane;
  }
  updateNuke(dt) {
    const n = this.nuking; n.t += dt;
    const pl = n.plane;
    if (pl) { pl.position.x += 80 * dt; pl.userData.prop.rotation.z += dt * 40; if (pl.position.x > 260) { this.scene.remove(pl); n.plane = null; } }
    if (n.phase === 0 && n.plane && n.plane.position.x > n.gz.x - 5) {
      n.phase = 1;
      const bb = new Builder();
      bb.add(sphere(1.2, 16, 12), '#f2c23a', { s: [1, 1, 1.8], r: [RX, 0, 0] });
      bb.add(cone(0.9, 1.2, 4), '#c89a2a', { p: [0, 2.4, 0] });
      bb.add(torus(1.1, 0.1, 6, 20), '#ff4f86', { r: [RX, 0, 0] });
      const chute = new Builder(); chute.add(sphere(3.5, 18, 8), (p) => new THREE.Color(Math.sin(Math.atan2(p.z, p.x) * 4) > 0 ? '#ff4f4f' : '#ffffff'), { p: [0, 7, 0], s: [1, 0.55, 1] });
      const bomb = new THREE.Group(); bomb.add(new THREE.Mesh(bb.build(), MAT.toon)); const c = new THREE.Mesh(chute.build(), MAT.toonDS); bomb.add(c);
      bomb.position.set(n.gz.x, 85, n.gz.z); this.scene.add(bomb); n.bomb = bomb;
    }
    if (n.phase === 1) {
      n.bomb.position.y -= dt * 22; n.bomb.rotation.y += dt;
      if (n.bomb.position.y < 6) { this.scene.remove(n.bomb); n.phase = 2; n.t2 = 0; this.detonateNuke(n.it, n.gz); }
    }
    if (n.phase === 2) {
      n.t2 += dt;
      // popcorn mushroom
      if (n.t2 < 3.5) {
        for (let k = 0; k < 6; k++) {
          const h = n.t2 * 14; const cap = Math.random() < 0.5;
          const a = rand(0, 6.28), r = cap ? rand(4, 14) * Math.min(1, n.t2) : rand(0, 4);
          G.fx.smoke.spawn({ x: n.gz.x + Math.cos(a) * r, y: cap ? h + rand(-3, 3) : rand(0, h), z: n.gz.z + Math.sin(a) * r, vx: Math.cos(a) * 2, vy: rand(2, 6), vz: Math.sin(a) * 2, drag: 1, life: rand(2, 3.5), s0: 1, s1: rand(3, 6), curve: 1, r: 1, gg: rand(0.9, 0.98), b: rand(0.7, 0.86), ground: false });
        }
        if (Math.random() < dt * 20) G.fx.popcorn(new THREE.Vector3(n.gz.x + rand(-6, 6), n.t2 * 12, n.gz.z + rand(-6, 6)), 6, 1.5);
      }
      if (n.t2 > 5) { this.nuking = null; setMusicMode('day'); }
    }
  }
  detonateNuke(it, gz = new THREE.Vector3()) {
    const flash = document.getElementById('flash'); flash.classList.remove('on'); void flash.offsetWidth; flash.classList.add('on');
    G.fx.explosion(gz.clone().setY(6), 30, 'nuke');
    for (let i = 0; i < 3; i++) G.fx.ring(gz.clone().setY(0.3), 60 + i * 30, '#fff6d8', 1.2 + i * 0.4);
    sfx.explosion(4); sfx.explosion(3);
    G.shake = 2;
    G.slowmo = 2.2;
    if (it.mega) { G.events.coinMult = 2; setTimeout(() => { G.events.coinMult = 1; }, 6000); }
    let i = 0;
    for (const b of G.birds.list) {
      if (!b.alive || b.state === 'dead') continue;
      const bb = b; const delay = 0.05 + (i++ % 40) * 0.03;
      G.combat.later(delay, () => { if (bb.alive && bb.state !== 'dead') G.birds.damage(bb, 999999, { explosive: true, noNumber: true, src: 'nuke', style: 'popcorn', knock: new THREE.Vector3(rand(-4, 4), 8, rand(-4, 4)) }); });
    }
    G.state.stats.nukes++;
    sdk.happytime();
    G.progress.track('nuke', 1);
  }

  // ------------------------------------------------------------ update
  update(dt) {
    if (this.drone) this.updateDrone(dt);
    if (this.heli) this.updateHeli(dt);
    if (this.nuking) this.updateNuke(dt);
    for (let i = this.markers.length - 1; i >= 0; i--) { const m = this.markers[i]; m.t -= dt; if (Math.random() < dt * 14) G.fx.smokePuff(m.pos.clone().setY(0.3), 1, 0.8, '#ff4a3a', 0.6, 1.4); if (m.t <= 0) this.markers.splice(i, 1); }
    // orbital laser
    if (this.orbital) {
      const o = this.orbital; o.t += dt;
      const tgt = G.mode === 'fp' ? this.aimPoint(140) : o.pos;
      o.pos.lerp(tgt, Math.min(1, dt * 3));
      const top = o.pos.clone().setY(220);
      G.fx.streak(top, o.pos, '#ff4a8a', 1.6, 0.04); G.fx.streak(top, o.pos, '#ffffff', 0.6, 0.04);
      G.fx.glowAt(o.pos.clone().setY(0.5), '#ff6aa0', 6, 0.08);
      if (Math.random() < dt * 30) G.fx.flame(o.pos.clone().add(_v.set(rand(-2, 2), 0.2, rand(-2, 2))), _v2.set(rand(-2, 2), rand(3, 8), rand(-2, 2)), 1.0);
      if (Math.random() < dt * 10) sfx.shot('laser');
      for (const b of G.birds.list) { if (!b.alive || b.state === 'dead') continue; if (Math.hypot(b.pos.x - o.pos.x, b.pos.z - o.pos.z) < o.it.radius * 0.5 + b.radius) { G.birds.damage(b, o.it.dmg * dt * 2, { src: 'strike', burn: 40, silent: true, noNumber: true }); G.combat.accum(b, o.it.dmg * dt * 2); } }
      G.birds.scare(o.pos, 10, dt);
      G.shake = Math.max(G.shake, 0.12);
      G.hud.setStrikeTimer(Math.max(0, o.dur - o.t), o.dur);
      if (o.t > o.dur) { this.orbital = null; G.hud.setStrikeTimer(null); }
    }
    // rail satellite
    if (this.railMode) {
      const r = this.railMode; r.t += dt;
      const p = this.aimPoint(160);
      G.fx.glowAt(p.clone().setY(0.3), '#7fd8ff', 3, 0.05, 2);
      if (G.mode === 'fp' && (input.mouse.leftPressed || input.touchFirePressed) && G.player.slot === 5) {
        input.mouse.leftPressed = false;
        r.left--;
        const top = p.clone().setY(260);
        G.fx.streak(top, p, '#7fd8ff', 1.2, 0.4); G.fx.streak(top, p, '#ffffff', 0.4, 0.4);
        const hits = G.birds.rayHits(top, new THREE.Vector3(0, -1, 0), 260, 2);
        for (const h of hits) G.birds.damage(h.b, r.it.dmg, { src: 'strike', crit: true });
        G.combat.explode(p.clone().setY(0.5), r.it.radius * G.combat.boomMult(), r.it.dmg * 0.6 * G.combat.dmgMult(), 'blue', { owner: 'player', src: 'strike' });
        sfx.shot('rail'); G.shake = 0.8;
        G.hud.toast(`Railgun: ${r.left} shots left`, 'sel');
      }
      if (r.left <= 0 || r.t > 25) { this.railMode = null; }
    }
    // timed strikes (barrage, bombers, missiles)
    for (let i = this.active.length - 1; i >= 0; i--) {
      const a = this.active[i]; a.t += dt; const it = a.it;
      if (a.t < 0) continue;
      if (it.mode === 'barrage') {
        a.acc = (a.acc || 0) + dt;
        while (a.acc > 0.2 && a.fired < it.count) {
          a.acc -= 0.2; a.fired++;
          const p = a.pos.clone().add(_v.set(rand(-10, 10), 0, rand(-10, 10)));
          G.combat.spawnProj('shell', p.clone().setY(60), new THREE.Vector3(rand(-2, 2), -70, rand(-2, 2)), { dmg: it.dmg * G.combat.dmgMult(), radius: it.radius * G.combat.boomMult(), owner: 'strike', src: 'strike' });
        }
        if (a.fired >= it.count && a.t > 5) this.active.splice(i, 1);
      } else if (it.mode === 'bomber') {
        if (!a.plane) {
          a.plane = planeModel(it.wide ? 'bomber' : 'biplane'); this.scene.add(a.plane);
          a.start = a.pos.clone().addScaledVector(a.dir, -110).setY(it.wide ? 45 : 32); a.plane.position.copy(a.start);
          a.plane.lookAt(a.start.clone().add(a.dir)); a.dropped = 0; sfx.rotor();
        }
        const sp = it.wide ? 45 : 38;
        a.plane.position.addScaledVector(a.dir, sp * dt); a.plane.userData.prop.rotation.z += dt * 40;
        if (Math.random() < dt * 6) sfx.rotor();
        const along = a.plane.position.clone().sub(a.pos).dot(a.dir);
        const span = it.wide ? 45 : 30;
        const want = Math.floor(clamp((along + span / 2 + 18) / span, 0, 1) * it.count);
        while (a.dropped < want) {
          a.dropped++;
          for (const off of (it.wide ? [-5, 5] : [0])) {
            const side = _v.set(-a.dir.z, 0, a.dir.x).multiplyScalar(off);
            const bp = a.plane.position.clone().add(side).add(_v2.set(0, -1, 0));
            const p = G.combat.spawnProj('bomb', bp, a.dir.clone().multiplyScalar(sp * 0.9), { grav: 18, dmg: it.dmg * G.combat.dmgMult(), radius: it.radius * G.combat.boomMult(), owner: 'strike', src: 'strike' });
          }
        }
        if (along > 140) { this.scene.remove(a.plane); this.active.splice(i, 1); }
      } else if (it.mode === 'missiles') {
        a.acc = (a.acc || 0) + dt;
        while (a.acc > 0.12 && a.fired < it.count) {
          a.acc -= 0.12; a.fired++;
          const from = a.pos.clone().add(_v.set(-90 + rand(-10, 10), 80, -60 + rand(-10, 10)));
          const v = a.pos.clone().add(_v2.set(rand(-8, 8), 6, rand(-8, 8))).sub(from).normalize().multiplyScalar(55);
          G.combat.spawnProj('missile', from, v, { dmg: it.dmg * G.combat.dmgMult(), radius: it.radius * G.combat.boomMult(), homing: 3, owner: 'strike', src: 'strike', life: 8 });
        }
        if (a.fired >= it.count) this.active.splice(i, 1);
      }
    }
  }
}
