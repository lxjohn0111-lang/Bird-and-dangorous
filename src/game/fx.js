// Visual effects: toon smoke/fire blobs, additive glows & sparkles, feathers,
// popcorn/debris chunks, coins, streaks (tracers, beams, lightning), shock
// rings, pooled flash lights and DOM floating numbers.
import * as THREE from 'three';
import { G, rand, pick } from './ctx.js';
import { MAT } from '../core/materials.js';
import { Builder, ico, leaf, dodeca, box, jitter } from '../models/geo.js';
import { coinGeo } from '../models/weapons.js';

const _m = new THREE.Matrix4(), _q = new THREE.Quaternion(), _e = new THREE.Euler(), _s = new THREE.Vector3(), _p = new THREE.Vector3(), _c = new THREE.Color();
const UP = new THREE.Vector3(0, 1, 0);

function whiteGeo(geo, flat = false) { const b = new Builder(); b.add(geo, '#ffffff', {}, {}, { flat }); return b.build(!flat); }

// ------------------------------------------------------------------ pools
class Pool {
  constructor(scene, geo, mat, max, opts = {}) {
    this.mesh = new THREE.InstancedMesh(geo, mat, max);
    this.mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    this.mesh.instanceColor = new THREE.InstancedBufferAttribute(new Float32Array(max * 3), 3);
    this.mesh.instanceColor.setUsage(THREE.DynamicDrawUsage);
    this.mesh.count = 0; this.mesh.frustumCulled = false;
    this.mesh.castShadow = !!opts.shadow; this.mesh.renderOrder = opts.order || 0;
    this.max = max; this.items = []; this.ring = 0; this.billboard = !!opts.billboard;
    scene.add(this.mesh);
  }
  spawn(o) {
    const p = Object.assign({ vx: 0, vy: 0, vz: 0, g: 0, drag: 0, life: 1, s0: 1, s1: 1, curve: 0, rx: 0, ry: 0, rz: 0, wx: 0, wy: 0, wz: 0, r: 1, gg: 1, b: 1, sx: 1, sy: 1, sz: 1, fl: 0, ground: true, shape: 0, fade: 1, rise: 0 }, o);
    p.age = 0;
    if (this.items.length < this.max) this.items.push(p);
    else { this.items[this.ring % this.max] = p; this.ring++; }
    return p;
  }
  update(dt) {
    const it = this.items; const m = this.mesh; let n = 0;
    for (let i = it.length - 1; i >= 0; i--) {
      const p = it[i];
      p.age += dt;
      if (p.age >= p.life) { it[i] = it[it.length - 1]; it.pop(); continue; }
    }
    for (let i = 0; i < it.length; i++) {
      const p = it[i];
      const t = p.age / p.life;
      if (p.drag) { const k = Math.max(0, 1 - p.drag * dt); p.vx *= k; p.vy *= k; p.vz *= k; }
      p.vy -= p.g * dt;
      if (p.fl) { // feather flutter: sway + slow terminal fall
        p.vy = Math.max(p.vy, -1.1);
        p.x += Math.sin(p.age * 5 + p.s0 * 30) * p.fl * dt;
        p.z += Math.cos(p.age * 4.3 + p.s0 * 20) * p.fl * dt;
      }
      p.x += p.vx * dt; p.y += p.vy * dt; p.z += p.vz * dt;
      if (p.ground && p.y < 0.03) { p.y = 0.03; p.vy *= -0.3; p.vx *= 0.6; p.vz *= 0.6; p.wx *= 0.5; p.wy *= 0.5; p.wz *= 0.5; }
      p.rx += p.wx * dt; p.ry += p.wy * dt; p.rz += p.wz * dt;
      let s;
      if (p.curve === 1) s = p.s1 * Math.sin(Math.min(1, t * 5) * Math.PI / 2) * (1 - THREE.MathUtils.smoothstep(t, 0.45, 1));
      else if (p.curve === 2) s = p.s0 * (1 - THREE.MathUtils.smoothstep(t, 0.65, 1));
      else if (p.curve === 3) s = p.s0 + (p.s1 - p.s0) * (1 - Math.pow(1 - t, 3));
      else s = p.s0 + (p.s1 - p.s0) * t;
      if (s < 0.0001) s = 0.0001;
      if (this.billboard) {
        const e = m.instanceMatrix.array; const o = n * 16;
        const c = Math.cos(p.rz) * s, si = Math.sin(p.rz) * s;
        e[o] = c * p.sx; e[o + 1] = si * p.sx; e[o + 2] = p.shape; e[o + 3] = 0;
        e[o + 4] = -si * p.sy; e[o + 5] = c * p.sy; e[o + 6] = 0; e[o + 7] = 0;
        e[o + 8] = 0; e[o + 9] = 0; e[o + 10] = 1; e[o + 11] = 0;
        e[o + 12] = p.x; e[o + 13] = p.y; e[o + 14] = p.z; e[o + 15] = 1;
        const a = p.fade ? Math.pow(1 - t, p.fade) : 1;
        m.instanceColor.array[n * 3] = p.r * a; m.instanceColor.array[n * 3 + 1] = p.gg * a; m.instanceColor.array[n * 3 + 2] = p.b * a;
      } else {
        _e.set(p.rx, p.ry, p.rz); _q.setFromEuler(_e);
        _m.compose(_p.set(p.x, p.y, p.z), _q, _s.set(s * p.sx, s * p.sy, s * p.sz));
        m.setMatrixAt(n, _m);
        m.instanceColor.array[n * 3] = p.r; m.instanceColor.array[n * 3 + 1] = p.gg; m.instanceColor.array[n * 3 + 2] = p.b;
      }
      n++;
    }
    m.count = n;
    m.instanceMatrix.needsUpdate = true; m.instanceColor.needsUpdate = true;
  }
}

function glowMaterial(additive = true) {
  return new THREE.ShaderMaterial({
    transparent: true, depthWrite: false,
    blending: additive ? THREE.AdditiveBlending : THREE.NormalBlending,
    vertexShader: `varying vec2 vUv; varying vec3 vCol; varying float vShape;
      void main(){ vUv = uv; vCol = instanceColor; vShape = instanceMatrix[0].z;
        vec4 mv = viewMatrix * vec4(instanceMatrix[3].xyz, 1.0);
        mv.xy += vec2(instanceMatrix[0].x, instanceMatrix[0].y) * position.x + vec2(instanceMatrix[1].x, instanceMatrix[1].y) * position.y;
        gl_Position = projectionMatrix * mv; }`,
    fragmentShader: `varying vec2 vUv; varying vec3 vCol; varying float vShape;
      void main(){ vec2 q = (vUv - 0.5) * 2.0; float d = length(q); float a;
        if (vShape < 0.5) { a = 1.0 - smoothstep(0.0, 1.0, d); a = a * a; }
        else if (vShape < 1.5) { float s = max(0.0, 1.0 - abs(q.x * q.y) * 18.0 - d * 0.9); a = s * s + (1.0 - smoothstep(0.0, 0.35, d)) * 0.8; }
        else if (vShape < 2.5) { a = smoothstep(0.62, 0.8, d) * (1.0 - smoothstep(0.85, 1.0, d)); }
        else { a = 1.0 - smoothstep(0.75, 0.95, max(abs(q.x), abs(q.y))); }
        if (a < 0.004) discard;
        gl_FragColor = vec4(vCol * a, a); }`,
  });
}

// ------------------------------------------------------------------ FX
export class FX {
  constructor(scene) {
    this.scene = scene;
    const blob = whiteGeo(ico(1, 2));
    this.smoke = new Pool(scene, blob, MAT.toon, 700, { shadow: false });
    this.fire = new Pool(scene, blob, new THREE.MeshBasicMaterial({ vertexColors: true, toneMapped: false }), 600);
    this.glow = new Pool(scene, new THREE.PlaneGeometry(1, 1), glowMaterial(true), 1400, { billboard: true, order: 5 });
    this.feather = new Pool(scene, (() => { const b = new Builder(); b.add(leaf(0.22, 0.07, 0.25, 5, 0.05), '#ffffff', { r: [Math.PI / 2, 0, 0] }); return b.build(); })(), MAT.toonDS, 900);
    const pc = jitter(dodeca(1, 1), 0.18, 4);
    this.chunk = new Pool(scene, whiteGeo(pc), MAT.toon, 900, { shadow: false });
    this.confetti = new Pool(scene, whiteGeo(new THREE.PlaneGeometry(1, 0.6)), MAT.toonDS, 600);
    this.coins = new Pool(scene, coinGeo(), MAT.toon, 220);
    const sg = new THREE.BoxGeometry(1, 1, 1); sg.translate(0, 0, -0.5);
    this.streakMesh = new THREE.InstancedMesh(sg, new THREE.MeshBasicMaterial({ color: '#ffffff', transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false }), 500);
    this.streakMesh.instanceColor = new THREE.InstancedBufferAttribute(new Float32Array(500 * 3), 3);
    this.streakMesh.frustumCulled = false; this.streakMesh.count = 0; this.streakMesh.renderOrder = 6;
    scene.add(this.streakMesh);
    this.streaks = [];
    // shock rings
    this.rings = [];
    for (let i = 0; i < 10; i++) {
      const r = new THREE.Mesh(new THREE.RingGeometry(0.82, 1, 48), new THREE.MeshBasicMaterial({ color: '#fff6d0', transparent: true, depthWrite: false, side: THREE.DoubleSide, toneMapped: false }));
      r.rotation.x = -Math.PI / 2; r.visible = false; scene.add(r); this.rings.push({ mesh: r, t: 1, life: 1, size: 1 });
    }
    // flash lights (always in scene to keep shader programs stable)
    this.lights = [];
    for (let i = 0; i < 4; i++) { const l = new THREE.PointLight('#ffb060', 0, 30, 1.6); scene.add(l); this.lights.push({ l, t: 0, life: 1, peak: 0 }); }
    this.lightRing = 0;
    // DOM floaters
    this.floatLayer = document.getElementById('floaters');
    this.floaters = [];
    this.coinTarget = new THREE.Vector3();
    this.pendingCoinSound = 0;
  }

  // ---------------------------------------------------------- primitives
  light(pos, color = '#ffb060', peak = 30, life = 0.35, dist = 30) {
    const L = this.lights[this.lightRing++ % this.lights.length];
    L.l.position.copy(pos); L.l.color.set(color); L.l.distance = dist; L.peak = peak; L.t = 0; L.life = life;
  }
  ring(pos, size = 6, color = '#fff6d0', life = 0.45, flat = true) {
    const R = this.rings.find(r => r.t >= r.life) || this.rings[0];
    R.mesh.position.copy(pos); R.mesh.position.y = Math.max(0.08, pos.y);
    R.mesh.material.color.set(color); R.t = 0; R.life = life; R.size = size; R.mesh.visible = true;
    if (flat) R.mesh.rotation.set(-Math.PI / 2, 0, 0); else R.mesh.lookAt(G.camera.position);
  }
  streak(a, b, color = '#ffe9a0', width = 0.04, life = 0.08, opts = {}) {
    const s = { ax: a.x, ay: a.y, az: a.z, bx: b.x, by: b.y, bz: b.z, w: width, life, age: 0, col: new THREE.Color(color), travel: opts.travel || 0, len: opts.len || 0 };
    if (this.streaks.length > 480) this.streaks.shift();
    this.streaks.push(s); return s;
  }
  tracer(a, b, color = '#ffe9a0') {
    const d = a.distanceTo(b);
    this.streak(a, b, color, 0.035, Math.min(0.12, 0.03 + d / 900), { travel: 1, len: Math.min(d, 6) });
  }
  lightning(a, b, color = '#a8e8ff', width = 0.07, segs = 8, life = 0.16) {
    const pts = [a.clone()];
    const dir = b.clone().sub(a); const L = dir.length();
    for (let i = 1; i < segs; i++) {
      const p = a.clone().addScaledVector(dir, i / segs);
      p.x += rand(-1, 1) * L * 0.06; p.y += rand(-1, 1) * L * 0.06; p.z += rand(-1, 1) * L * 0.06;
      pts.push(p);
    }
    pts.push(b.clone());
    for (let i = 0; i < pts.length - 1; i++) {
      this.streak(pts[i], pts[i + 1], color, width, life);
      this.streak(pts[i], pts[i + 1], '#ffffff', width * 0.35, life);
    }
    this.glowAt(b, color, 1.6, 0.2);
  }
  glowAt(pos, color = '#ffd27a', size = 1, life = 0.15, shape = 0) {
    _c.set(color);
    return this.glow.spawn({ x: pos.x, y: pos.y, z: pos.z, life, s0: size, s1: size * 1.3, r: _c.r, gg: _c.g, b: _c.b, ground: false, shape, rz: rand(0, 6) });
  }
  sparkle(pos, color = '#fff2a0', n = 6, spread = 1, size = 0.35) {
    _c.set(color);
    for (let i = 0; i < n; i++) this.glow.spawn({ x: pos.x + rand(-spread, spread), y: pos.y + rand(-spread, spread) * 0.5, z: pos.z + rand(-spread, spread), vy: rand(0.3, 1.2), life: rand(0.4, 0.9), s0: size, s1: 0, r: _c.r, gg: _c.g, b: _c.b, shape: 1, rz: rand(0, 3), wz: rand(-2, 2), ground: false, fade: 0.5 });
  }
  smokePuff(pos, n = 1, size = 0.5, color = '#d8d8d0', vel = 0.6, life = 1.2) {
    _c.set(color);
    for (let i = 0; i < n; i++) {
      const k = rand(0.85, 1.1);
      this.smoke.spawn({ x: pos.x + rand(-0.2, 0.2) * size, y: pos.y + rand(-0.2, 0.2) * size, z: pos.z + rand(-0.2, 0.2) * size, vx: rand(-vel, vel), vy: rand(0.2, 1) * vel + 0.4, vz: rand(-vel, vel), drag: 1.5, life: life * rand(0.7, 1.2), s0: size * 0.3, s1: size, curve: 1, r: _c.r * k, gg: _c.g * k, b: _c.b * k, rx: rand(0, 6), ry: rand(0, 6), ground: false });
    }
  }
  dust(pos, n = 4, size = 0.4) { this.smokePuff(pos, n, size, '#e8c89a', 1.2, 0.7); }
  splash(pos, n = 6) {
    _c.set('#8fdcff');
    for (let i = 0; i < n; i++) this.glow.spawn({ x: pos.x, y: pos.y, z: pos.z, vx: rand(-1.5, 1.5), vy: rand(1, 3), vz: rand(-1.5, 1.5), g: 9, life: 0.5, s0: 0.14, s1: 0.06, r: _c.r, gg: _c.g, b: _c.b, shape: 0, fade: 0.6 });
  }
  muzzle(pos, color = '#ffd27a', size = 1) {
    this.glowAt(pos, color, 0.55 * size, 0.06, 1);
    this.glowAt(pos, '#ff9a3a', 0.9 * size, 0.05, 0);
    if (Math.random() < 0.35) this.smokePuff(pos, 1, 0.18 * size, '#e8e8e0', 0.3, 0.5);
  }
  impact(pos, normalUp = true) {
    this.dust(pos, 2, 0.25);
    _c.set('#ffd27a');
    for (let i = 0; i < 3; i++) this.glow.spawn({ x: pos.x, y: pos.y + 0.05, z: pos.z, vx: rand(-3, 3), vy: rand(1, 4), vz: rand(-3, 3), g: 14, life: 0.25, s0: 0.08, s1: 0.03, r: _c.r, gg: _c.g, b: _c.b });
  }

  /** Bird hit: a few feathers + white pop. */
  featherHit(pos, color = '#2a2d3a', n = 3) {
    _c.set(color);
    for (let i = 0; i < n; i++) this.feather.spawn({ x: pos.x, y: pos.y, z: pos.z, vx: rand(-2, 2), vy: rand(0.5, 3), vz: rand(-2, 2), g: 4, drag: 2, fl: 1.4, life: rand(1.2, 2.2), s0: rand(0.8, 1.3), s1: rand(0.8, 1.3), curve: 2, rx: rand(0, 6), ry: rand(0, 6), rz: rand(0, 6), wx: rand(-6, 6), wy: rand(-6, 6), wz: rand(-6, 6), r: _c.r, gg: _c.g, b: _c.b });
  }
  /** Big satisfying cartoon POOF on kill. */
  poof(pos, color = '#2a2d3a', scale = 1, style = 'normal') {
    const n = Math.round(14 * Math.min(3, scale));
    _c.set(color);
    const cr = _c.r, cg = _c.g, cb = _c.b;
    for (let i = 0; i < n; i++) {
      const k = Math.random() < 0.25 ? 1.6 : 1;
      this.feather.spawn({ x: pos.x, y: pos.y, z: pos.z, vx: rand(-4, 4) * scale, vy: rand(1, 6) * scale, vz: rand(-4, 4) * scale, g: 5, drag: 2.4, fl: 1.6, life: rand(1.5, 3.2), s0: rand(0.9, 1.6) * Math.sqrt(scale), s1: 1, curve: 2, rx: rand(0, 6), ry: rand(0, 6), rz: rand(0, 6), wx: rand(-8, 8), wy: rand(-8, 8), wz: rand(-8, 8), r: Math.min(1, cr * k + (k > 1 ? 0.15 : 0)), gg: Math.min(1, cg * k + (k > 1 ? 0.15 : 0)), b: Math.min(1, cb * k + (k > 1 ? 0.18 : 0)) });
    }
    // white puff ball
    for (let i = 0; i < 6; i++) this.smoke.spawn({ x: pos.x + rand(-0.2, 0.2), y: pos.y + rand(-0.2, 0.2), z: pos.z + rand(-0.2, 0.2), vx: rand(-1.5, 1.5) * scale, vy: rand(-0.5, 1.5) * scale, vz: rand(-1.5, 1.5) * scale, drag: 4, life: rand(0.35, 0.55), s0: 0.1, s1: rand(0.35, 0.55) * scale, curve: 1, r: 1, gg: 1, b: 1, ground: false });
    // stars
    for (let i = 0; i < 5; i++) this.glow.spawn({ x: pos.x, y: pos.y, z: pos.z, vx: rand(-4, 4), vy: rand(1, 5), vz: rand(-4, 4), g: 6, drag: 2, life: rand(0.4, 0.7), s0: 0.45 * Math.sqrt(scale), s1: 0, r: 1, gg: 0.95, b: 0.55, shape: 1, wz: rand(-6, 6), ground: false, fade: 0.3 });
    if (style === 'gold') this.sparkle(pos, '#ffe066', 16, 1.2, 0.6);
    if (style === 'popcorn') this.popcorn(pos, 10, 1);
    if (style === 'ice') this.ice(pos, 12);
  }
  popcorn(pos, n = 12, spd = 1) {
    for (let i = 0; i < n; i++) {
      const y = Math.random() < 0.3;
      this.chunk.spawn({ x: pos.x, y: pos.y, z: pos.z, vx: rand(-4, 4) * spd, vy: rand(2, 8) * spd, vz: rand(-4, 4) * spd, g: 14, life: rand(2.5, 4), s0: rand(0.08, 0.14), curve: 2, rx: rand(0, 6), ry: rand(0, 6), wx: rand(-8, 8), wz: rand(-8, 8), r: 1, gg: y ? 0.86 : 0.98, b: y ? 0.45 : 0.88 });
    }
  }
  ice(pos, n = 10) {
    for (let i = 0; i < n; i++) this.chunk.spawn({ x: pos.x, y: pos.y, z: pos.z, vx: rand(-4, 4), vy: rand(1, 6), vz: rand(-4, 4), g: 14, life: rand(0.8, 1.6), s0: rand(0.06, 0.14), sx: 0.7, sy: 1.4, curve: 2, rx: rand(0, 6), wx: rand(-8, 8), r: 0.7, gg: 0.92, b: 1 });
  }
  confettiBurst(pos, n = 30, spd = 5) {
    const cols = ['#ff4f86', '#ffd23a', '#4fe3ff', '#7fdc4b', '#bb63ff', '#ff8a2a'];
    for (let i = 0; i < n; i++) {
      _c.set(pick(cols));
      this.confetti.spawn({ x: pos.x, y: pos.y, z: pos.z, vx: rand(-spd, spd), vy: rand(spd * 0.5, spd * 1.5), vz: rand(-spd, spd), g: 6, drag: 1.8, fl: 0.8, life: rand(2, 3.5), s0: 0.12, curve: 2, rx: rand(0, 6), ry: rand(0, 6), wx: rand(-10, 10), wy: rand(-10, 10), r: _c.r, gg: _c.g, b: _c.b });
    }
  }
  /** Coins that pop out and fly to the player. */
  coinBurst(pos, n = 3) {
    n = Math.min(12, n);
    for (let i = 0; i < n; i++) {
      const p = this.coins.spawn({ x: pos.x, y: pos.y, z: pos.z, vx: rand(-3, 3), vy: rand(3, 6), vz: rand(-3, 3), g: 12, life: 1.6 + i * 0.03, s0: 1.1, s1: 1.1, rx: rand(0, 6), wx: 0, wy: rand(8, 14), ground: true });
      p.homing = true;
    }
  }
  fireBurst(pos, n, size, spd, cols = ['#fff3a0', '#ffd23a', '#ff8a1a', '#ff5a1a']) {
    for (let i = 0; i < n; i++) {
      _c.set(pick(cols));
      const d = new THREE.Vector3(rand(-1, 1), rand(-0.3, 1), rand(-1, 1)).normalize().multiplyScalar(rand(0.3, 1) * spd);
      this.fire.spawn({ x: pos.x, y: pos.y, z: pos.z, vx: d.x, vy: d.y + spd * 0.2, vz: d.z, drag: 3.2, life: rand(0.35, 0.65), s0: 0.1, s1: size * rand(0.6, 1.1), curve: 1, r: _c.r, gg: _c.g, b: _c.b, ground: false, rx: rand(0, 6) });
    }
  }
  flame(pos, vel, size = 0.4, blue = false) {
    _c.set(blue ? pick(['#a8e0ff', '#5aa8ff', '#ffffff']) : pick(['#fff3a0', '#ffd23a', '#ff8a1a', '#ff6a1a']));
    this.fire.spawn({ x: pos.x, y: pos.y, z: pos.z, vx: vel.x, vy: vel.y, vz: vel.z, drag: 1.2, rise: 1, g: -2.5, life: rand(0.35, 0.55), s0: size * 0.2, s1: size * rand(0.8, 1.3), curve: 1, r: _c.r, gg: _c.g, b: _c.b, ground: false, rx: rand(0, 6) });
  }

  /** Cartoon explosion. style: normal|popcorn|glitter|pie|plasma|firework|tomato|egg|ice|blue|nuke|cow|bubble */
  explosion(pos, radius = 6, style = 'normal') {
    const s = Math.max(0.4, radius / 6);
    const p = pos.clone(); if (p.y < 0.2) p.y = 0.2;
    const camD = G.camera ? G.camera.position.distanceTo(p) : 20;
    G.shake = Math.max(G.shake, Math.min(1.2, (radius * 0.6) / Math.max(4, camD * 0.6)));
    let fireCols = ['#fff7c0', '#ffd23a', '#ff9a1a', '#ff6a1a'], smokeCol = '#8a847a', ringCol = '#fff0c0', lightCol = '#ffb060';
    if (style === 'plasma' || style === 'blue') { fireCols = ['#ffffff', '#a8f0ff', '#4fe3ff', '#3a8aff']; ringCol = '#a8f0ff'; lightCol = '#5ad0ff'; smokeCol = '#7a8aa8'; }
    if (style === 'glitter') { fireCols = ['#ffffff', '#ffb8e0', '#ff6fae', '#d08aff']; ringCol = '#ffb8e0'; lightCol = '#ff6fae'; smokeCol = '#f0c8e8'; }
    if (style === 'pie') { fireCols = ['#fffaf0', '#fff0c8', '#ffe0a0', '#e8b46a']; ringCol = '#ffffff'; lightCol = '#ffe0a0'; smokeCol = '#fff6e8'; }
    if (style === 'tomato') { fireCols = ['#ff5a3a', '#ff3b2f', '#e8221a', '#ffd23a']; smokeCol = '#d8b0a0'; }
    if (style === 'egg') { fireCols = ['#ffffff', '#fff6e0', '#ffd23a', '#ffc81a']; smokeCol = '#f0f0e8'; }
    if (style === 'popcorn' || style === 'nuke') { fireCols = ['#ffffff', '#fff6d8', '#ffe8a0', '#ffd23a']; smokeCol = '#fff2d0'; ringCol = '#fff8e0'; lightCol = '#ffe8a0'; }
    if (style === 'bubble') { fireCols = ['#e8fbff', '#bff4ff', '#8fe3ff']; smokeCol = '#e8fbff'; ringCol = '#bff4ff'; }
    if (style === 'firework') { const c = pick(['#ff4f86', '#ffd23a', '#4fe3ff', '#7fdc4b', '#bb63ff']); fireCols = ['#ffffff', c, c]; lightCol = c; ringCol = c; }
    const soft = style === 'bubble' || style === 'egg' || style === 'tomato';
    this.light(p, lightCol, soft ? 10 : 40 * s, 0.4, 16 + radius * 3);
    // flash
    this.glowAt(p, '#fff6d8', radius * (soft ? 0.6 : 1.3), 0.12);
    this.glowAt(p, fireCols[2], radius * 1.8, 0.25);
    // fireball
    this.fireBurst(p, Math.round(10 + 8 * s), 1.4 * s, 9 * s, fireCols);
    // core blobs
    for (let i = 0; i < 5; i++) { _c.set(fireCols[i % 2]); this.fire.spawn({ x: p.x + rand(-0.5, 0.5) * s, y: p.y + rand(-0.2, 0.6) * s, z: p.z + rand(-0.5, 0.5) * s, vy: 1.5 * s, drag: 2, life: rand(0.25, 0.4), s0: 0.2, s1: 1.6 * s, curve: 1, r: _c.r, gg: _c.g, b: _c.b, ground: false }); }
    // smoke
    if (!soft) {
      _c.set(smokeCol);
      for (let i = 0; i < Math.round(8 + 6 * s); i++) {
        const k = rand(0.75, 1.15);
        const d = new THREE.Vector3(rand(-1, 1), rand(0, 1), rand(-1, 1)).normalize().multiplyScalar(rand(2, 5) * s);
        this.smoke.spawn({ x: p.x, y: p.y + 0.3, z: p.z, vx: d.x, vy: d.y + 1.5 * s, vz: d.z, drag: 2.2, g: -0.6, life: rand(1.1, 2.0), s0: 0.3, s1: rand(0.9, 1.5) * s, curve: 1, r: _c.r * k, gg: _c.g * k, b: _c.b * k, rx: rand(0, 6), ground: false });
      }
    } else this.smokePuff(p, 8, 0.8 * s, smokeCol, 3 * s, 0.6);
    // sparks
    _c.set('#ffe08a');
    for (let i = 0; i < Math.round(14 * s); i++) this.glow.spawn({ x: p.x, y: p.y, z: p.z, vx: rand(-12, 12) * s, vy: rand(3, 14) * s, vz: rand(-12, 12) * s, g: 18, drag: 1, life: rand(0.4, 0.9), s0: 0.22, s1: 0.06, r: _c.r, gg: _c.g, b: _c.b });
    // debris / style chunks
    if (style === 'normal' || style === 'cow') {
      for (let i = 0; i < Math.round(6 * s); i++) { const k = rand(0.5, 0.9); this.chunk.spawn({ x: p.x, y: p.y, z: p.z, vx: rand(-7, 7) * s, vy: rand(4, 11) * s, vz: rand(-7, 7) * s, g: 18, life: rand(1, 1.8), s0: rand(0.06, 0.13) * s, curve: 2, rx: rand(0, 6), wx: rand(-9, 9), wz: rand(-9, 9), r: 0.55 * k, gg: 0.4 * k, b: 0.28 * k }); }
    }
    if (style === 'popcorn' || style === 'nuke') this.popcorn(p, Math.round(16 * s), s * 0.9);
    if (style === 'glitter') { this.sparkle(p, '#ffffff', 30, radius * 0.5, 0.5); this.confettiBurst(p, 30, 7); }
    if (style === 'firework') { _c.set(fireCols[1]); for (let i = 0; i < 40; i++) { const d = new THREE.Vector3(rand(-1, 1), rand(-1, 1), rand(-1, 1)).normalize().multiplyScalar(rand(8, 12)); this.glow.spawn({ x: p.x, y: p.y, z: p.z, vx: d.x, vy: d.y, vz: d.z, g: 3, drag: 2.2, life: rand(0.8, 1.3), s0: 0.45, s1: 0.1, r: _c.r, gg: _c.g, b: _c.b, shape: 1, ground: false }); } }
    if (style === 'pie') { for (let i = 0; i < 24; i++) { const cr = Math.random() < 0.5; this.chunk.spawn({ x: p.x, y: p.y, z: p.z, vx: rand(-9, 9) * s, vy: rand(4, 12) * s, vz: rand(-9, 9) * s, g: 14, life: rand(2, 3.5), s0: rand(0.15, 0.35) * s, sy: 0.5, curve: 2, rx: rand(0, 6), wx: rand(-6, 6), r: cr ? 0.91 : 1, gg: cr ? 0.7 : 0.98, b: cr ? 0.42 : 0.92 }); } }
    if (style === 'cow') this.confettiBurst(p, 20, 6);
    if (style === 'ice') this.ice(p, 20);
    this.ring(p, radius * 1.15, ringCol, 0.4);
    if (radius > 9 || style === 'nuke') this.ring(p.clone().setY(p.y + 0.5), radius * 1.6, '#ffffff', 0.6);
  }

  // ---------------------------------------------------------- DOM floaters
  floatText(pos, text, cls = 'dmg', life = 0.9, opts = {}) {
    if (!this.floatLayer) return;
    let f = this.floaters.find(x => !x.on);
    if (!f) { if (this.floaters.length > 60) f = this.floaters[0]; else { const el = document.createElement('div'); this.floatLayer.appendChild(el); f = { el }; this.floaters.push(f); } }
    f.on = true; f.pos = pos.clone(); f.t = 0; f.life = life; f.vy = opts.vy ?? 1.6; f.ox = rand(-14, 14);
    f.el.className = 'floater ' + cls; text = String(text); if (text.indexOf('<') >= 0) f.el.innerHTML = text; else f.el.textContent = text; f.el.style.display = 'block';
    f.el.style.setProperty('--s', opts.scale || 1);
  }

  update(dt, rdt) {
    for (const P of [this.smoke, this.fire, this.glow, this.feather, this.chunk, this.confetti]) P.update(dt);
    // homing coins
    const cam = G.camera; const tgt = this.coinTarget.copy(cam.position); tgt.y -= 0.4;
    for (const c of this.coins.items) {
      if (c.homing && c.age > 0.45) {
        const dx = tgt.x - c.x, dy = tgt.y - c.y, dz = tgt.z - c.z; const d = Math.hypot(dx, dy, dz);
        const sp = 6 + c.age * 30;
        c.vx += (dx / d * sp - c.vx) * Math.min(1, dt * 8); c.vy += (dy / d * sp - c.vy) * Math.min(1, dt * 8) + c.g * dt; c.vz += (dz / d * sp - c.vz) * Math.min(1, dt * 8);
        c.ground = false;
        // shrink on approach so a coin never fills the screen right before it is collected
        c.s0 = c.s1 = 1.1 * Math.min(1, Math.max(0.08, (d - 0.9) / 2.6));
        if (d < 1.1) { c.age = c.life; this.pendingCoinSound++; }
      }
    }
    this.coins.update(dt);
    // streaks
    const sm = this.streakMesh; let n = 0; const arr = sm.instanceMatrix.array; const ca = sm.instanceColor.array;
    for (let i = this.streaks.length - 1; i >= 0; i--) { const s = this.streaks[i]; s.age += dt; if (s.age >= s.life) this.streaks.splice(i, 1); }
    const a = new THREE.Vector3(), b = new THREE.Vector3();
    for (const s of this.streaks) {
      const t = s.age / s.life;
      a.set(s.ax, s.ay, s.az); b.set(s.bx, s.by, s.bz);
      if (s.travel) { // moving bullet streak
        const L = a.distanceTo(b); const head = Math.min(1, t * 1.1 + 0.1); const tail = Math.max(0, head - s.len / Math.max(L, 0.01));
        const A = a.clone().lerp(b, tail); b.copy(a.clone().lerp(b, head)); a.copy(A);
      }
      const L = a.distanceTo(b); if (L < 0.001) continue;
      _m.lookAt(a, b, Math.abs(b.y - a.y) > L * 0.99 ? _p.set(1, 0, 0) : UP);
      _m.scale(_s.set(s.w * (1 - t * 0.5), s.w * (1 - t * 0.5), L));
      _m.setPosition(a);
      _m.toArray(arr, n * 16);
      const al = s.travel ? 1 : 1 - t;
      ca[n * 3] = s.col.r * al; ca[n * 3 + 1] = s.col.g * al; ca[n * 3 + 2] = s.col.b * al;
      n++; if (n >= 500) break;
    }
    sm.count = n; sm.instanceMatrix.needsUpdate = true; sm.instanceColor.needsUpdate = true;
    // rings
    for (const R of this.rings) {
      if (R.t >= R.life) { R.mesh.visible = false; continue; }
      R.t += dt; const t = Math.min(1, R.t / R.life);
      const s = R.size * (0.15 + 0.85 * (1 - Math.pow(1 - t, 3)));
      R.mesh.scale.setScalar(s); R.mesh.material.opacity = (1 - t) * 0.85;
    }
    for (const L of this.lights) { if (L.t < L.life) { L.t += dt; L.l.intensity = L.peak * Math.pow(1 - Math.min(1, L.t / L.life), 2); } else L.l.intensity = 0; }
    // floaters
    if (this.floatLayer) {
      const w = innerWidth, h = innerHeight; const v = new THREE.Vector3();
      for (const f of this.floaters) {
        if (!f.on) continue;
        f.t += rdt;
        if (f.t >= f.life) { f.on = false; f.el.style.display = 'none'; continue; }
        f.pos.y += f.vy * rdt; f.vy *= 1 - rdt * 2;
        v.copy(f.pos).project(cam);
        if (v.z > 1) { f.el.style.display = 'none'; continue; }
        f.el.style.display = 'block';
        const k = f.t / f.life;
        f.el.style.transform = `translate(${(v.x * 0.5 + 0.5) * w + f.ox}px, ${(-v.y * 0.5 + 0.5) * h}px) translate(-50%,-50%) scale(calc(var(--s) * ${k < 0.12 ? 0.6 + k * 5 : 1.2 - k * 0.3}))`;
        f.el.style.opacity = k > 0.7 ? (1 - k) / 0.3 : 1;
      }
    }
  }
}
