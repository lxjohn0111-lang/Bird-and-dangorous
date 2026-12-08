// Farm buildings, vehicles, trees, rocks and props. Every model is merged
// into one vertex-colored mesh (fast) unless it has moving parts.
import * as THREE from 'three';
import { Builder, sphere, cyl, cone, capsule, torus, lathe, tube, rbox, box, alignM, dist, ico, dodeca, deform, jitter, hash3, leaf } from './geo.js';
import { MAT } from '../core/materials.js';

const C = (h) => new THREE.Color(h);
function mesh(geo, mat = MAT.toon, shadow = true) {
  const m = new THREE.Mesh(geo, mat);
  m.castShadow = shadow; m.receiveShadow = true;
  return m;
}
function wood(c, k = 0.08) { const a = C(c); return (p) => a.clone().multiplyScalar(1 - k + hash3(Math.round(p.x * 3), Math.round(p.y * 9), Math.round(p.z * 3)) * k * 2); }

// --------------------------------------------------------------- text sign
export function textSign(text, w = 2, h = 0.6, bg = '#6b4226', fg = '#fff3d6', font = 'Lilita One') {
  const cv = document.createElement('canvas');
  cv.width = 512; cv.height = Math.round(512 * h / w);
  const g = cv.getContext('2d');
  g.fillStyle = bg; g.fillRect(0, 0, cv.width, cv.height);
  g.strokeStyle = 'rgba(0,0,0,0.25)'; g.lineWidth = 10; g.strokeRect(6, 6, cv.width - 12, cv.height - 12);
  g.fillStyle = fg; g.textAlign = 'center'; g.textBaseline = 'middle';
  g.font = `${Math.round(cv.height * 0.6)}px "${font}", "Arial Black", sans-serif`;
  g.fillText(text, cv.width / 2, cv.height / 2 + 4);
  const tex = new THREE.CanvasTexture(cv); tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 4;
  const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ map: tex }));
  return m;
}

// --------------------------------------------------------------- farmhouse
export function farmhouse() {
  const b = new Builder();
  const W = 8, D = 6.5, H = 3.2;
  const wall = '#9fd0e8', trim = '#fdfaf0', roofC = '#7a4a3a', stone = '#a8a4a0';
  // stone foundation
  b.add(rbox(W + 0.3, 0.6, D + 0.3, 0.06), (p) => C(stone).multiplyScalar(0.85 + hash3(Math.round(p.x * 2), Math.round(p.y * 4), Math.round(p.z * 2)) * 0.2), { p: [0, 0.3, 0] }, {}, { flat: true });
  // plank walls (horizontal boards)
  for (let i = 0; i < 9; i++) {
    const y = 0.75 + i * 0.32;
    const c = C(wall).multiplyScalar(i % 2 ? 0.97 : 1.03);
    b.add(rbox(W, 0.3, 0.12, 0.03), c, { p: [0, y, D / 2] });
    b.add(rbox(W, 0.3, 0.12, 0.03), c, { p: [0, y, -D / 2] });
    b.add(rbox(0.12, 0.3, D, 0.03), c, { p: [W / 2, y, 0] });
    b.add(rbox(0.12, 0.3, D, 0.03), c, { p: [-W / 2, y, 0] });
  }
  b.add(box(W - 0.1, H, D - 0.1), wall, { p: [0, 0.6 + H / 2, 0] }); // filler core
  // corner trims
  for (const x of [-1, 1]) for (const z of [-1, 1]) b.add(rbox(0.25, H + 0.1, 0.25, 0.04), trim, { p: [x * W / 2, 0.6 + H / 2, z * D / 2] });
  // gable walls
  const gable = new THREE.Shape([new THREE.Vector2(-W / 2, 0), new THREE.Vector2(W / 2, 0), new THREE.Vector2(0, 2.2)]);
  for (const z of [-1, 1]) {
    const g = new THREE.ExtrudeGeometry(gable, { depth: 0.15, bevelEnabled: false });
    b.add(g, wall, { p: [0, 0.6 + H, z * D / 2 - 0.075] });
    b.add(cyl(0.35, 0.35, 0.08, 16), trim, { p: [0, 0.6 + H + 0.9, z * (D / 2 + 0.05)], r: [Math.PI / 2, 0, 0] }); // round attic window frame
    b.add(cyl(0.27, 0.27, 0.1, 16), '#3a5a7a', { p: [0, 0.6 + H + 0.9, z * (D / 2 + 0.06)], r: [Math.PI / 2, 0, 0] });
  }
  // roof: two slabs with shingle rows
  const roofLen = Math.hypot(W / 2 + 0.6, 2.2 + 0.4);
  const ang = Math.atan2(2.6, W / 2 + 0.6);
  for (const s of [-1, 1]) {
    for (let r = 0; r < 7; r++) {
      const t = (r + 0.5) / 7;
      const x = s * (W / 2 + 0.6) * (1 - t);
      const y = 0.6 + H - 0.4 + 2.6 * t;
      const c = C(roofC).multiplyScalar(r % 2 ? 0.92 : 1.06);
      b.add(rbox(roofLen / 7 + 0.12, 0.14, D + 1.2, 0.04), c, { p: [x, y + 0.05, 0], r: [0, 0, -s * ang] });
    }
  }
  b.add(cyl(0.12, 0.12, D + 1.3, 8), C(roofC).multiplyScalar(0.8), { p: [0, 0.6 + H + 2.25, 0], r: [Math.PI / 2, 0, 0] });
  // chimney
  b.add(rbox(0.8, 2.6, 0.8, 0.05), (p) => C('#b4553a').multiplyScalar(0.85 + hash3(Math.round(p.x * 6), Math.round(p.y * 8), 1) * 0.25), { p: [-2.2, 0.6 + H + 1.6, -1.2] }, {}, { flat: true });
  b.add(rbox(1.0, 0.2, 1.0, 0.04), '#8a3a2a', { p: [-2.2, 0.6 + H + 2.95, -1.2] });
  // front door + windows (+z side)
  const fz = D / 2 + 0.07;
  b.add(rbox(1.2, 2.2, 0.1, 0.04), trim, { p: [0, 0.6 + 1.1, fz] });
  b.add(rbox(1.0, 2.0, 0.1, 0.04), '#d8443a', { p: [0, 0.6 + 1.05, fz + 0.04] });
  b.add(rbox(0.6, 0.5, 0.05, 0.02), '#ffe9a8', { p: [0, 0.6 + 1.6, fz + 0.1] });
  b.add(sphere(0.07, 8, 6), '#f2c23a', { p: [0.35, 0.6 + 1.0, fz + 0.12] });
  for (const x of [-2.5, 2.5]) {
    b.add(rbox(1.5, 1.3, 0.12, 0.04), trim, { p: [x, 0.6 + 1.6, fz] });
    b.add(rbox(1.25, 1.05, 0.12, 0.02), '#5a8aa8', { p: [x, 0.6 + 1.6, fz + 0.03] });
    b.add(box(0.08, 1.05, 0.06), trim, { p: [x, 0.6 + 1.6, fz + 0.09] });
    b.add(box(1.25, 0.08, 0.06), trim, { p: [x, 0.6 + 1.6, fz + 0.09] });
    b.add(rbox(0.12, 0.08, 0.04, 0.01), '#ffffff', { p: [x - 0.3, 0.6 + 1.9, fz + 0.1] });
    // shutters
    for (const s of [-1, 1]) b.add(rbox(0.4, 1.3, 0.08, 0.03), '#3a7a5a', { p: [x + s * 0.98, 0.6 + 1.6, fz + 0.02] });
    // flower box
    b.add(rbox(1.5, 0.3, 0.35, 0.04), '#8a5a35', { p: [x, 0.6 + 0.85, fz + 0.2] });
    for (let i = 0; i < 6; i++) b.add(sphere(0.1, 8, 6), ['#ff5a7a', '#ffd23a', '#ff8a3a', '#ffffff'][i % 4], { p: [x - 0.6 + i * 0.24, 0.6 + 1.05, fz + 0.22] });
  }
  // side windows
  for (const z of [-1.4, 1.4]) for (const s of [-1, 1]) {
    b.add(rbox(0.12, 1.3, 1.3, 0.04), trim, { p: [s * (W / 2 + 0.07), 0.6 + 1.6, z] });
    b.add(rbox(0.12, 1.05, 1.05, 0.02), '#5a8aa8', { p: [s * (W / 2 + 0.1), 0.6 + 1.6, z] });
  }
  // porch (deck, posts, railing with X braces, roof)
  const pz = D / 2 + 1.4;
  b.add(rbox(W + 1, 0.2, 2.6, 0.04), wood('#a8703e'), { p: [0, 0.6, pz] }, {}, { flat: true });
  for (let i = 0; i < 14; i++) b.add(box(0.04, 0.02, 2.5), '#7a4a26', { p: [-W / 2 - 0.4 + i * 0.68, 0.71, pz] });
  for (const x of [-W / 2 - 0.3, -1, 1, W / 2 + 0.3]) b.add(rbox(0.22, 2.6, 0.22, 0.04), '#f4efe2', { p: [x, 0.7 + 1.3, pz + 1.15] });
  b.add(rbox(W + 1.4, 0.18, 3.0, 0.04), '#6a4030', { p: [0, 3.35, pz + 0.1], r: [0.12, 0, 0] });
  for (const [x0, x1] of [[-W / 2 - 0.3, -1], [1, W / 2 + 0.3]]) {
    const cx = (x0 + x1) / 2, len = x1 - x0;
    b.add(rbox(len, 0.12, 0.12, 0.03), '#f4efe2', { p: [cx, 1.6, pz + 1.15] });
    b.add(rbox(len, 0.1, 0.1, 0.03), '#f4efe2', { p: [cx, 0.9, pz + 1.15] });
    const d = Math.hypot(len, 0.7);
    b.add(rbox(d, 0.08, 0.08, 0.02), '#e8e0cc', { p: [cx, 1.25, pz + 1.15], r: [0, 0, Math.atan2(0.7, len)] });
    b.add(rbox(d, 0.08, 0.08, 0.02), '#e8e0cc', { p: [cx, 1.25, pz + 1.15], r: [0, 0, -Math.atan2(0.7, len)] });
  }
  // steps
  for (let i = 0; i < 3; i++) b.add(rbox(1.8, 0.2, 0.4, 0.04), C(stone).multiplyScalar(1 - i * 0.05), { p: [0, 0.1 + i * 0.2, pz + 1.9 - i * 0.35] });
  // rocking chair
  const rc = '#8a5a35';
  b.add(rbox(0.6, 0.08, 0.55, 0.02), rc, { p: [2.6, 1.15, pz - 0.2] });
  b.add(rbox(0.6, 0.8, 0.08, 0.02), rc, { p: [2.6, 1.55, pz - 0.48], r: [-0.15, 0, 0] });
  for (const s of [-1, 1]) {
    b.add(torus(0.6, 0.03, 4, 16, 0.9), rc, { p: [2.6 + s * 0.27, 1.35, pz - 0.2], r: [0, Math.PI / 2, Math.PI + 1.12] });
    for (const z of [-0.45, 0.05]) b.add(cyl(0.025, 0.025, 0.45, 6), rc, { p: [2.6 + s * 0.27, 0.92, pz + z] });
  }
  // lemonade jug + mug on little table
  b.add(cyl(0.25, 0.25, 0.06, 12), '#8a5a35', { p: [1.8, 1.25, pz - 0.2] });
  b.add(cyl(0.04, 0.04, 0.5, 6), '#8a5a35', { p: [1.8, 0.98, pz - 0.2] });
  b.add(cyl(0.08, 0.1, 0.22, 10), '#fff27a', { p: [1.75, 1.39, pz - 0.2] });
  const g = b.build();
  const group = new THREE.Group();
  group.add(mesh(g));
  group.userData.chimney = new THREE.Vector3(-2.2, 0.6 + H + 3.1, -1.2);
  return group;
}

// --------------------------------------------------------------- barn
export function barn() {
  const b = new Builder();
  const W = 9, D = 12, H = 4.2;
  const red = '#d0453a', trim = '#fffaf0';
  for (let i = 0; i < 18; i++) {
    const x = -W / 2 + 0.25 + i * (W - 0.5) / 17;
    b.add(rbox(0.5, H, 0.12, 0.02), C(red).multiplyScalar(i % 2 ? 0.95 : 1.04), { p: [x, H / 2, D / 2] });
  }
  b.add(box(W, H, D), red, { p: [0, H / 2, 0] });
  const prof = [[-W / 2, 0], [W / 2, 0], [W / 2 + 0.2, 1.6], [W / 4, 3.3], [0, 3.7], [-W / 4, 3.3], [-W / 2 - 0.2, 1.6]];
  const shape = new THREE.Shape(prof.map(p => new THREE.Vector2(p[0], p[1])));
  const gab = new THREE.ExtrudeGeometry(shape, { depth: D, bevelEnabled: false });
  b.add(gab, red, { p: [0, H, -D / 2] });
  // gambrel roof
  const roofPts = [[-W / 2 - 0.5, H - 0.1], [-W / 2 - 0.25, H + 1.7], [-W / 4, H + 3.45], [0, H + 3.9], [W / 4, H + 3.45], [W / 2 + 0.25, H + 1.7], [W / 2 + 0.5, H - 0.1]];
  for (let i = 0; i < roofPts.length - 1; i++) {
    const a = roofPts[i], c = roofPts[i + 1];
    const L = Math.hypot(c[0] - a[0], c[1] - a[1]);
    b.add(rbox(L + 0.15, 0.18, D + 1.0, 0.04), i % 2 ? '#5a5a62' : '#4a4a52', { p: [(a[0] + c[0]) / 2, (a[1] + c[1]) / 2, 0], r: [0, 0, Math.atan2(c[1] - a[1], c[0] - a[0])] });
  }
  // big doors with white X trims
  const fz = D / 2 + 0.1;
  for (const s of [-1, 1]) {
    const cx = s * 1.25;
    b.add(rbox(2.4, 3.4, 0.12, 0.03), '#c03a30', { p: [cx, 1.7, fz] });
    b.add(rbox(2.4, 0.18, 0.06, 0.02), trim, { p: [cx, 3.32, fz + 0.08] });
    b.add(rbox(2.4, 0.18, 0.06, 0.02), trim, { p: [cx, 0.09, fz + 0.08] });
    b.add(rbox(0.18, 3.4, 0.06, 0.02), trim, { p: [cx - 1.11, 1.7, fz + 0.08] });
    b.add(rbox(0.18, 3.4, 0.06, 0.02), trim, { p: [cx + 1.11, 1.7, fz + 0.08] });
    const d = Math.hypot(2.2, 3.2), ang = Math.atan2(3.2, 2.2);
    b.add(rbox(d, 0.16, 0.05, 0.02), trim, { p: [cx, 1.7, fz + 0.1], r: [0, 0, ang] });
    b.add(rbox(d, 0.16, 0.05, 0.02), trim, { p: [cx, 1.7, fz + 0.1], r: [0, 0, -ang] });
  }
  // hayloft door
  b.add(rbox(1.8, 1.6, 0.1, 0.03), '#c03a30', { p: [0, H + 1.4, fz] });
  b.add(rbox(2.0, 1.8, 0.06, 0.03), trim, { p: [0, H + 1.4, fz - 0.03] });
  b.add(cyl(0.08, 0.08, 1.6, 6), '#6a6a6a', { p: [0, H + 3.1, fz + 0.5], r: [Math.PI / 2, 0, 0] });
  // hay sticking out
  for (let i = 0; i < 8; i++) b.add(cone(0.08, 0.5, 4), '#f2d26a', { p: [-0.6 + i * 0.17, H + 0.75, fz + 0.15], r: [Math.PI / 2 - 0.3, 0, (i - 4) * 0.1] });
  // corner trims
  for (const x of [-1, 1]) for (const z of [-1, 1]) b.add(rbox(0.22, H, 0.22, 0.03), trim, { p: [x * W / 2, H / 2, z * D / 2] });
  // weather vane
  b.add(cyl(0.04, 0.04, 1.2, 6), '#3a3a3a', { p: [0, H + 4.5, 0] });
  b.add(cone(0.15, 0.4, 4), '#3a3a3a', { p: [0.3, H + 5.0, 0], r: [0, 0, -Math.PI / 2] });
  b.add(rbox(0.6, 0.3, 0.03, 0.01), '#3a3a3a', { p: [-0.2, H + 5.0, 0] });
  const group = new THREE.Group();
  group.add(mesh(b.build()));
  return group;
}

// --------------------------------------------------------------- market stall
export function marketStall() {
  const b = new Builder();
  const W = 3.6, D = 1.6;
  // counter
  b.add(rbox(W, 1.05, D, 0.06), wood('#b07a48'), { p: [0, 0.52, 0] }, {}, { flat: true });
  for (let i = 0; i < 6; i++) b.add(rbox(0.06, 1.0, 0.04, 0.01), '#8a5a35', { p: [-W / 2 + 0.3 + i * 0.6, 0.52, D / 2 + 0.02] });
  b.add(rbox(W + 0.2, 0.1, D + 0.2, 0.03), '#8a5a35', { p: [0, 1.08, 0] });
  // posts
  for (const x of [-W / 2, W / 2]) for (const z of [-D / 2, D / 2]) b.add(cyl(0.07, 0.08, 2.9, 8), '#7a4a26', { p: [x, 1.45, z] });
  // striped awning (green/white scalloped)
  const N = 10;
  for (let i = 0; i < N; i++) {
    const x = -W / 2 - 0.2 + (i + 0.5) * (W + 0.4) / N;
    const col = i % 2 ? '#fffaf0' : '#3ab06a';
    b.add(rbox((W + 0.4) / N + 0.01, 0.06, D + 1.0, 0.02), col, { p: [x, 2.85, 0.1], r: [0.18, 0, 0] });
    b.add(new THREE.SphereGeometry((W + 0.4) / N / 2, 10, 6, 0, Math.PI * 2, Math.PI / 2, Math.PI / 2), col, { p: [x, 2.75, D / 2 + 0.58], s: [1, 0.6, 0.15] });
  }
  // crates with produce
  const prod = [['#ff3b2f', 0.08], ['#ff8a2a', 0.07], ['#ffd23a', 0.07], ['#7fdc4b', 0.09], ['#7b3fb5', 0.08]];
  for (let i = 0; i < 5; i++) {
    const x = -W / 2 + 0.4 + i * 0.7;
    b.add(rbox(0.6, 0.25, 0.55, 0.03), wood('#d8a868'), { p: [x, 1.25, 0.2], r: [-0.2, 0, 0] }, {}, { flat: true });
    for (let k = 0; k < 7; k++) b.add(sphere(prod[i][1], 8, 6), prod[i][0], { p: [x - 0.2 + (k % 4) * 0.13, 1.38 + Math.floor(k / 4) * 0.06, 0.15 + (k % 2) * 0.12] });
  }
  // scale
  b.add(cyl(0.2, 0.2, 0.03, 14), '#c9ccd2', { p: [1.4, 1.35, -0.5] });
  b.add(rbox(0.3, 0.25, 0.25, 0.04), '#d8443a', { p: [1.4, 1.22, -0.5] });
  // back shelf with jars
  b.add(rbox(W, 0.08, 0.4, 0.02), '#8a5a35', { p: [0, 1.9, -D / 2 - 0.1] });
  for (let i = 0; i < 9; i++) b.add(cyl(0.08, 0.08, 0.2, 10), ['#ffb03a', '#ff5a7a', '#9adf5a'][i % 3], { p: [-W / 2 + 0.3 + i * 0.38, 2.05, -D / 2 - 0.1] });
  const group = new THREE.Group();
  group.add(mesh(b.build()));
  const sign = textSign('MARKET', 2.0, 0.55, '#2f8a55', '#fff8e0');
  sign.position.set(0, 3.25, D / 2 + 0.6);
  group.add(sign);
  return group;
}

// --------------------------------------------------------------- pickup truck
export function truck() {
  const b = new Builder();
  const body = '#4ab8c8', dark = '#2f7f8f', chrome = '#e8edf2';
  // chassis
  b.add(rbox(1.9, 0.3, 5.2, 0.08), '#3a3a3a', { p: [0, 0.6, 0] });
  // hood + front fenders (rounded)
  b.add(rbox(1.6, 0.7, 1.7, 0.25), body, { p: [0, 1.05, 1.65] });
  for (const s of [-1, 1]) {
    b.add(sphere(1, 16, 10), body, { p: [s * 0.82, 0.95, 1.75], s: [0.32, 0.42, 0.75] });
    b.add(sphere(1, 16, 10), body, { p: [s * 0.82, 0.95, -1.55], s: [0.32, 0.42, 0.7] });
    // headlights
    b.add(cyl(0.16, 0.16, 0.12, 14), chrome, { p: [s * 0.82, 1.2, 2.4], r: [Math.PI / 2, 0, 0] });
    b.add(cyl(0.12, 0.12, 0.13, 14), '#fff8c0', { p: [s * 0.82, 1.2, 2.42], r: [Math.PI / 2, 0, 0] });
    // mirrors
    b.add(rbox(0.12, 0.2, 0.06, 0.02), chrome, { p: [s * 1.05, 1.75, 0.6] });
  }
  // grille
  b.add(rbox(1.0, 0.55, 0.1, 0.05), chrome, { p: [0, 1.0, 2.5] });
  for (let i = 0; i < 5; i++) b.add(box(0.06, 0.45, 0.04), '#9aa0a8', { p: [-0.36 + i * 0.18, 1.0, 2.56] });
  b.add(rbox(1.9, 0.2, 0.2, 0.08), chrome, { p: [0, 0.65, 2.55] }); // bumper
  b.add(rbox(1.9, 0.2, 0.2, 0.08), chrome, { p: [0, 0.65, -2.6] });
  // cab
  b.add(rbox(1.7, 1.1, 1.3, 0.18), body, { p: [0, 1.5, 0.3] });
  b.add(rbox(1.62, 0.55, 1.18, 0.12), '#bfe6f2', { p: [0, 1.75, 0.32] }); // windows
  b.add(rbox(1.72, 0.12, 1.32, 0.05), body, { p: [0, 2.08, 0.3] });
  b.add(rbox(0.06, 0.55, 0.06, 0.01), body, { p: [0.84, 1.75, 0.95] });
  b.add(rbox(0.06, 0.55, 0.06, 0.01), body, { p: [-0.84, 1.75, 0.95] });
  // stake bed (wood slats)
  b.add(rbox(1.85, 0.12, 2.6, 0.03), wood('#a8703e'), { p: [0, 0.82, -1.25] }, {}, { flat: true });
  for (const s of [-1, 1]) {
    for (let k = 0; k < 3; k++) b.add(rbox(0.08, 0.16, 2.6, 0.02), wood('#b07a48'), { p: [s * 0.9, 1.05 + k * 0.25, -1.25] });
    for (let k = 0; k < 4; k++) b.add(rbox(0.1, 0.8, 0.1, 0.02), '#6b4226', { p: [s * 0.9, 1.25, -0.1 - k * 0.75] });
  }
  for (let k = 0; k < 3; k++) b.add(rbox(1.85, 0.16, 0.08, 0.02), wood('#b07a48'), { p: [0, 1.05 + k * 0.25, -2.55] });
  b.add(rbox(1.7, 0.3, 0.1, 0.03), dark, { p: [0, 0.95, -2.58] });
  // license plate + tail lights
  b.add(rbox(0.5, 0.22, 0.03, 0.01), '#fff4c0', { p: [0, 0.65, -2.72] });
  for (const s of [-1, 1]) b.add(rbox(0.18, 0.12, 0.05, 0.02), '#ff3a2a', { p: [s * 0.8, 0.95, -2.65] });
  const group = new THREE.Group();
  group.add(mesh(b.build()));
  // wheels (separate for spinning)
  const wb = new Builder();
  wb.add(cyl(0.45, 0.45, 0.32, 20), '#2a2a2e', { r: [0, 0, Math.PI / 2] });
  wb.add(torus(0.38, 0.07, 8, 20), '#3a3a40', { r: [0, Math.PI / 2, 0], p: [0.16, 0, 0] });
  wb.add(cyl(0.26, 0.26, 0.34, 16), '#f2f2f2', { r: [0, 0, Math.PI / 2] });
  wb.add(cyl(0.12, 0.12, 0.36, 12), '#c8352c', { r: [0, 0, Math.PI / 2] });
  const wg = wb.build();
  group.userData.wheels = [];
  for (const [x, z] of [[0.85, 1.7], [-0.85, 1.7], [0.85, -1.55], [-0.85, -1.55]]) {
    const w = mesh(wg); w.position.set(x, 0.45, z); group.add(w); group.userData.wheels.push(w);
  }
  return group;
}

// --------------------------------------------------------------- armory shed
export function armoryShed() {
  const b = new Builder();
  const W = 5, D = 4, H = 3;
  const metal = (p) => C('#8a9aa2').multiplyScalar(Math.sin(p.x * 14 + p.z * 14) > 0 ? 1.0 : 0.88);
  b.add(rbox(W + 0.4, 0.25, D + 0.4, 0.05), '#9a9690', { p: [0, 0.12, 0] });
  b.add(box(0.12, H, D), metal, { p: [W / 2, H / 2 + 0.2, 0] });
  b.add(box(0.12, H, D), metal, { p: [-W / 2, H / 2 + 0.2, 0] });
  b.add(box(W, H, 0.12), metal, { p: [0, H / 2 + 0.2, -D / 2] });
  // roof (curved corrugated)
  const rg = new THREE.CylinderGeometry(W / 2 + 0.4, W / 2 + 0.4, D + 0.8, 24, 1, true, -Math.PI / 2, Math.PI);
  b.add(rg, (p) => C('#6a7a80').multiplyScalar(Math.sin(Math.atan2(p.y, p.x) * 40) > 0 ? 1 : 0.86), { p: [0, H + 0.2, 0], r: [Math.PI / 2, 0, 0], s: [1, 1, 0.45] });
  // front frame + rolled-up door
  b.add(rbox(W + 0.2, 0.3, 0.25, 0.04), '#d8a03a', { p: [0, H + 0.1, D / 2] });
  b.add(cyl(0.28, 0.28, W - 0.4, 16), '#9aa0a8', { p: [0, H - 0.1, D / 2 - 0.2], r: [0, 0, Math.PI / 2] });
  for (const s of [-1, 1]) b.add(rbox(0.25, H, 0.25, 0.04), '#d8a03a', { p: [s * W / 2, H / 2 + 0.2, D / 2] });
  // interior floor
  b.add(box(W - 0.2, 0.05, D - 0.2), '#7a6a5a', { p: [0, 0.27, 0] });
  // pegboard with gun silhouettes
  b.add(rbox(W - 0.6, 1.8, 0.08, 0.02), '#d8c8a0', { p: [0, 1.6, -D / 2 + 0.12] });
  const gunC = '#3a3f46';
  for (let i = 0; i < 3; i++) {
    const y = 2.2 - i * 0.55;
    b.add(rbox(1.3, 0.12, 0.06, 0.02), gunC, { p: [-1.0, y, -D / 2 + 0.2] });
    b.add(rbox(0.25, 0.25, 0.06, 0.02), '#6b4226', { p: [-1.6, y - 0.08, -D / 2 + 0.2], r: [0, 0, 0.3] });
    b.add(rbox(1.5, 0.14, 0.06, 0.02), gunC, { p: [0.9, y, -D / 2 + 0.2] });
    b.add(rbox(0.1, 0.25, 0.06, 0.02), gunC, { p: [0.6, y - 0.15, -D / 2 + 0.2] });
  }
  // work bench with rocket + ammo boxes
  b.add(rbox(W - 0.8, 0.12, 0.9, 0.03), wood('#a8703e'), { p: [0, 1.05, -D / 2 + 0.75] });
  for (const s of [-1, 1]) b.add(rbox(0.12, 0.8, 0.8, 0.02), '#6b4226', { p: [s * 1.8, 0.6, -D / 2 + 0.75] });
  b.add(cyl(0.1, 0.1, 1.4, 10), '#5d6b3a', { p: [-0.6, 1.22, -D / 2 + 0.7], r: [0, 0, Math.PI / 2] });
  b.add(cone(0.18, 0.4, 10), '#5d6b3a', { p: [0.3, 1.22, -D / 2 + 0.7], r: [0, 0, -Math.PI / 2] });
  for (let i = 0; i < 3; i++) b.add(rbox(0.5, 0.3, 0.35, 0.03), '#5d6b3a', { p: [1.2 + (i % 2) * 0.1, 1.26 + i * 0.3 * 0, -D / 2 + 0.7 + (i - 1) * 0.0 + i * 0.0], r: [0, i * 0.3, 0] });
  // lamp
  b.add(sphere(0.15, 10, 8), '#fff2a0', { p: [0, H - 0.2, 0] });
  // sandbags outside
  for (let i = 0; i < 5; i++) b.add(capsule(0.2, 0.4, 3, 8), '#c8b080', { p: [W / 2 + 0.6, 0.25 + (i > 2 ? 0.35 : 0), -1 + (i % 3) * 0.55], r: [Math.PI / 2, 0, 0] });
  const group = new THREE.Group();
  group.add(mesh(b.build()));
  const sign = textSign('ARMORY', 2.4, 0.6, '#c8352c', '#fff3d6');
  sign.position.set(0, H + 0.6, D / 2 + 0.15);
  group.add(sign);
  const light = new THREE.PointLight('#ffe7a0', 4, 6, 1.5);
  light.position.set(0, H - 0.4, 0);
  group.add(light);
  return group;
}

// --------------------------------------------------------------- water pump & trough
export function waterPump() {
  const b = new Builder();
  b.add(rbox(1.4, 0.5, 1.4, 0.08), (p) => C('#9a9690').multiplyScalar(0.85 + hash3(Math.round(p.x * 4), Math.round(p.y * 4), Math.round(p.z * 4)) * 0.25), { p: [0, 0.25, 0] }, {}, { flat: true });
  b.add(cyl(0.12, 0.14, 1.1, 12), '#3a6a8a', { p: [0, 1.05, 0] });
  b.add(cyl(0.16, 0.16, 0.2, 12), '#2f5a7a', { p: [0, 1.6, 0] });
  b.add(cyl(0.05, 0.06, 0.5, 8), '#3a6a8a', { p: [0, 1.4, 0.3], r: [Math.PI / 2 + 0.4, 0, 0] });
  b.add(capsule(0.04, 0.8, 3, 6), '#2f5a7a', { p: [0, 1.85, -0.3], r: [-0.8, 0, 0] });
  b.add(sphere(0.07, 8, 6), '#c8352c', { p: [0, 2.15, -0.6] });
  // trough
  b.add(rbox(1.6, 0.5, 0.7, 0.05), wood('#8a5a35'), { p: [0, 0.25, 1.1] }, {}, { flat: true });
  b.add(box(1.4, 0.05, 0.5), '#4fc0e8', { p: [0, 0.45, 1.1] });
  // bucket
  b.add(cyl(0.18, 0.14, 0.3, 12), '#c9ccd2', { p: [0.9, 0.65, -0.3] });
  b.add(torus(0.17, 0.012, 4, 12, Math.PI), '#7a7a7a', { p: [0.9, 0.8, -0.3] });
  const group = new THREE.Group();
  group.add(mesh(b.build()));
  return group;
}

// --------------------------------------------------------------- water tower
export function waterTower() {
  const b = new Builder();
  const H = 8;
  for (const x of [-1, 1]) for (const z of [-1, 1]) b.add(cyl(0.12, 0.16, H, 8), '#6b4226', { m: alignM([x * 1.6, 0, z * 1.6], [x * 1.1, H, z * 1.1]) });
  for (let k = 0; k < 3; k++) {
    const y = 1.5 + k * 2.2;
    for (const [a, c] of [[[-1.5, y, -1.5], [1.5, y + 1.6, -1.5]], [[1.5, y, 1.5], [-1.5, y + 1.6, 1.5]], [[-1.5, y, 1.5], [-1.5, y + 1.6, -1.5]], [[1.5, y, -1.5], [1.5, y + 1.6, 1.5]]])
      b.add(cyl(0.05, 0.05, dist(a, c), 6), '#8a5a35', { m: alignM(a, c) });
  }
  b.add(cyl(1.9, 1.9, 0.2, 20), '#6b4226', { p: [0, H, 0] });
  b.add(cyl(1.7, 1.7, 2.6, 24), (p) => C('#4a90c8').multiplyScalar(Math.sin(Math.atan2(p.z, p.x) * 12) > 0.9 ? 0.85 : 1), { p: [0, H + 1.4, 0] });
  for (const y of [H + 0.5, H + 1.4, H + 2.3]) b.add(torus(1.72, 0.05, 6, 28), '#3a3a3a', { p: [0, y, 0], r: [Math.PI / 2, 0, 0] });
  b.add(cone(2.0, 1.2, 24), '#c8352c', { p: [0, H + 3.3, 0] });
  b.add(sphere(0.15, 8, 6), '#c8352c', { p: [0, H + 3.95, 0] });
  // ladder
  for (let i = 0; i < 20; i++) b.add(box(0.5, 0.05, 0.05), '#5a3a20', { p: [0, 0.4 + i * 0.45, 1.75] });
  for (const s of [-1, 1]) b.add(box(0.06, H + 1, 0.06), '#5a3a20', { p: [s * 0.25, (H + 1) / 2, 1.75] });
  const group = new THREE.Group();
  group.add(mesh(b.build()));
  return group;
}

// --------------------------------------------------------------- windmill (wind pump)
export function windmill() {
  const b = new Builder();
  const H = 10;
  for (const x of [-1, 1]) for (const z of [-1, 1]) b.add(cyl(0.07, 0.1, H + 0.5, 6), '#9aa0a8', { m: alignM([x * 1.4, 0, z * 1.4], [x * 0.25, H, z * 0.25]) });
  for (let k = 0; k < 5; k++) {
    const y = 1 + k * 1.8, w = 1.4 - (y / H) * 1.15;
    for (const [a, c] of [[[-w, y, -w], [w, y, -w]], [[w, y, w], [-w, y, w]], [[-w, y, -w], [-w, y, w]], [[w, y, -w], [w, y, w]]]) b.add(cyl(0.035, 0.035, dist(a, c), 5), '#b0b6bc', { m: alignM(a, c) });
  }
  b.add(rbox(1.2, 0.15, 1.2, 0.03), '#8a5a35', { p: [0, H, 0] });
  const group = new THREE.Group();
  group.add(mesh(b.build()));
  // rotating head
  const hb = new Builder();
  hb.add(cyl(0.18, 0.18, 0.6, 10), '#c8352c', { r: [Math.PI / 2, 0, 0] });
  for (let i = 0; i < 16; i++) {
    const a = (i / 16) * Math.PI * 2;
    hb.add(rbox(0.12, 1.5, 0.03, 0.01), i % 2 ? '#f2f2f2' : '#d8443a', { p: [Math.cos(a) * 1.0, Math.sin(a) * 1.0, 0.3], r: [0, 0.35, a - Math.PI / 2] });
  }
  hb.add(torus(1.7, 0.04, 6, 32), '#9aa0a8', { p: [0, 0, 0.3] });
  hb.add(torus(0.4, 0.04, 6, 16), '#9aa0a8', { p: [0, 0, 0.3] });
  const head = mesh(hb.build());
  head.position.set(0, H + 0.6, 0.3);
  group.add(head);
  const tb = new Builder();
  tb.add(cyl(0.05, 0.05, 2.0, 6), '#9aa0a8', { p: [0, 0, -1], r: [Math.PI / 2, 0, 0] });
  tb.add(rbox(0.04, 0.9, 1.2, 0.02), '#3a6fd8', { p: [0, 0.2, -2.1] });
  const tail = mesh(tb.build()); tail.position.set(0, H + 0.6, 0); group.add(tail);
  group.userData.rotor = head;
  return group;
}

// --------------------------------------------------------------- chicken coop
export function coop() {
  const b = new Builder();
  b.add(rbox(2.4, 1.4, 1.8, 0.05), wood('#e8c88a'), { p: [0, 1.3, 0] }, {}, { flat: true });
  for (const x of [-1, 1]) for (const z of [-1, 1]) b.add(cyl(0.07, 0.07, 0.7, 6), '#6b4226', { p: [x * 1.05, 0.35, z * 0.75] });
  for (const s of [-1, 1]) b.add(rbox(2.8, 0.1, 1.3, 0.03), '#c8352c', { p: [0, 2.3, s * 0.55], r: [s * 0.55, 0, 0] });
  b.add(rbox(0.6, 0.7, 0.06, 0.03), '#6b4226', { p: [0.5, 1.2, 0.92] });
  b.add(cyl(0.25, 0.25, 0.06, 14), '#3a2a1a', { p: [-0.5, 1.5, 0.92], r: [Math.PI / 2, 0, 0] });
  b.add(rbox(0.5, 0.06, 1.5, 0.02), wood('#a8703e'), { p: [0.5, 0.45, 1.6], r: [0.5, 0, 0] });
  for (let i = 0; i < 5; i++) b.add(box(0.5, 0.04, 0.04), '#6b4226', { p: [0.5, 0.3 + i * 0.13, 1.25 + i * 0.25] });
  const group = new THREE.Group();
  group.add(mesh(b.build()));
  return group;
}

// --------------------------------------------------------------- outhouse (with a moon)
export function outhouse() {
  const b = new Builder();
  b.add(rbox(1.3, 2.2, 1.3, 0.04), wood('#a8703e'), { p: [0, 1.1, 0] }, {}, { flat: true });
  b.add(rbox(1.6, 0.12, 1.6, 0.03), '#6a4030', { p: [0, 2.3, 0], r: [-0.15, 0, 0] });
  b.add(rbox(0.9, 1.8, 0.06, 0.03), '#8a5a35', { p: [0, 1.0, 0.66] });
  b.add(torus(0.1, 0.035, 4, 12, Math.PI * 1.2), '#2a1a10', { p: [0, 1.65, 0.7], r: [0, 0, 0.8] });
  const group = new THREE.Group();
  group.add(mesh(b.build()));
  return group;
}

// --------------------------------------------------------------- small props
export function hayBale(round = false) {
  const b = new Builder();
  const hay = (p) => C('#f2d26a').multiplyScalar(0.88 + hash3(Math.round(p.x * 18), Math.round(p.y * 18), Math.round(p.z * 18)) * 0.2);
  if (round) {
    b.add(cyl(0.75, 0.75, 1.2, 20), hay, { p: [0, 0.75, 0], r: [0, 0, Math.PI / 2] });
    for (const s of [-1, 1]) b.add(cyl(0.6, 0.6, 0.02, 20), '#e0b850', { p: [s * 0.61, 0.75, 0], r: [0, 0, Math.PI / 2] });
  } else {
    b.add(rbox(1.4, 0.6, 0.75, 0.1), hay, { p: [0, 0.3, 0] });
    for (const x of [-0.35, 0.35]) b.add(torus(0.38, 0.012, 4, 12), '#b08a3a', { p: [x, 0.3, 0], r: [0, Math.PI / 2, 0], s: [1, 0.85, 1.05] });
  }
  return b.build();
}
export function barrel() {
  const b = new Builder();
  b.add(lathe([[0.0, 0], [0.38, 0], [0.45, 0.45], [0.38, 0.9], [0, 0.9]], 16), wood('#9a6a3a'), {}, {}, { flat: true });
  for (const y of [0.15, 0.75]) b.add(torus(0.42, 0.02, 4, 18), '#4a4a4a', { p: [0, y, 0], r: [Math.PI / 2, 0, 0] });
  return b.build();
}
export function crate() {
  const b = new Builder();
  b.add(rbox(0.8, 0.8, 0.8, 0.04), wood('#c8965a'), { p: [0, 0.4, 0] }, {}, { flat: true });
  for (const s of [-1, 1]) b.add(box(0.82, 0.1, 0.1), '#8a5a35', { p: [0, 0.4 + s * 0.3, 0.4] });
  b.add(box(0.1, 0.82, 0.1), '#8a5a35', { p: [0, 0.4, 0.4], r: [0, 0, 0.78] });
  return b.build();
}
export function tire() {
  const b = new Builder();
  b.add(torus(0.4, 0.17, 10, 20), '#2a2a2e', { p: [0, 0.17, 0], r: [Math.PI / 2, 0, 0] });
  return b.build();
}
export function logPile() {
  const b = new Builder();
  for (let i = 0; i < 6; i++) {
    const row = i < 3 ? 0 : i < 5 ? 1 : 2;
    const x = (i < 3 ? i - 1 : i < 5 ? i - 3.5 : 0) * 0.42;
    b.add(cyl(0.2, 0.2, 1.6, 10), '#8a5a35', { p: [x, 0.2 + row * 0.36, 0], r: [Math.PI / 2, 0, 0] });
    for (const s of [-1, 1]) b.add(cyl(0.17, 0.17, 0.02, 10), '#e8c88a', { p: [x, 0.2 + row * 0.36, s * 0.8], r: [Math.PI / 2, 0, 0] });
  }
  return b.build();
}
export function mailbox() {
  const b = new Builder();
  b.add(cyl(0.05, 0.05, 1.1, 6), '#6b4226', { p: [0, 0.55, 0] });
  b.add(capsule(0.18, 0.4, 4, 10), '#3a6fd8', { p: [0, 1.2, 0], r: [Math.PI / 2, 0, 0], s: [1, 1, 0.9] });
  b.add(rbox(0.05, 0.25, 0.05, 0.01), '#c8352c', { p: [0.2, 1.35, -0.1] });
  return b.build();
}
export function wheelbarrow() {
  const b = new Builder();
  b.add(lathe([[0.0, 0], [0.35, 0.02], [0.5, 0.35], [0.0, 0.35]], 4, Math.PI / 4), '#3a9a5a', { p: [0, 0.4, 0], s: [1.0, 1, 1.4] }, {}, { flat: true });
  b.add(cyl(0.22, 0.22, 0.1, 14), '#2a2a2e', { p: [0, 0.22, 0.75], r: [0, 0, Math.PI / 2] });
  for (const s of [-1, 1]) b.add(cyl(0.03, 0.03, 1.4, 6), '#8a5a35', { m: alignM([s * 0.3, 0.6, -0.9], [s * 0.05, 0.3, 0.7]) });
  return b.build();
}
export function signpost(text) {
  const g = new THREE.Group();
  const b = new Builder();
  b.add(cyl(0.06, 0.07, 1.8, 6), '#6b4226', { p: [0, 0.9, 0] });
  g.add(mesh(b.build()));
  const s = textSign(text, 1.4, 0.4, '#8a5a35', '#fff3d6');
  s.position.set(0, 1.5, 0.08);
  g.add(s);
  return g;
}

// --------------------------------------------------------------- fences
export function picketFenceGeo(len = 2.4) {
  const b = new Builder();
  const n = Math.round(len / 0.3);
  for (let i = 0; i < n; i++) {
    const x = -len / 2 + (i + 0.5) * len / n;
    b.add(rbox(0.14, 0.9, 0.05, 0.02), '#fdfaf2', { p: [x, 0.45, 0] });
    b.add(cone(0.1, 0.14, 4), '#fdfaf2', { p: [x, 0.96, 0], r: [0, Math.PI / 4, 0], s: [1, 1, 0.35] });
  }
  for (const y of [0.3, 0.7]) b.add(rbox(len, 0.08, 0.05, 0.02), '#eeeae0', { p: [0, y, -0.05] });
  b.add(rbox(0.14, 1.1, 0.14, 0.03), '#f4f0e6', { p: [-len / 2, 0.55, 0] });
  return b.build();
}
export function railFenceGeo(len = 3) {
  const b = new Builder();
  b.add(rbox(0.16, 1.1, 0.16, 0.03), wood('#8a5a35'), { p: [-len / 2, 0.55, 0] });
  for (const y of [0.4, 0.85]) b.add(rbox(len, 0.12, 0.08, 0.03), wood('#a8703e'), { p: [0, y, 0] });
  return b.build();
}

// --------------------------------------------------------------- trees & nature
export function treeRound(seed = 1, tall = 1) {
  const b = new Builder();
  const h = 2.4 * tall;
  b.add(tube([[0, 0, 0], [0.05, h * 0.5, 0.03], [0, h, 0]], [0.32, 0.22, 0.16], 8, false), '#7a5232');
  // roots
  for (let i = 0; i < 4; i++) { const a = i * 1.6 + seed; b.add(cone(0.14, 0.5, 5), '#6a4428', { p: [Math.cos(a) * 0.25, 0.1, Math.sin(a) * 0.25], r: [Math.sin(a) * 1.2, 0, -Math.cos(a) * 1.2] }); }
  const blobs = [[0, h + 0.7, 0, 1.45], [0.8, h + 0.3, 0.3, 1.05], [-0.75, h + 0.4, -0.2, 1.1], [0.2, h + 1.6, -0.1, 1.05], [-0.2, h + 0.5, 0.8, 0.95], [0.3, h + 0.5, -0.8, 0.95]];
  const dk = C('#3f8a2e'), md = C('#6cbf36'), lt = C('#c8e84a'), yl = C('#f2e85a');
  for (const [x, y, z, r] of blobs) {
    const g = ico(r, 1);
    jitter(g, 0.12, seed * 7 + x * 3);
    b.add(g, (p, n) => {
      const t = THREE.MathUtils.clamp((p.y - (h - 0.3)) / 3.2, 0, 1) * 0.6 + Math.max(0, n.y) * 0.4 + Math.max(0, n.x) * 0.15;
      if (t < 0.35) return dk.clone().lerp(md, t / 0.35);
      if (t < 0.7) return md.clone().lerp(lt, (t - 0.35) / 0.35);
      return lt.clone().lerp(yl, (t - 0.7) / 0.3);
    }, { p: [x, y, z] }, {}, { flat: true });
  }
  return b.build();
}
export function treePine(seed = 1, tall = 1) {
  const b = new Builder();
  b.add(cyl(0.12, 0.22, 1.4 * tall, 8), '#6a4428', { p: [0, 0.7 * tall, 0] });
  const tiers = 4;
  for (let i = 0; i < tiers; i++) {
    const r = (1.5 - i * 0.3) * tall, hh = 1.6 * tall;
    const g = cone(r, hh, 8, 2);
    jitter(g, 0.08, seed + i);
    b.add(g, (p, n) => C('#2f7a3a').lerp(C('#8ad04a'), THREE.MathUtils.clamp(Math.max(0, n.y) * 0.8 + (i / tiers) * 0.3, 0, 1)), { p: [0, (1.3 + i * 0.9) * tall + hh / 2 - 0.4, 0] }, {}, { flat: true });
  }
  return b.build();
}
export function treePoplar(seed = 1, tall = 1) {
  const b = new Builder();
  b.add(cyl(0.12, 0.2, 2 * tall, 8), '#7a5232', { p: [0, tall, 0] });
  const g = ico(1, 2);
  jitter(g, 0.1, seed);
  b.add(g, (p, n) => C('#5ab03a').lerp(C('#e8e85a'), THREE.MathUtils.clamp((p.y - 1.5 * tall) / (5 * tall) + Math.max(0, n.x) * 0.3, 0, 1)), { p: [0, 4 * tall, 0], s: [1.1 * tall, 3.0 * tall, 1.1 * tall] }, {}, { flat: true });
  return b.build();
}
export function bush(seed = 1) {
  const b = new Builder();
  for (let i = 0; i < 4; i++) {
    const a = i * 1.7 + seed;
    const g = ico(0.55 - i * 0.05, 1);
    jitter(g, 0.1, seed + i);
    b.add(g, (p, n) => C('#3f9a32').lerp(C('#a8e04a'), Math.max(0, n.y) * 0.7), { p: [Math.cos(a) * 0.35, 0.4 + (i % 2) * 0.15, Math.sin(a) * 0.35] }, {}, { flat: true });
  }
  if (seed % 3 === 0) for (let i = 0; i < 5; i++) b.add(sphere(0.07, 6, 5), '#ff5a7a', { p: [Math.cos(i * 1.3) * 0.5, 0.6 + Math.sin(i) * 0.2, Math.sin(i * 1.3) * 0.5] });
  return b.build();
}
export function rock(seed = 1, s = 1) {
  const b = new Builder();
  const g = dodeca(1, 1);
  jitter(g, 0.18, seed);
  b.add(g, (p, n) => C('#9aa0a0').lerp(C('#d8dcd8'), Math.max(0, n.y) * 0.7).lerp(C('#7aa04a'), n.y > 0.8 ? 0.4 : 0), { s: [s * 1.2, s * 0.75, s], p: [0, s * 0.35, 0] }, {}, { flat: true });
  return b.build();
}
export function cliff(seed = 1, s = 1) {
  const b = new Builder();
  for (let i = 0; i < 5; i++) {
    const g = dodeca(1, 1);
    jitter(g, 0.2, seed + i);
    const x = (i - 2) * 1.4 * s, h = (2 + hash3(seed, i, 3) * 3) * s;
    b.add(g, (p, n) => C('#a8a096').lerp(C('#d8d0c0'), Math.max(0, n.y) * 0.5).lerp(C('#6aa83a'), n.y > 0.7 ? 0.7 : 0), { p: [x, h * 0.45, (i % 2) * s], s: [1.3 * s, h, 1.2 * s], r: [0, i, 0] }, {}, { flat: true });
  }
  return b.build();
}
export function flowerPatch(seed = 1) {
  const b = new Builder();
  const cols = ['#ff5a7a', '#ffd23a', '#ffffff', '#b07aff', '#ff8a3a'];
  for (let i = 0; i < 7; i++) {
    const x = (hash3(seed, i, 1) - 0.5) * 1.4, z = (hash3(seed, i, 2) - 0.5) * 1.4, h = 0.25 + hash3(seed, i, 3) * 0.2;
    b.add(cyl(0.012, 0.012, h, 4), '#4aa232', { p: [x, h / 2, z] });
    const c = cols[(seed + i) % cols.length];
    for (let k = 0; k < 5; k++) { const a = k / 5 * Math.PI * 2; b.add(sphere(0.045, 6, 4), c, { p: [x + Math.cos(a) * 0.05, h, z + Math.sin(a) * 0.05], s: [1, 0.5, 1] }); }
    b.add(sphere(0.03, 6, 4), '#ffe85a', { p: [x, h + 0.01, z] });
  }
  return b.build();
}
export function grassTuftGeo() {
  const b = new Builder();
  for (let i = 0; i < 7; i++) {
    const a = i / 7 * Math.PI * 2;
    const g = leaf(0.32 + (i % 3) * 0.08, 0.06, 0.12, 3, 0, (t) => 1 - t);
    g.rotateY(a); g.translate(Math.cos(a) * 0.05, 0, Math.sin(a) * 0.05);
    const tilt = new THREE.Matrix4().makeRotationAxis(new THREE.Vector3(Math.sin(a), 0, -Math.cos(a)), 0.3);
    g.applyMatrix4(tilt);
    b.add(g, (p) => C('#4caa2e').lerp(C('#b8e84a'), THREE.MathUtils.clamp(p.y / 0.4, 0, 1)));
  }
  return b.build();
}
export function cloudGeo(seed = 1) {
  const b = new Builder();
  const n = 5 + (seed % 3);
  for (let i = 0; i < n; i++) {
    const x = (i - n / 2) * 2.2 + hash3(seed, i, 0) * 1.5, y = Math.sin(i / n * Math.PI) * 1.6, r = 1.8 + Math.sin(i / n * Math.PI) * 1.6;
    b.add(sphere(r, 12, 8), (p, n2) => C('#ffffff').lerp(C('#cfe4f4'), Math.max(0, -n2.y) * 0.8), { p: [x, y, hash3(seed, i, 2) * 1.5] });
  }
  return b.build();
}
