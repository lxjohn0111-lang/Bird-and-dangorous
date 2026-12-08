// Farm animals: Biscuit the dog, chickens, a cow and a pig. Limbs pivot
// from inside the body so they always stay attached when animated.
import * as THREE from 'three';
import { Builder, sphere, cyl, cone, capsule, torus, tube, rbox, alignM, dist } from './geo.js';
import { MAT } from '../core/materials.js';

const C = (h) => new THREE.Color(h);
function mk(b) { const m = new THREE.Mesh(b.build(), MAT.toon); m.castShadow = true; return m; }
function eyes(b, x, y, z, r = 0.045, pupil = '#1a1410', spread = 1) {
  for (const s of [-1, 1]) {
    b.add(sphere(r, 12, 10), '#ffffff', { p: [s * x * spread, y, z], s: [1, 1.15, 0.7] });
    b.add(sphere(r * 0.6, 10, 8), pupil, { p: [s * x * spread, y - r * 0.05, z + r * 0.45], s: [1, 1.1, 0.6] });
    b.add(sphere(r * 0.2, 6, 5), '#ffffff', { p: [s * x * spread - s * r * 0.2, y + r * 0.3, z + r * 0.7] });
  }
}

class Animal {
  constructor() { this.root = new THREE.Group(); this.legs = []; this.t = Math.random() * 10; this.speed = 0; }
  leg(pivot, buildFn) {
    const g = new THREE.Group(); g.position.set(...pivot);
    const b = new Builder(); buildFn(b); g.add(mk(b));
    this.body.add(g); this.legs.push(g); return g;
  }
  animate(dt, speed) {
    this.t += dt;
    const k = Math.min(1, speed / 2);
    const ph = this.t * (6 + speed * 3);
    this.legs.forEach((l, i) => { l.rotation.x = Math.sin(ph + (i % 2 ? Math.PI : 0) + (i > 1 ? Math.PI : 0)) * 0.6 * k; });
    this.body.position.y = this.baseY + Math.abs(Math.sin(ph)) * 0.04 * k;
  }
}

// ---------------------------------------------------------------- Biscuit
export class Dog extends Animal {
  constructor() {
    super();
    const fur = '#e8a35a', light = '#fff1dc', dark = '#8a4a22';
    this.body = new THREE.Group(); this.baseY = 0.42; this.body.position.y = this.baseY; this.root.add(this.body);
    const b = new Builder();
    b.add(sphere(1, 18, 14), (p, n) => (n.y < -0.3 ? C(light) : C(fur)), { s: [0.24, 0.22, 0.42] });
    b.add(sphere(1, 14, 10), light, { p: [0, -0.02, 0.28], s: [0.17, 0.17, 0.14] }); // chest
    b.add(torus(0.15, 0.03, 6, 16), '#d8443a', { p: [0, 0.1, 0.33], r: [1.1, 0, 0] }); // collar
    b.add(cyl(0.04, 0.04, 0.012, 10), '#ffd23a', { p: [0, 0.0, 0.44], r: [1.4, 0, 0] }); // tag
    this.body.add(mk(b));
    // head
    this.head = new THREE.Group(); this.head.position.set(0, 0.2, 0.38); this.body.add(this.head);
    const h = new Builder();
    h.add(sphere(0.2, 18, 14), fur, { p: [0, 0.08, 0.05] });
    h.add(sphere(1, 14, 10), light, { p: [0, 0.0, 0.2], s: [0.12, 0.1, 0.13] }); // muzzle
    h.add(sphere(0.045, 10, 8), '#2a1a12', { p: [0, 0.05, 0.32] }); // nose
    h.add(sphere(0.012, 6, 4), '#ffffff', { p: [0.012, 0.065, 0.355] });
    h.add(torus(0.035, 0.008, 4, 10, Math.PI), '#5a2a1a', { p: [0, -0.03, 0.31], r: [0.2, 0, Math.PI] });
    h.add(capsule(0.03, 0.04, 3, 8), '#ff7a8a', { p: [0.0, -0.07, 0.29], r: [0.4, 0, 0] }); // tongue
    eyes(h, 0.075, 0.13, 0.2, 0.042);
    for (const s of [-1, 1]) {
      h.add(capsule(0.06, 0.12, 4, 10), dark, { m: alignM([s * 0.13, 0.2, 0.0], [s * 0.2, 0.02, 0.02], 1, 0.45, [s, 0, 0]) }); // floppy ears
      h.add(capsule(0.012, 0.04, 2, 5), dark, { p: [s * 0.07, 0.21, 0.19], r: [0, 0, s * 1.3] }); // brows
    }
    this.head.add(mk(h));
    // tail
    this.tail = new THREE.Group(); this.tail.position.set(0, 0.1, -0.38); this.body.add(this.tail);
    const tb = new Builder(); tb.add(capsule(0.045, 0.2, 3, 8), fur, { p: [0, 0.1, -0.06], r: [-0.6, 0, 0] }); tb.add(sphere(0.05, 8, 6), light, { p: [0, 0.2, -0.13] });
    this.tail.add(mk(tb));
    for (const [x, z] of [[0.12, 0.22], [-0.12, 0.22], [0.12, -0.22], [-0.12, -0.22]]) {
      this.leg([x, -0.05, z], (lb) => { lb.add(capsule(0.06, 0.22, 3, 8), fur, { p: [0, -0.18, 0] }); lb.add(sphere(1, 10, 8), light, { p: [0, -0.34, 0.03], s: [0.07, 0.05, 0.09] }); });
    }
    this.bark = 0;
  }
  animate(dt, speed) {
    super.animate(dt, speed);
    this.tail.rotation.y = Math.sin(this.t * (speed > 0.1 ? 14 : 8)) * 0.6;
    this.head.rotation.x = Math.sin(this.t * 2) * 0.05 - this.bark * 0.3;
    this.bark = Math.max(0, this.bark - dt * 4);
  }
}

// ---------------------------------------------------------------- chicken
export class Chicken extends Animal {
  constructor(color = '#ffffff') {
    super();
    this.body = new THREE.Group(); this.baseY = 0.22; this.body.position.y = this.baseY; this.root.add(this.body);
    const b = new Builder();
    b.add(sphere(1, 16, 12), (p, n) => C(color).lerp(C('#f2e6d0'), Math.max(0, -n.y) * 0.4), { s: [0.15, 0.15, 0.18] });
    for (const s of [-1, 1]) b.add(sphere(1, 10, 8), C(color).multiplyScalar(0.92), { p: [s * 0.13, 0.02, -0.02], s: [0.04, 0.09, 0.13], r: [0.2, 0, 0] });
    for (let i = 0; i < 4; i++) b.add(cone(0.04, 0.14, 5), C(color).multiplyScalar(0.95), { p: [(i - 1.5) * 0.03, 0.12, -0.16], r: [-0.9, 0, (i - 1.5) * 0.25] });
    this.body.add(mk(b));
    this.head = new THREE.Group(); this.head.position.set(0, 0.12, 0.12); this.body.add(this.head);
    const h = new Builder();
    h.add(sphere(0.085, 14, 10), color, { p: [0, 0.06, 0.02] });
    h.add(cone(0.03, 0.07, 6), '#ffb21a', { p: [0, 0.05, 0.11], r: [Math.PI / 2, 0, 0] });
    h.add(sphere(0.025, 8, 6), '#ff3a2a', { p: [0, 0.0, 0.09], s: [0.8, 1.3, 0.8] }); // wattle
    for (let i = 0; i < 3; i++) h.add(sphere(0.028, 8, 6), '#ff3a2a', { p: [0, 0.14 + (i === 1 ? 0.015 : 0), -0.01 + i * 0.03] }); // comb
    eyes(h, 0.045, 0.08, 0.07, 0.022);
    this.head.add(mk(h));
    for (const x of [0.05, -0.05]) this.leg([x, -0.1, 0.0], (lb) => {
      lb.add(cyl(0.012, 0.012, 0.12, 5), '#ffb21a', { p: [0, -0.06, 0] });
      for (const a of [-0.5, 0, 0.5]) lb.add(capsule(0.008, 0.04, 2, 4), '#ffb21a', { p: [Math.sin(a) * 0.025, -0.12, Math.cos(a) * 0.025], r: [Math.PI / 2, 0, -a] });
    });
    this.peck = 0;
  }
  animate(dt, speed) {
    super.animate(dt, speed);
    if (speed < 0.1) { this.peck += dt; const p = Math.max(0, Math.sin(this.peck * 3)) ; this.head.rotation.x = p > 0.95 ? 0.9 : Math.sin(this.t * 1.5) * 0.1; }
    else this.head.rotation.x = Math.sin(this.t * 12) * 0.15;
  }
}

// ---------------------------------------------------------------- cow
export class Cow extends Animal {
  constructor() {
    super();
    this.body = new THREE.Group(); this.baseY = 0.85; this.body.position.y = this.baseY; this.root.add(this.body);
    const b = new Builder();
    const spot = (p) => (Math.sin(p.x * 7 + 1) * Math.sin(p.z * 5) * Math.sin(p.y * 6 + 2) > 0.18 ? C('#2a2a2e') : C('#ffffff'));
    b.add(rbox(0.75, 0.7, 1.4, 0.3), spot, { p: [0, 0, 0] });
    b.add(sphere(1, 12, 8), '#ffb0c0', { p: [0, -0.36, -0.35], s: [0.18, 0.1, 0.2] }); // udder
    this.body.add(mk(b));
    this.head = new THREE.Group(); this.head.position.set(0, 0.25, 0.7); this.body.add(this.head);
    const h = new Builder();
    h.add(rbox(0.45, 0.45, 0.45, 0.18), '#ffffff', { p: [0, 0.05, 0.12] });
    h.add(rbox(0.42, 0.25, 0.2, 0.1), '#ffb0c0', { p: [0, -0.1, 0.38] });
    for (const s of [-1, 1]) {
      h.add(sphere(0.03, 8, 6), '#8a4a5a', { p: [s * 0.08, -0.08, 0.48] });
      h.add(cone(0.04, 0.16, 6), '#f2e6c8', { p: [s * 0.18, 0.32, 0.05], r: [0, 0, -s * 0.5] });
      h.add(capsule(0.05, 0.12, 3, 8), '#2a2a2e', { p: [s * 0.3, 0.15, 0.05], r: [0, 0, s * 1.2], s: [1, 1, 0.5] });
    }
    h.add(sphere(0.06, 8, 6), '#2a2a2e', { p: [0.12, 0.2, 0.3], s: [1.5, 1, 0.5] });
    eyes(h, 0.11, 0.12, 0.33, 0.055);
    h.add(cyl(0.06, 0.06, 0.08, 10), '#ffd23a', { p: [0, -0.32, 0.2] }); // bell
    h.add(torus(0.1, 0.015, 4, 12), '#8a5a35', { p: [0, -0.22, 0.16], r: [1.3, 0, 0] });
    this.head.add(mk(h));
    this.tail = new THREE.Group(); this.tail.position.set(0, 0.25, -0.7); this.body.add(this.tail);
    const tb = new Builder(); tb.add(capsule(0.02, 0.5, 2, 5), '#ffffff', { p: [0, -0.25, -0.05] }); tb.add(sphere(0.06, 8, 6), '#2a2a2e', { p: [0, -0.52, -0.05] });
    this.tail.add(mk(tb));
    for (const [x, z] of [[0.22, 0.48], [-0.22, 0.48], [0.22, -0.48], [-0.22, -0.48]]) this.leg([x, -0.2, z], (lb) => { lb.add(capsule(0.09, 0.45, 3, 8), '#ffffff', { p: [0, -0.3, 0] }); lb.add(cyl(0.1, 0.11, 0.12, 10), '#3a3a3a', { p: [0, -0.6, 0] }); });
  }
  animate(dt, speed) { super.animate(dt, speed); this.tail.rotation.z = Math.sin(this.t * 2.5) * 0.4; this.head.rotation.x = Math.sin(this.t * 0.8) * 0.08; }
}

// ---------------------------------------------------------------- pig
export class Pig extends Animal {
  constructor() {
    super();
    const pink = '#ffadb8';
    this.body = new THREE.Group(); this.baseY = 0.4; this.body.position.y = this.baseY; this.root.add(this.body);
    const b = new Builder();
    b.add(sphere(1, 18, 14), (p, n) => C(pink).lerp(C('#ff8a9a'), Math.max(0, -n.y) * 0.4), { s: [0.33, 0.3, 0.45] });
    b.add(sphere(0.12, 10, 8), '#8a6a4a', { p: [0.12, 0.18, -0.1], s: [1, 0.3, 1.2] }); // mud spot
    this.body.add(mk(b));
    this.head = new THREE.Group(); this.head.position.set(0, 0.1, 0.42); this.body.add(this.head);
    const h = new Builder();
    h.add(sphere(0.24, 16, 12), pink, { p: [0, 0.05, 0.02] });
    h.add(cyl(0.1, 0.11, 0.1, 14), '#ff8a9a', { p: [0, 0.0, 0.24], r: [Math.PI / 2, 0, 0] });
    for (const s of [-1, 1]) { h.add(sphere(0.022, 6, 5), '#8a3a4a', { p: [s * 0.04, 0.0, 0.29] }); h.add(cone(0.08, 0.12, 4), '#ff8a9a', { p: [s * 0.14, 0.26, 0.0], r: [0.4, 0, -s * 0.5], s: [1, 1, 0.4] }); }
    eyes(h, 0.09, 0.12, 0.19, 0.04);
    this.head.add(mk(h));
    this.tail = new THREE.Group(); this.tail.position.set(0, 0.1, -0.44); this.body.add(this.tail);
    const tb = new Builder(); tb.add(torus(0.04, 0.012, 4, 10, Math.PI * 1.7), pink, { r: [0, Math.PI / 2, 0] });
    this.tail.add(mk(tb));
    for (const [x, z] of [[0.15, 0.25], [-0.15, 0.25], [0.15, -0.25], [-0.15, -0.25]]) this.leg([x, -0.15, z], (lb) => { lb.add(capsule(0.06, 0.12, 3, 8), pink, { p: [0, -0.12, 0] }); lb.add(cyl(0.06, 0.065, 0.05, 8), '#8a5a4a', { p: [0, -0.23, 0] }); });
  }
  animate(dt, speed) { super.animate(dt, speed); this.tail.rotation.z = Math.sin(this.t * 6) * 0.5; }
}
