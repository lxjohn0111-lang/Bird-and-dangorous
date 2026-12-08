// The field: tilled plots, planting, watering, growth, crop health,
// harvesting, thirsty/ripe indicators.
import * as THREE from 'three';
import { G, rand, randi, clamp } from './ctx.js';
import { CROP, CROPS, RARITY } from '../data.js';
import { MAT } from '../core/materials.js';
import { cropGeometry, eatenGeometry } from '../models/plants.js';
import { Builder, rbox, capsule, sphere, cone, cyl, hash3 } from '../models/geo.js';
import { FIELD } from './world.js';
import { sfx } from '../core/audio.js';

const DRY = new THREE.Color('#d39a5e'), WET = new THREE.Color('#6a3a1e'), LOCKED = new THREE.Color('#9a8a52');
const _m = new THREE.Matrix4(), _q = new THREE.Quaternion(), _v = new THREE.Vector3(), _s = new THREE.Vector3(), _c = new THREE.Color();

function soilGeo() {
  const b = new Builder();
  b.add(rbox(1.9, 0.2, 1.9, 0.08, 2), (p, n) => new THREE.Color('#ffffff').multiplyScalar(n.y > 0.5 ? 1 : 0.82), { p: [0, 0.02, 0] });
  for (let i = -1; i <= 1; i++) b.add(capsule(0.16, 1.4, 3, 8), (p, n) => new THREE.Color('#ffffff').multiplyScalar(0.9 + Math.max(0, n.y) * 0.12), { p: [i * 0.55, 0.12, 0], r: [Math.PI / 2, 0, 0], s: [1, 1, 0.55] });
  for (let i = 0; i < 6; i++) b.add(sphere(0.05, 5, 4), '#bbbbbb', { p: [(hash3(i, 2, 1) - 0.5) * 1.6, 0.12, (hash3(i, 5, 3) - 0.5) * 1.6], s: [1, 0.6, 1] }, {}, { flat: true });
  return b.build();
}
function dropGeo() {
  const b = new Builder();
  b.add(sphere(0.12, 14, 10), '#5ac8ff', { p: [0, 0, 0] });
  b.add(cone(0.104, 0.2, 14), '#5ac8ff', { p: [0, 0.14, 0] });
  b.add(sphere(0.035, 8, 6), '#e8fbff', { p: [-0.045, 0.04, 0.09] });
  return b.build();
}
function barGeo() { const g = new THREE.PlaneGeometry(1, 1); g.translate(0.5, 0, 0); return g; }

export class Farm {
  constructor(scene) {
    this.scene = scene;
    const s = G.state;
    this.plots = [];
    const N = FIELD.cols * FIELD.rows;
    this.soil = new THREE.InstancedMesh(soilGeo(), MAT.toon, N);
    this.soil.instanceColor = new THREE.InstancedBufferAttribute(new Float32Array(N * 3), 3);
    this.soil.receiveShadow = true;
    scene.add(this.soil);
    this.drops = new THREE.InstancedMesh(dropGeo(), MAT.toon, N); this.drops.count = 0; this.drops.frustumCulled = false; scene.add(this.drops);
    this.barBg = new THREE.InstancedMesh(barGeo(), new THREE.MeshBasicMaterial({ color: '#2a1a12', depthTest: true }), N);
    this.barFg = new THREE.InstancedMesh(barGeo(), new THREE.MeshBasicMaterial({ color: '#ffffff' }), N);
    this.barFg.instanceColor = new THREE.InstancedBufferAttribute(new Float32Array(N * 3), 3);
    for (const m of [this.barBg, this.barFg]) { m.count = 0; m.frustumCulled = false; m.renderOrder = 3; scene.add(m); }
    for (let r = 0; r < FIELD.rows; r++) for (let c = 0; c < FIELD.cols; c++) {
      const i = this.plots.length;
      const x = FIELD.x0 + c * FIELD.step, z = FIELD.zSouth - r * FIELD.step;
      const mesh = new THREE.Mesh(cropGeometry('carrot', 0), MAT.plant);
      mesh.position.set(x, 0.13, z); mesh.rotation.y = hash3(c, r, 7) * 6.28; mesh.visible = false; mesh.castShadow = true;
      scene.add(mesh);
      this.plots.push({ i, c, r, x, z, pos: new THREE.Vector3(x, 0.3, z), crop: null, growth: 0, water: 0, hp: 0, maxHp: 1, stage: -1, eaten: false, giant: false, golden: false, pop: 0, mesh, lastHit: -99, wiggle: 0, targetedBy: 0, sparkT: Math.random() * 3 });
    }
    this.unlockedRows = 3 + (s.upgrades.field || 0);
    this.load();
    this.refreshSoil();
    // sign for locked rows
    this.sparkT = 0;
  }

  get unlocked() { return this.plots.filter(p => p.r < this.unlockedRows); }
  setUnlockedRows(n) { this.unlockedRows = Math.min(FIELD.rows, n); this.refreshSoil(); }

  load() {
    const s = G.state;
    if (!s.plots) {
      // first time on the farm: a few carrots are ready right away
      for (const p of this.plots) {
        if (p.r === 0) this.plant(p, 'carrot', true, p.c < 3 ? 1 : 0.72);
        else if (p.r === 1 && p.c > 0 && p.c < 5) this.plant(p, 'radish', true, 0.25);
        if (p.crop) p.water = 1;
      }
      return;
    }
    s.plots.forEach((d, i) => {
      const p = this.plots[i]; if (!p || !d) return;
      if (d === 'e') { p.eaten = true; return; }
      const [id, growth, water, hpk, giant] = d;
      if (!CROP[id]) return;
      this.plant(p, id, true, growth);
      p.water = water; p.hp = p.maxHp * hpk; p.giant = !!giant;
    });
  }
  serialize() {
    return this.plots.map(p => (p.crop ? [p.crop, +p.growth.toFixed(3), +p.water.toFixed(2), +(p.hp / p.maxHp).toFixed(2), p.giant ? 1 : 0] : p.eaten ? 'e' : 0));
  }

  refreshSoil() {
    for (const p of this.plots) {
      const locked = p.r >= this.unlockedRows;
      _m.compose(_v.set(p.x, locked ? -0.12 : 0, p.z), _q.identity(), _s.set(1, locked ? 0.5 : 1, 1));
      this.soil.setMatrixAt(p.i, _m);
      if (locked) _c.copy(LOCKED); else _c.copy(DRY).lerp(WET, clamp(p.water, 0, 1));
      this.soil.setColorAt(p.i, _c);
      if (locked) { p.mesh.visible = false; }
    }
    this.soil.instanceMatrix.needsUpdate = true; this.soil.instanceColor.needsUpdate = true;
  }

  growthMult() {
    const s = G.state;
    return (1 + (s.upgrades.fertilizer || 0) * 0.1) * (1 + (s.perks.greenthumb || 0) * 0.07) * (G.events && G.events.growMult ? G.events.growMult : 1);
  }
  drainRate() {
    const s = G.state;
    let r = 1 / 85;
    r /= 1 + (s.perks.deeproots || 0) * 0.08;
    if (G.events && G.events.heat) r *= 2;
    return r;
  }

  plant(p, id, silent = false, growth = 0) {
    const c = CROP[id];
    p.crop = id; p.growth = growth; p.eaten = false; p.giant = false; p.golden = false;
    p.maxHp = c.hp * 1.4; p.hp = p.maxHp; p.stage = -1; p.targetedBy = 0;
    if (!silent) {
      p.pop = 1;
      sfx.plant();
      G.fx.dust(p.pos, 3, 0.3);
      G.state.stats.planted++;
      G.progress && G.progress.track('plant', 1);
    }
    this.updateStage(p, silent);
  }
  stageOf(p) { const g = p.growth; return g < 0.04 ? 0 : g < 0.3 ? 1 : g < 0.62 ? 2 : g < 1 ? 3 : 4; }
  updateStage(p, silent) {
    const st = p.crop ? this.stageOf(p) : -1;
    if (st === p.stage && !p.eaten) return;
    p.stage = st;
    if (p.crop) {
      p.mesh.geometry = cropGeometry(p.crop, st); p.mesh.visible = true;
      if (!silent) { p.pop = 1; if (st === 4) { sfx.pop(); G.fx.sparkle(p.pos.clone().setY(0.8), RARITY[CROP[p.crop].rarity].glow, 8, 0.4); } }
    } else if (p.eaten) { p.mesh.geometry = eatenGeometry(); p.mesh.visible = true; }
    else p.mesh.visible = false;
  }
  isRipe(p) { return p.crop && p.growth >= 1; }

  water(p, amt) {
    if (!p.crop && !p.eaten) { p.water = clamp(p.water + amt, 0, 1); return; }
    const was = p.water;
    p.water = clamp(p.water + amt, 0, 1);
    if (was < 0.05 && p.water >= 0.05 && p.crop) G.progress && G.progress.track('water', 1);
  }
  waterAll(amt = 1) { for (const p of this.unlocked) p.water = clamp(p.water + amt, 0, 1); }

  /** Crows peck a crop. Returns true if the crop got eaten. */
  damage(p, amt) {
    if (!p.crop) return false;
    p.hp -= amt; p.lastHit = G.time; p.wiggle = 1;
    if (p.hp <= 0) {
      const id = p.crop;
      p.crop = null; p.eaten = true; p.growth = 0; p.giant = false;
      p.mesh.scale.setScalar(1);
      this.updateStage(p);
      G.fx.smokePuff(p.pos, 4, 0.4, '#a8d870', 1.5, 0.6);
      G.fx.floatText(p.pos.clone().setY(1.2), 'EATEN!', 'bad', 1.2);
      sfx.caw(1.3, 0.3);
      G.progress && G.progress.cropLost(id);
      return true;
    }
    return false;
  }
  heal(pos, radius, amt) {
    for (const p of this.plots) if (p.crop && Math.hypot(p.x - pos.x, p.z - pos.z) < radius) p.hp = Math.min(p.maxHp, p.hp + amt);
  }

  harvest(p) {
    if (!this.isRipe(p)) return 0;
    const s = G.state; const c = CROP[p.crop];
    let n = randi(c.yield[0], c.yield[1]);
    const bonusChance = (s.upgrades.harvester || 0) * 0.08 + (s.perks.bigharvest || 0) * 0.12;
    if (Math.random() < bonusChance) n++;
    if (p.giant) n *= 5;
    let golden = false;
    if (Math.random() < (s.perks.goldtouch || 0) * 0.03) { n *= 5; golden = true; }
    s.produce[p.crop] = (s.produce[p.crop] || 0) + n;
    s.stats.harvested += n;
    if (Math.random() < (s.perks.seedsaver || 0) * 0.15) s.seeds[p.crop] = (s.seeds[p.crop] || 0) + 1;
    const id = p.crop;
    p.crop = null; p.growth = 0; p.eaten = false; p.giant = false; p.mesh.scale.setScalar(1);
    this.updateStage(p);
    sfx.harvest();
    G.fx.sparkle(p.pos.clone().setY(0.7), golden ? '#ffe066' : RARITY[c.rarity].glow, golden ? 20 : 8, 0.5);
    G.fx.dust(p.pos, 3, 0.35);
    G.fx.floatText(p.pos.clone().setY(1.0), `+${n} ${c.icon}`, 'harvest' + (golden ? ' gold' : ''), 1.1);
    G.progress && G.progress.onHarvest(id, n, p.pos);
    return n;
  }

  /** Plots crows would like to eat, weighted by value. */
  targets() { return this.plots.filter(p => p.crop && p.r < this.unlockedRows && p.stage >= 1); }
  pickTarget(near) {
    const list = this.targets();
    if (!list.length) return null;
    let best = null, bw = -1;
    for (const p of list) {
      const c = CROP[p.crop];
      let w = (1 + RARITY[c.rarity].tier * 1.5) * (p.stage >= 3 ? 2 : 1) * (p.giant ? 4 : 1) / (1 + p.targetedBy * 0.7);
      if (G.events && G.events.decoys) for (const d of G.events.decoys) if (Math.hypot(d.x - p.x, d.z - p.z) < 6) w *= 3;
      if (near) w /= 1 + Math.hypot(near.x - p.x, near.z - p.z) * 0.04;
      w *= rand(0.5, 1.5);
      if (w > bw) { bw = w; best = p; }
    }
    return best;
  }

  /** Plot under an aim ray (within reach). */
  plotFromRay(ray, maxDist = 6) {
    for (const y of [0.35, 0.05]) {
      if (Math.abs(ray.direction.y) < 1e-4) continue;
      const t = (y - ray.origin.y) / ray.direction.y;
      if (t < 0 || t > maxDist) continue;
      const x = ray.origin.x + ray.direction.x * t, z = ray.origin.z + ray.direction.z * t;
      const c = Math.round((x - FIELD.x0) / FIELD.step), r = Math.round((FIELD.zSouth - z) / FIELD.step);
      if (c < 0 || c >= FIELD.cols || r < 0 || r >= this.unlockedRows) continue;
      const p = this.plots[r * FIELD.cols + c];
      if (Math.abs(p.x - x) < 1.08 && Math.abs(p.z - z) < 1.08) return p;
    }
    return null;
  }
  plotsNear(pos, radius) { return this.unlocked.filter(p => Math.hypot(p.x - pos.x, p.z - pos.z) < radius); }
  cropCount() { let n = 0; for (const p of this.plots) if (p.crop) n++; return n; }
  thirstyCount() { let n = 0; for (const p of this.plots) if (p.crop && p.water < 0.05 && p.growth < 1) n++; return n; }
  ripeCount() { let n = 0; for (const p of this.plots) if (this.isRipe(p)) n++; return n; }

  update(dt) {
    const gm = this.growthMult(), dr = this.drainRate();
    let soilDirty = false; let nd = 0, nb = 0;
    const cam = G.camera;
    const rain = G.events && G.events.rain;
    for (const p of this.plots) {
      if (p.r >= this.unlockedRows) continue;
      const pw = p.water;
      if (rain) p.water = Math.min(1, p.water + dt * 0.25);
      else if (p.crop && p.growth < 1) p.water = Math.max(0, p.water - dr * dt);
      else p.water = Math.max(0, p.water - dr * dt * 0.3);
      if (Math.abs(pw - p.water) > 0.0001) soilDirty = true;
      if (p.crop) {
        if (p.growth < 1 && p.water > 0) {
          p.growth = Math.min(1, p.growth + dt / CROP[p.crop].grow * gm);
          this.updateStage(p);
        }
        // regen a little when not being eaten
        if (G.time - p.lastHit > 3.5) p.hp = Math.min(p.maxHp, p.hp + dt * p.maxHp * 0.035);
      }
      // mesh animation
      if (p.mesh.visible) {
        let sc = p.giant ? 2.3 : 1;
        if (p.pop > 0) { p.pop = Math.max(0, p.pop - dt * 3); sc *= 1 + Math.sin(p.pop * Math.PI) * 0.3; }
        if (p.wiggle > 0) { p.wiggle = Math.max(0, p.wiggle - dt * 3); p.mesh.rotation.z = Math.sin(G.time * 40) * 0.12 * p.wiggle; }
        else p.mesh.rotation.z = 0;
        if (p.crop && p.growth >= 1) {
          sc *= 1 + Math.sin(G.time * 3 + p.i) * 0.025;
          p.sparkT -= dt;
          if (p.sparkT < 0) { p.sparkT = rand(1.2, 2.4); G.fx.sparkle(p.pos.clone().setY(0.6 * (p.giant ? 2 : 1)), RARITY[CROP[p.crop].rarity].glow, 2, 0.35, 0.3); }
        }
        p.mesh.scale.setScalar(sc);
      }
      // thirsty drop
      if (p.crop && p.water < 0.05 && p.growth < 1) {
        _m.compose(_v.set(p.x, 1.25 + Math.sin(G.time * 4 + p.i) * 0.08, p.z), _q.setFromAxisAngle(_s.set(0, 1, 0), G.time * 1.5), _s.set(1, 1, 1));
        this.drops.setMatrixAt(nd++, _m);
      }
      // health bar
      if (p.crop && p.hp < p.maxHp - 0.5 && G.time - p.lastHit < 4) {
        const w = 0.9, y = 1.05 * (p.giant ? 2 : 1);
        _q.copy(cam.quaternion);
        _m.compose(_v.set(p.x, y, p.z), _q, _s.set(w, 0.12, 1));
        _m.multiply(new THREE.Matrix4().makeTranslation(-0.5, 0, 0));
        this.barBg.setMatrixAt(nb, _m);
        const k = clamp(p.hp / p.maxHp, 0, 1);
        _m.compose(_v.set(p.x, y, p.z), _q, _s.set(w, 0.12, 1));
        _m.multiply(new THREE.Matrix4().makeTranslation(-0.5, 0, 0.01)).multiply(new THREE.Matrix4().makeScale(k, 0.7, 1));
        this.barFg.setMatrixAt(nb, _m);
        _c.setHSL(k * 0.33, 0.85, 0.5); this.barFg.setColorAt(nb, _c);
        nb++;
      }
    }
    this.drops.count = nd; this.drops.instanceMatrix.needsUpdate = true;
    this.barBg.count = nb; this.barFg.count = nb; this.barBg.instanceMatrix.needsUpdate = true; this.barFg.instanceMatrix.needsUpdate = true;
    if (nb && this.barFg.instanceColor) this.barFg.instanceColor.needsUpdate = true;
    if (soilDirty) {
      for (const p of this.plots) { if (p.r >= this.unlockedRows) continue; _c.copy(DRY).lerp(WET, clamp(p.water * 1.4, 0, 1)); this.soil.setColorAt(p.i, _c); }
      this.soil.instanceColor.needsUpdate = true;
    }
  }
}
