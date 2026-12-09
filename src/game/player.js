// First-person farmer: movement (walk/sprint/jump/dash), look, hotbar tools,
// viewmodel with arms + sway/bob/recoil, interactions, crow grabbing.
import * as THREE from 'three';
import { G, rand, clamp, pick } from './ctx.js';
import { input } from '../core/input.js';
import { sfx } from '../core/audio.js';
import { ITEMS, GUNS, THROWABLES, STRIKES, DEFENSES, CROP, CROPS } from '../data.js';
import { MAT } from '../core/materials.js';
import { buildGun, buildGadget, buildWateringCan, buildSeedBag, buildFPArm } from '../models/weapons.js';
import { Builder, cyl, rbox, sphere } from '../models/geo.js';
import { ic } from '../ui/ic.js';

export const SLOTS = ['gunA', 'gunB', 'can', 'seeds', 'throw', 'radio', 'build'];
const SLEEVE = '#d8423a';
const HOLD = {
  pistol: [0.2, -0.16, -0.48], revolver: [0.2, -0.16, -0.48], smg: [0.19, -0.175, -0.51], rifle: [0.18, -0.17, -0.48], bullpup: [0.18, -0.165, -0.54], lever: [0.18, -0.17, -0.48],
  sniper: [0.18, -0.17, -0.46], shotgun: [0.18, -0.175, -0.48], lmg: [0.2, -0.205, -0.46], minigun: [0.21, -0.225, -0.44], launcher: [0.21, -0.195, -0.42], flamer: [0.2, -0.205, -0.48],
  ray: [0.19, -0.175, -0.5], banjo: [0.16, -0.195, -0.48],
};
const RECOIL = { Pistol: 1, Revolver: 1.6, SMG: 0.55, Rifle: 0.7, Marksman: 1.3, Sniper: 2.4, Shotgun: 2.2, LMG: 0.7, Minigun: 0.25, Launcher: 2.2, Flamethrower: 0.05, Energy: 0.4, Novelty: 1.2 };
const _v = new THREE.Vector3(), _v2 = new THREE.Vector3(), _e = new THREE.Euler(0, 0, 0, 'YXZ');

function hammerModel() {
  const b = new Builder();
  b.add(cyl(0.018, 0.02, 0.32, 8), '#b07a48', { p: [0, -0.06, 0] });
  b.add(rbox(0.05, 0.06, 0.16, 0.012), '#7a7f88', { p: [0, 0.11, -0.02] });
  b.add(rbox(0.04, 0.04, 0.03, 0.01), '#5a5f68', { p: [0, 0.11, -0.11] });
  const g = new THREE.Group(); const m = new THREE.Mesh(b.build(), MAT.toon); g.add(m); return g;
}

export class Player {
  constructor() {
    this.pos = new THREE.Vector3(0, 0, 10.3);
    this.vel = new THREE.Vector3();
    this.yaw = 0; this.pitch = -0.32;
    this.onGround = true; this.eye = 1.62;
    this.stamina = 100; this.staminaT = 0;
    this.dashCharges = 2; this.dashT = 0; this.dashing = 0;
    this.slot = 0; this.prevSlot = 0;
    this.ammo = {}; this.reloading = 0; this.reloadTotal = 1; this.cool = 0; this.burstLeft = 0; this.burstT = 0; this.spin = 0;
    this.ads = 0; this.water = 1; this.pouring = false;
    this.held = null; this.throwCool = 0;
    this.bob = 0; this.bobAmt = 0; this.land = 0; this.stepT = 0;
    this.recoil = 0; this.camKick = 0; this.sway = new THREE.Vector2();
    this.focus = null;
    this.ray = new THREE.Ray();
    this.fovKick = 0;
    this.buildVM();
    this.equip(0, true);
  }

  // ------------------------------------------------------------ stats
  get speed() { const s = G.state; return 5.4 * (1 + (s.upgrades.boots || 0) * 0.06 + (s.perks.swift || 0) * 0.06) * (G.events && G.events.pieBuff ? 1.1 : 1); }
  get maxStamina() { const s = G.state; return 100 + (s.upgrades.boots || 0) * 15 + (s.perks.lungs || 0) * 20; }
  get maxDash() { return 2 + (G.state.perks.featherweight || 0); }
  get canCap() { return 1 + (G.state.upgrades.can || 0) * 0.4; }
  magSize(g) { const s = G.state; return Math.max(1, Math.round(g.mag * (1 + (s.upgrades.ammo || 0) * 0.1 + (s.perks.pockets || 0) * 0.15))); }
  currentGun() { const id = this.slot <= 1 ? G.state.loadout[this.slot] : null; return id ? ITEMS[id] : null; }

  // ------------------------------------------------------------ viewmodel
  buildVM() {
    const S = G.vmScene;
    this.vmRoot = new THREE.Group(); S.add(this.vmRoot);
    this.vmHold = new THREE.Group(); this.vmRoot.add(this.vmHold);
    this.vmItem = null;
    const hemi = new THREE.HemisphereLight('#e6f6ff', '#8a9a5a', 2.0); S.add(hemi);
    this.vmSun = new THREE.DirectionalLight('#fff3d6', 2.4); this.vmSun.position.set(0.4, 1, 0.3); S.add(this.vmSun);
    this.armR = buildFPArm(1, SLEEVE, 'grip');
    this.armL = buildFPArm(-1, SLEEVE, 'support');
    this.flash = new THREE.Mesh(new THREE.PlaneGeometry(0.22, 0.22), new THREE.MeshBasicMaterial({ color: '#ffd27a', transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, map: (() => { const c = document.createElement('canvas'); c.width = c.height = 64; const x = c.getContext('2d'); const g = x.createRadialGradient(32, 32, 0, 32, 32, 32); g.addColorStop(0, 'rgba(255,255,230,1)'); g.addColorStop(0.3, 'rgba(255,200,90,0.9)'); g.addColorStop(1, 'rgba(255,120,30,0)'); x.fillStyle = g; x.beginPath(); for (let i = 0; i < 16; i++) { const a = i / 16 * Math.PI * 2, r = i % 2 ? 14 : 32; x.lineTo(32 + Math.cos(a) * r, 32 + Math.sin(a) * r); } x.fill(); return new THREE.CanvasTexture(c); })() }));
    this.flash.visible = false;
    this.gunCache = {};
  }
  makeItemModel(slot) {
    const s = G.state;
    const g = new THREE.Group();
    let info = { type: 'tool', muzzle: new THREE.Vector3(0, 0, -0.3) };
    if (slot <= 1) {
      const id = s.loadout[slot];
      if (!id) { info.type = 'empty'; return { g, info }; }
      const item = ITEMS[id];
      const gm = buildGun(item);
      g.add(gm.group);
      info = { type: 'gun', item, muzzle: gm.muzzle.clone(), spinner: gm.spinner, hold: HOLD[item.m.t] || HOLD.rifle };
      // arms
      const R = this.armR.clone(); g.add(R);
      const L = this.armL.clone();
      if (item.m.t === 'pistol' || item.m.t === 'revolver') L.position.set(-0.035, -0.075, 0.02);
      else if (item.m.t === 'minigun' || item.m.t === 'lmg') L.position.set(-0.02, -0.02, gm.muzzle.z * 0.5);
      else if (item.m.t === 'launcher') L.position.set(-0.01, -0.04, gm.muzzle.z * 0.42);
      else L.position.set(0, -0.02, gm.muzzle.z * 0.55);
      g.add(L);
      this.flash.position.copy(gm.muzzle); this.flash.position.z -= 0.04;
      g.add(this.flash);
    } else if (slot === 2) {
      const c = buildWateringCan(); c.position.set(0, -0.2, 0); g.add(c);
      const R = this.armR.clone(); R.position.set(0, 0.0, 0.02); R.rotation.set(0, 0, -Math.PI / 2); g.add(R);
      info.hold = [0.23, -0.16, -0.5]; info.type = 'can'; info.muzzle.set(0, 0.07, -0.55);
      this.canModel = c;
    } else if (slot === 3) {
      const id = s.seedSel || 'carrot';
      const b = buildSeedBag(CROP[id] ? CROP[id].color : '#ff8a2a'); b.position.set(0.02, -0.06, -0.02); b.scale.setScalar(0.62); g.add(b);
      const R = this.armR.clone(); R.position.set(0.03, -0.02, 0.05); g.add(R);
      info.hold = [0.21, -0.16, -0.46]; info.type = 'seeds';
    } else if (slot === 4) {
      const id = this.selThrow();
      if (id) { const m = buildGadget(ITEMS[id]); m.position.set(0, 0.04, -0.02); g.add(m); }
      const R = this.armR.clone(); g.add(R);
      info.hold = [0.21, -0.16, -0.44]; info.type = 'throw';
    } else if (slot === 5) {
      const m = buildGadget({ m: { t: 'radio', body: '#5d6b3a' } }); m.position.set(0, 0.0, 0); g.add(m);
      const R = this.armR.clone(); g.add(R);
      info.hold = [0.2, -0.15, -0.44]; info.type = 'radio';
    } else if (slot === 6) {
      const m = hammerModel(); g.add(m);
      const R = this.armR.clone(); g.add(R);
      info.hold = [0.21, -0.16, -0.46]; info.type = 'build';
    }
    return { g, info };
  }
  refreshVM() {
    if (this.vmItem) this.vmHold.remove(this.vmItem);
    const { g, info } = this.makeItemModel(this.slot);
    this.vmItem = g; this.vmInfo = info; this.vmHold.add(g);
    if (info.type === 'gun') { const g0 = info.item; if (this.ammo[g0.id] === undefined) this.ammo[g0.id] = this.magSize(g0); }
  }
  equip(slot, instant = false) {
    if (slot === this.slot && !instant) return;
    if (this.reloading > 0) this.reloading = 0;
    this.prevSlot = this.slot; this.slot = slot; this.switchT = instant ? 0 : 0.3; this.spin = 0;
    if (!instant) sfx.click();
    if (instant) this.refreshVM(); else this.pendingVM = true;
    G.defenses && G.defenses.setGhost(slot === 6);
    G.hud && G.hud.refreshHotbar();
  }
  selThrow() { const s = G.state; const own = THROWABLES.filter(t => (s.throwables[t.id] || 0) > 0); if (!own.length) return null; if (!own.find(t => t.id === s.throwSel)) s.throwSel = own[0].id; return s.throwSel; }
  selStrike() { const s = G.state; const own = STRIKES.filter(t => (s.strikes[t.id] || 0) > 0); if (!own.length) return null; if (!own.find(t => t.id === s.strikeSel)) s.strikeSel = own[0].id; return s.strikeSel; }
  selDefense() { const s = G.state; const own = DEFENSES.filter(t => (s.defInv[t.id] || 0) > 0); if (!own.length) return null; if (!own.find(t => t.id === s.defSel)) s.defSel = own[0].id; return s.defSel; }
  cycle(kind) {
    const s = G.state;
    const list = kind === 'seeds' ? CROPS.filter(c => (s.seeds[c.id] || 0) > 0).map(c => c.id)
      : kind === 'throw' ? THROWABLES.filter(t => (s.throwables[t.id] || 0) > 0).map(t => t.id)
      : kind === 'radio' ? STRIKES.filter(t => (s.strikes[t.id] || 0) > 0).map(t => t.id)
      : DEFENSES.filter(t => (s.defInv[t.id] || 0) > 0).map(t => t.id);
    if (!list.length) { sfx.error(); return; }
    const key = { seeds: 'seedSel', throw: 'throwSel', radio: 'strikeSel', build: 'defSel' }[kind];
    const i = list.indexOf(s[key]);
    s[key] = list[(i + 1) % list.length];
    sfx.click(); this.refreshVM();
    G.defenses && G.defenses.setGhost(this.slot === 6);
    G.hud && G.hud.refreshHotbar();
    G.hud && G.hud.toast(kind === 'seeds' ? `${CROP[s[key]].icon} ${CROP[s[key]].name} seeds` : ITEMS[s[key]].name, 'sel');
  }

  // ------------------------------------------------------------ update
  update(dt) {
    const s = G.state;
    const active = G.mode === 'fp' && !G.paused;
    if (active) { this.look(); this.move(dt); this.actions(dt); }
    // camera
    const cam = G.camera;
    this.bob += Math.hypot(this.vel.x, this.vel.z) * dt * 1.9 * (this.onGround ? 1 : 0);
    const moving = this.onGround ? clamp(Math.hypot(this.vel.x, this.vel.z) / this.speed, 0, 1.4) : 0;
    this.bobAmt += (moving - this.bobAmt) * Math.min(1, dt * 8);
    this.land = Math.max(0, this.land - dt * 4);
    const bobY = Math.abs(Math.sin(this.bob)) * 0.05 * this.bobAmt - this.land * 0.15;
    if (G.mode === 'fp') cam.position.set(this.pos.x, this.pos.y + this.eye + bobY, this.pos.z);
    const sh = G.shake;
    this.camKick += (0 - this.camKick) * Math.min(1, dt * 10);
    _e.set(this.pitch + this.camKick + (Math.random() - 0.5) * sh * 0.04, this.yaw + (Math.random() - 0.5) * sh * 0.04, Math.sin(this.bob * 0.5) * 0.004 * this.bobAmt + (Math.random() - 0.5) * sh * 0.02, 'YXZ');
    if (G.mode === 'fp') cam.quaternion.setFromEuler(_e);
    const baseFov = s.settings.fov || 78;
    const gun = this.currentGun();
    const zoom = gun && gun.zoom && this.ads > 0.6 ? gun.zoom : null;
    const sprintK = this.sprinting ? 6 : 0;
    const tf = zoom ? zoom : baseFov - this.ads * 10 + sprintK + this.fovKick;
    this.fovKick *= 0.9;
    if (G.mode === 'fp' && Math.abs(cam.fov - tf) > 0.05) { cam.fov += (tf - cam.fov) * Math.min(1, dt * 14); cam.updateProjectionMatrix(); }
    cam.updateMatrixWorld();
    this.ray.origin.copy(cam.position); cam.getWorldDirection(this.ray.direction);
    this.updateVM(dt);
    if (this.held) this.updateHeld(dt);
    // timers
    this.cool -= dt; this.throwCool -= dt;
    if (this.dashCharges < this.maxDash) { this.dashT += dt; if (this.dashT > 2.6) { this.dashT = 0; this.dashCharges++; } }
    if (active) this.updateFocus();
  }

  look() {
    const s = G.state.settings;
    const sens = 0.0022 * (s.sens || 1) * (this.ads > 0.5 ? (this.currentGun() && this.currentGun().zoom ? 0.35 : 0.7) : 1);
    this.yaw -= input.mouse.dx * sens;
    this.pitch -= input.mouse.dy * sens * (s.invertY ? -1 : 1);
    if (input.touch) { this.yaw -= input.touchLook.x * 0.006 * (s.sens || 1); this.pitch -= input.touchLook.y * 0.006 * (s.sens || 1); input.touchLook.x = input.touchLook.y = 0; }
    this.pitch = clamp(this.pitch, -1.5, 1.5);
    this.sway.x += (input.mouse.dx * 0.0006 - this.sway.x) * 0.2; this.sway.y += (input.mouse.dy * 0.0006 - this.sway.y) * 0.2;
  }

  move(dt) {
    let fx = 0, fz = 0;
    if (input.down('KeyW') || input.down('ArrowUp')) fz -= 1;
    if (input.down('KeyS') || input.down('ArrowDown')) fz += 1;
    if (input.down('KeyA') || input.down('ArrowLeft')) fx -= 1;
    if (input.down('KeyD') || input.down('ArrowRight')) fx += 1;
    if (input.touch) { fx += input.touchMove.x; fz += input.touchMove.y; }
    const len = Math.hypot(fx, fz); if (len > 1) { fx /= len; fz /= len; }
    const sy = Math.sin(this.yaw), cy = Math.cos(this.yaw);
    const wx = fx * cy + fz * sy, wz = -fx * sy + fz * cy;
    let speed = this.speed;
    const wantSprint = (input.down('ShiftLeft') || input.down('ShiftRight') || input.touchSprint) && len > 0.1 && this.ads < 0.3;
    if (wantSprint && this.stamina > 0) { this.sprinting = true; speed *= 1.6; this.stamina -= 22 * dt; this.staminaT = 0.8; }
    else { this.sprinting = false; this.staminaT -= dt; if (this.staminaT < 0) this.stamina = Math.min(this.maxStamina, this.stamina + 28 * dt); }
    if (this.stamina < 0) this.stamina = 0;
    if (this.ads > 0.5) speed *= 0.65;
    if (this.held) speed *= 0.9;
    const acc = this.onGround ? 14 : 3;
    if (this.dashing > 0) this.dashing -= dt;
    else {
      this.vel.x += (wx * speed - this.vel.x) * Math.min(1, dt * acc);
      this.vel.z += (wz * speed - this.vel.z) * Math.min(1, dt * acc);
    }
    // jump
    if ((input.hit('Space') || input.touchJump) && this.onGround) { this.vel.y = 7.2; this.onGround = false; sfx.jump(); input.touchJump = false; }
    // dash
    if ((input.hit('KeyQ') || input.touchDash) && this.dashCharges > 0) {
      input.touchDash = false;
      const dx = len > 0.1 ? wx : -sy, dz = len > 0.1 ? wz : -cy;
      this.vel.x = dx * 17; this.vel.z = dz * 17; this.vel.y = Math.max(this.vel.y, 2);
      this.dashing = 0.2; this.dashCharges--; this.fovKick = 10; sfx.dash();
      G.fx.dust(this.pos.clone().setY(0.2), 4, 0.5);
      G.progress && G.progress.track('dash', 1);
    }
    this.vel.y -= 22 * dt;
    this.pos.addScaledVector(this.vel, dt);
    if (this.pos.y <= 0) {
      if (!this.onGround && this.vel.y < -6) { this.land = Math.min(1, -this.vel.y / 14); sfx.step(); G.fx.dust(this.pos.clone().setY(0.1), 3, 0.4); }
      this.pos.y = 0; this.vel.y = 0; this.onGround = true;
    } else this.onGround = this.pos.y < 0.01;
    G.world.collide(this.pos, 0.4);
    // footsteps
    if (this.onGround && Math.hypot(this.vel.x, this.vel.z) > 1) { this.stepT -= dt * Math.hypot(this.vel.x, this.vel.z) / 5; if (this.stepT < 0) { this.stepT = 0.42; sfx.step(); } }
  }

  // ------------------------------------------------------------ actions
  actions(dt) {
    const s = G.state;
    // slot keys
    for (let i = 0; i < SLOTS.length; i++) if (input.hit('Digit' + (i + 1))) { if (this.slot === i && i >= 3) this.cycle(SLOTS[i]); else this.equip(i); }
    if (input.mouse.wheel && !(this.currentGun() && this.ads > 0.5)) { const n = SLOTS.length; this.equip((this.slot + (input.mouse.wheel > 0 ? 1 : n - 1)) % n); }
    if (input.hit('KeyG')) this.quickThrow();
    if (input.hit('KeyE')) { this.interact(); this.eRep = 0.3; }
    else if (input.down('KeyE') && this.focus && this.focus.kind === 'plot') { this.eRep -= dt; if (this.eRep <= 0) { this.eRep = 0.14; this.interact(); } }   // hold E to sweep across the field
    if (input.hit('KeyX')) G.defenses && G.defenses.pickupFocused();
    const fire = input.mouse.left || input.touchFire, firePressed = input.mouse.leftPressed || input.touchFirePressed;
    input.touchFirePressed = false;
    const aim = input.mouse.right || input.touchAim;
    if (this.switchT > 0) {
      this.switchT -= dt;
      if (this.pendingVM && this.switchT < 0.15) { this.pendingVM = false; this.refreshVM(); }
      return;
    }
    if (this.held) {
      if (firePressed || input.hit('KeyE')) this.throwHeld();
      return;
    }
    const type = this.vmInfo ? this.vmInfo.type : 'empty';
    if (type === 'gun') {
      const gun = this.vmInfo.item;
      this.ads += ((aim ? 1 : 0) - this.ads) * Math.min(1, dt * 12);
      if (input.hit('KeyR') && this.ammo[gun.id] < this.magSize(gun) && this.reloading <= 0) this.startReload(gun);
      if (this.reloading > 0) {
        this.reloading -= dt;
        if (this.reloading <= 0) { this.ammo[gun.id] = this.magSize(gun); sfx.reload(1); }
        return;
      }
      this.fireLogic(gun, dt, fire, firePressed);
    } else {
      this.ads += (0 - this.ads) * Math.min(1, dt * 12);
      if (input.hit('KeyR')) { if (type === 'seeds' || type === 'throw' || type === 'radio' || type === 'build') this.cycle(type); }
      if (type === 'can') this.canLogic(dt, fire);
      else if (type === 'seeds') { if (fire) this.plantLogic(firePressed); }
      else if (type === 'throw') { if (firePressed) this.throwSelected(); }
      else if (type === 'radio') { if (firePressed) { const id = this.selStrike(); if (id) G.strikes.request(id); else { sfx.error(); G.hud.toast('No air support! Buy some at the Armory.', 'warn'); } } }
      else if (type === 'build') { if (firePressed) G.defenses.place(); }
    }
    this.pouring = type === 'can' && fire && this.water > 0;
  }

  fireLogic(gun, dt, fire, firePressed) {
    const spinGun = gun.spin;
    if (spinGun) {
      const want = fire || (input.mouse.right && gun.cat === 'Minigun');
      this.spin = clamp(this.spin + (want ? dt / 0.5 : -dt / 0.8), 0, 1);
      if (this.vmInfo.spinner) this.vmInfo.spinner.rotation.z += this.spin * dt * 40;
    }
    const ammo = this.ammo[gun.id];
    const continuous = gun.flame || gun.beam === 'laser' || gun.beam === 'freeze';
    if (continuous) {
      if (fire && ammo > 0) {
        this.contT = (this.contT || 0) + dt;
        const per = 60 / gun.rpm * (1 / this.rateMult());
        while (this.contT > per) { this.contT -= per; this.ammo[gun.id]--; if (this.ammo[gun.id] <= 0) break; }
        G.combat.continuous(gun, this.ray.origin, this.aimDir(gun), this.muzzleWorld(), dt);
        this.recoil = Math.min(1, this.recoil + dt * 2); this.firing = true;
        if (this.ammo[gun.id] <= 0) this.startReload(gun);
      } else { this.firing = false; G.combat.stopContinuous(); if (fire && ammo <= 0) this.startReload(gun); }
      return;
    }
    this.firing = false;
    if (this.burstLeft > 0) {
      this.burstT -= dt;
      if (this.burstT <= 0 && this.ammo[gun.id] > 0) { this.burstT = 0.065; this.burstLeft--; this.shoot(gun); }
      return;
    }
    if (this.cool > 0) return;
    const want = gun.auto ? fire : firePressed;
    if (!want) return;
    if (spinGun && this.spin < 0.6) return;
    if (ammo <= 0) { sfx.empty(); this.startReload(gun); return; }
    this.cool = 60 / gun.rpm / this.rateMult();
    if (gun.burst) { this.burstLeft = gun.burst - 1; this.burstT = 0.065; }
    this.shoot(gun);
  }
  rateMult() { const s = G.state; return (1 + (s.perks.trigger || 0) * 0.07) * (G.events && G.events.pieBuff ? 1.15 : 1); }
  startReload(gun) {
    if (this.reloading > 0) return;
    this.reloadTotal = this.reloading = gun.reload * (1 - (G.state.perks.quickhands || 0) * 0.1);
    sfx.reload(0);
    G.combat.stopContinuous && G.combat.stopContinuous();
  }
  aimDir(gun) {
    const d = this.ray.direction.clone();
    const sp = THREE.MathUtils.degToRad(gun.spread || 0) * (this.ads > 0.5 ? 0.45 : 1) * (this.onGround ? 1 : 1.6) * (this.sprinting ? 1.5 : 1);
    if (sp > 0) { d.x += rand(-1, 1) * sp * 0.6; d.y += rand(-1, 1) * sp * 0.6; d.z += rand(-1, 1) * sp * 0.6; d.normalize(); }
    return d;
  }
  muzzleWorld() {
    const v = this.vmInfo && this.vmInfo.muzzle ? this.vmInfo.muzzle.clone() : new THREE.Vector3(0, 0, -0.3);
    this.vmItem.updateWorldMatrix(true, false);
    v.applyMatrix4(this.vmItem.matrixWorld);
    return G.camera.localToWorld(v);
  }
  shoot(gun) {
    const s = G.state;
    this.ammo[gun.id]--;
    s.stats.shots++;
    const muzzle = this.muzzleWorld();
    const n = gun.pellets || 1;
    const dirs = [];
    for (let i = 0; i < n; i++) dirs.push(this.aimDir(gun));
    G.combat.fire(gun, this.ray.origin.clone(), dirs, muzzle, 'player');
    if (Math.random() < (s.perks.doubletap || 0) * 0.06) G.combat.fire(gun, this.ray.origin.clone(), [this.aimDir(gun)], muzzle, 'player');
    // feel
    const rk = RECOIL[gun.cat] || 1;
    this.recoil = Math.min(1.5, this.recoil + 0.35 * rk);
    this.camKick += 0.012 * rk * (this.ads > 0.5 ? 0.6 : 1);
    this.pitch += 0.006 * rk;
    this.flashT = 0.05;
    if (!gun.proj || gun.proj.type === 'rocket' || gun.proj.type === 'grenade') G.fx.muzzle(muzzle, gun.beam ? '#a8e8ff' : '#ffd27a', gun.cat === 'Shotgun' || gun.cat === 'Launcher' ? 1.6 : 1);
    if (this.ammo[gun.id] <= 0) setTimeout(() => { if (this.currentGun() === gun && this.ammo[gun.id] <= 0) this.startReload(gun); }, 250);
  }

  canLogic(dt, fire) {
    const cap = this.canCap;
    if (fire && this.water > 0) {
      this.water = Math.max(0, this.water - dt * 0.09 / cap);
      const sp = this.muzzleWorld();
      const dir = this.ray.direction.clone(); dir.y = Math.min(dir.y, -0.25); dir.normalize();
      for (let i = 0; i < 3; i++) G.fx.glow.spawn({ x: sp.x, y: sp.y, z: sp.z, vx: dir.x * 4 + rand(-0.4, 0.4), vy: dir.y * 3 + rand(0, 1), vz: dir.z * 4 + rand(-0.4, 0.4), g: 9.8, life: 0.6, s0: 0.09, s1: 0.06, r: 0.55, gg: 0.8, b: 1, shape: 0, fade: 0.5 });
      const r = new THREE.Ray(this.ray.origin, this.ray.direction.clone());
      const p = G.farm.plotFromRay(r, 7);
      const rate = dt * 1.4 * (1 + (G.state.upgrades.can || 0) * 0.4);
      if (p) { G.farm.water(p, rate); if (Math.random() < 0.3) G.fx.splash(p.pos.clone().setY(0.25), 2); }
      else {
        // water plots near the stream landing point
        const t = (0.2 - this.ray.origin.y) / Math.min(-0.05, this.ray.direction.y);
        const hit = this.ray.origin.clone().addScaledVector(this.ray.direction, Math.min(t, 4));
        for (const q of G.farm.plotsNear(hit, 1.4)) G.farm.water(q, rate);
      }
      sfx.water(true);
    } else if (fire && this.water <= 0) { sfx.empty(); if (!this.warnT || G.time - this.warnT > 2) { this.warnT = G.time; G.hud.toast(`Watering can is empty! Refill at a water pump ${ic('pump')}`, 'warn'); } }
    if (this.canModel) this.canModel.rotation.x += ((fire && this.water > 0 ? -0.75 : 0) - this.canModel.rotation.x) * Math.min(1, dt * 10);
    // auto refill at pumps
    const pumps = [G.world.stations.pump.pos]; if (G.world.pump2 && G.world.pump2.visible) pumps.push(G.world.pump2.position);
    for (const pp of pumps) if (Math.hypot(this.pos.x - pp.x, this.pos.z - pp.z) < 3 && this.water < 1) { this.water = Math.min(1, this.water + dt * 0.8); if (Math.random() < dt * 8) sfx.water(); if (this.water >= 1) { sfx.splash(); G.hud.toast('Watering can refilled!', 'ok'); } }
  }
  plantLogic(pressed) {
    const s = G.state;
    const id = s.seedSel;
    if (!id || !(s.seeds[id] > 0)) {
      const any = CROPS.find(c => (s.seeds[c.id] || 0) > 0);
      if (any) { s.seedSel = any.id; this.refreshVM(); G.hud.refreshHotbar(); }
      else if (pressed) { sfx.error(); G.hud.toast(`Out of seeds! Buy more at Dottie's Market ${ic('cart')}`, 'warn'); }
      return;
    }
    const p = G.farm.plotFromRay(this.ray, 6);
    if (p && !p.crop) {
      G.farm.plant(p, id);
      s.seeds[id]--;
      this.vmPunch = 0.25;
      G.hud.refreshHotbar();
      if (s.seeds[id] <= 0) G.hud.toast(`Out of ${CROP[id].name} seeds`, 'warn');
    } else if (pressed && p && G.farm.isRipe(p)) G.farm.harvest(p);
  }
  throwSelected() {
    const id = this.selThrow();
    if (!id) { sfx.error(); G.hud.toast(`No explosives! Buy some at the Armory ${ic('bomb')}`, 'warn'); return; }
    if (this.throwCool > 0) return;
    this.throwCool = 0.55; this.vmThrow = 0.35;
    G.state.throwables[id]--;
    const o = G.camera.localToWorld(new THREE.Vector3(0.25, -0.1, -0.6));
    const v = this.ray.direction.clone().multiplyScalar(19).add(new THREE.Vector3(0, 3.5, 0)).add(this.vel.clone().multiplyScalar(0.5));
    G.combat.throwItem(ITEMS[id], o, v);
    G.state.stats.thrown++;
    sfx.throwWhoosh();
    setTimeout(() => { this.refreshVM(); G.hud.refreshHotbar(); }, 300);
  }
  quickThrow() { if (this.slot === 4) this.throwSelected(); else { const prev = this.slot; this.slot = 4; this.refreshVM(); this.throwSelected(); this.slot = prev; setTimeout(() => this.refreshVM(), 320); } }

  // ------------------------------------------------------------ interaction
  updateFocus() {
    const s = G.state;
    let f = null;
    const o = this.ray.origin, d = this.ray.direction;
    if (this.held) f = { label: 'Throw the crow!', key: 'LMB' };
    else {
      const b = G.birds.grabbable(o, d, 4.2);
      if (b) f = { label: `Grab ${b.def.name}`, key: 'E', kind: 'bird', b };
      if (!f) {
        // one button farming: E picks, plants and waters whatever you look at
        const p = G.farm.plotFromRay(this.ray, 6);
        if (p && G.farm.isRipe(p)) f = { label: `Pick ${CROP[p.crop].icon}${p.giant ? ' GIANT!' : ''}`, key: 'E', kind: 'plot', p };
        else if (p && !p.crop) { const sd = this.seedFor(false); f = sd ? { label: `Plant ${CROP[sd.id].icon}${sd.buy ? ` · ${ic('coin')}${CROP[sd.id].seed}` : ''}`, key: 'E', kind: 'plot', p } : { label: `Need ${ic('coin')} for seeds`, key: '', kind: 'warn' }; }
        else if (p && p.crop && p.water < 0.05 && p.growth < 1) f = { label: `Water ${ic('drop')}`, key: 'E', kind: 'plot', p, cls: 'warn' };
        else if (p && p.crop) f = { label: `${CROP[p.crop].icon} ${Math.floor(p.growth * 100)}%`, key: '', kind: 'info' };
      }
      if (!f) {
        let best = null, bd = 1e9;
        for (const it of G.interactables) {
          if (it.cond && !it.cond()) continue;
          const dist = Math.hypot(it.pos.x - this.pos.x, it.pos.z - this.pos.z);
          if (dist > it.r) continue;
          _v.subVectors(it.pos, o).setY(0).normalize(); _v2.copy(d).setY(0).normalize();
          const facing = _v.dot(_v2);
          if (dist > 1.8 && facing < 0.35) continue;
          const score = dist - facing * 2;
          if (score < bd) { bd = score; best = it; }
        }
        if (best) f = { label: typeof best.label === 'function' ? best.label() : best.label, key: 'E', kind: 'station', it: best };
      }
      if (!f && G.defenses) { const df = G.defenses.focused(this.ray); if (df) f = { label: `Pick up ${df.def.name}`, key: 'X', kind: 'info' }; }
    }
    this.focus = f;
    G.hud && G.hud.setPrompt(f);
  }
  interact() {
    const f = this.focus;
    if (!f) return;
    if (f.kind === 'bird') this.grab(f.b);
    else if (f.kind === 'plot') this.farmAction(f.p);
    else if (f.kind === 'station') f.it.onUse();
  }
  /** Seed to plant: one you own, or the cheapest you can buy on the spot. */
  seedFor(buy) {
    const s = G.state;
    if ((s.seeds[s.seedSel] || 0) > 0) return { id: s.seedSel };
    const own = CROPS.find(c => (s.seeds[c.id] || 0) > 0);
    if (own) { if (buy) s.seedSel = own.id; return { id: own.id }; }
    const c = CROPS.filter(c => c.lvl <= s.level).sort((a, b) => a.seed - b.seed)[0];
    if (!c || s.coins < c.seed) return null;
    if (buy) { G.progress.spend(c.seed); s.seeds[c.id] = 1; s.seedSel = c.id; }
    return { id: c.id, buy: true };
  }
  farmAction(p) {
    const F = G.farm;
    if (F.isRipe(p)) { F.harvest(p); this.vmPunch = 0.25; return; }
    if (!p.crop) {
      const sd = this.seedFor(true);
      if (!sd) { sfx.error(); return; }
      if (sd.buy) G.fx.floatText(p.pos.clone().setY(1.3), `-${CROP[sd.id].seed} ${ic('coin')}`, 'bad', 0.8);
      F.plant(p, sd.id); G.state.seeds[sd.id]--; p.water = Math.max(p.water, 0.6);
      this.vmPunch = 0.25; G.hud.refreshHotbar();
      return;
    }
    if (p.water < 0.05 && p.growth < 1) {
      F.water(p, 1);
      G.fx.splash(p.pos.clone().setY(0.35), 6); sfx.splash(); this.vmPunch = 0.2;
    }
  }
  grab(b) {
    if (b.target) { b.target.targetedBy = Math.max(0, b.target.targetedBy - 1); b.target = null; }
    b.state = 'held'; b.frozen = 0; b.stun = 0; b.net = 0; b.burn = 0;
    this.held = b; sfx.squawk(); this.vmPunch = 0.3;
    G.hud.toast('Gotcha! Now THROW it at its friends!', 'ok');
    G.progress && G.progress.track('grab', 1);
  }
  updateHeld() {
    const b = this.held;
    if (!b.alive || b.state !== 'held') { this.held = null; return; }
    const p = G.camera.localToWorld(_v.set(0.28, -0.28, -1.0));
    b.pos.copy(p);
    b.yaw = this.yaw + Math.PI + Math.sin(G.time * 18) * 0.25; b.pitch = 0.3; b.roll = Math.sin(G.time * 23) * 0.3;
  }
  throwHeld() {
    const b = this.held; this.held = null;
    if (!b || !b.alive) return;
    b.state = 'thrown'; b.stateT = 0;
    b.vel.copy(this.ray.direction).multiplyScalar(26).add(_v.set(0, 3, 0));
    sfx.throwWhoosh(); sfx.squawk(); this.vmThrow = 0.35;
  }

  // ------------------------------------------------------------ viewmodel animation
  updateVM(dt) {
    const info = this.vmInfo || { hold: [0.2, -0.2, -0.4] };
    const hold = info.hold || HOLD.rifle;
    const gun = info.type === 'gun' ? info.item : null;
    const adsK = gun ? this.ads : 0;
    const zoomHide = gun && gun.zoom && this.ads > 0.85;
    this.vmRoot.visible = G.mode === 'fp' && !zoomHide;
    const bx = Math.sin(this.bob) * 0.012 * this.bobAmt, by = -Math.abs(Math.cos(this.bob)) * 0.012 * this.bobAmt;
    this.recoil = Math.max(0, this.recoil - dt * 6);
    const sw = this.switchT > 0 ? Math.sin(Math.min(1, this.switchT / 0.3) * Math.PI) : 0;
    const rl = this.reloading > 0 ? Math.sin((1 - this.reloading / this.reloadTotal) * Math.PI) : 0;
    let x = THREE.MathUtils.lerp(hold[0], 0, adsK), y = THREE.MathUtils.lerp(hold[1], -0.075 - (info.muzzle ? info.muzzle.y : 0.05) + 0.02, adsK), z = hold[2] + this.recoil * 0.05;
    x += bx * (1 - adsK * 0.8) - this.sway.x * 0.6; y += by * (1 - adsK * 0.8) + this.sway.y * 0.6 - sw * 0.35 - rl * 0.08 - this.land * 0.04;
    if (this.sprinting) { x += 0.02; y -= 0.03; }
    this.vmPunch = Math.max(0, (this.vmPunch || 0) - dt * 2);
    this.vmThrow = Math.max(0, (this.vmThrow || 0) - dt);
    const th = this.vmThrow > 0 ? Math.sin((1 - this.vmThrow / 0.35) * Math.PI) : 0;
    z -= this.vmPunch * 0.15 + th * 0.2; y += th * 0.1;
    this.vmHold.position.set(x, y, z);
    const toe = (info.type === 'gun' ? 0.085 : 0.12) * (1 - adsK);
    this.vmHold.rotation.set(this.recoil * 0.12 + rl * 0.5 - th * 0.8 + (this.sprinting ? -0.15 : 0) + 0.03 * (1 - adsK), toe - this.sway.x * 0.5 + (this.sprinting ? 0.35 : 0), rl * 0.6 + bx * 0.6 - 0.05 * (1 - adsK));
    if (this.flash) { this.flashT = (this.flashT || 0) - dt; this.flash.visible = this.flashT > 0; if (this.flash.visible) { this.flash.rotation.z = Math.random() * 6; this.flash.scale.setScalar(rand(0.8, 1.4)); } }
    if (this.held) { this.vmHold.position.y -= 0.25; }
    // match viewmodel light to the sun
    if (G.world.sunDir) { this.vmSun.position.copy(G.world.sunDir).applyQuaternion(G.camera.quaternion.clone().invert()); this.vmSun.color.copy(G.world.sun.color); }
  }
}
