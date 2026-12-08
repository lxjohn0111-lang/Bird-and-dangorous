// Crops: 16 species x 5 growth stages (0 seed mound, 1 sprout, 2 young,
// 3 mature/unripe, 4 ripe). Geometry is cached per species/stage.
import * as THREE from 'three';
import { Builder, sphere, cyl, cone, capsule, torus, lathe, tube, leaf, alignM, dist, ico, deform, hash3 } from './geo.js';

const C = (h) => new THREE.Color(h);
const LEAF = '#4caa38', LEAF2 = '#8cdc48', STEM = '#5c9a34', DIRT = '#7a4524';

function rng(seed) { let s = seed * 9301 + 49297; return () => { s = (s * 9301 + 49297) % 233280; return s / 233280; }; }

/** place a leaf rising from base in direction (yaw, pitch), drooping by curl */
function addLeaf(b, base, yaw, pitch, len, wid, c0, c1, curl = -0.25, roll = 0, shape) {
  const g = leaf(len, wid, curl, 7, 0.2, shape);
  g.translate(0, -len / 2, 0);
  const dir = [Math.cos(pitch) * Math.sin(yaw), Math.sin(pitch), Math.cos(pitch) * Math.cos(yaw)];
  const tip = [base[0] + dir[0] * len, base[1] + dir[1] * len, base[2] + dir[2] * len];
  const m = alignM(base, tip, 1, 1, [0, 1, 0]);
  if (roll) m.multiply(new THREE.Matrix4().makeRotationY(roll));
  const a = C(c0), bb = C(c1);
  b.add(g, (p) => a.clone().lerp(bb, THREE.MathUtils.clamp(dist([p.x, p.y, p.z], base) / len, 0, 1)), { m });
}

function stem(b, pts, r0, r1, color = STEM, radial = 6) {
  const rr = pts.map((_, i) => THREE.MathUtils.lerp(r0, r1, i / (pts.length - 1)));
  b.add(tube(pts, rr, radial, true), color);
}

function mound(b, r = 0.28) {
  b.add(sphere(1, 12, 6), (p, n) => C(DIRT).lerp(C('#9a5a30'), Math.max(0, n.y) * 0.5), { p: [0, -0.02, 0], s: [r, 0.07, r] });
}

function seeds(b, color = '#f2e2a0') {
  const r = rng(3);
  for (let i = 0; i < 5; i++) b.add(sphere(0.022, 6, 4), color, { p: [(r() - 0.5) * 0.25, 0.045, (r() - 0.5) * 0.25], s: [1, 0.6, 1.3], r: [0, r() * 3, 0] });
}

function sprout(b, color = LEAF2, h = 0.14) {
  stem(b, [[0, 0, 0], [0, h * 0.6, 0], [0, h, 0.01]], 0.012, 0.01);
  addLeaf(b, [0, h, 0], Math.PI / 2, 0.35, 0.11, 0.08, LEAF, color, -0.1);
  addLeaf(b, [0, h, 0], -Math.PI / 2, 0.35, 0.11, 0.08, LEAF, color, -0.1);
}

// ------------------------------------------------------------------ fruit helpers
function tomatoFruit(b, p, r, ripe, col = '#ff3b2f') {
  const c = ripe ? C(col) : C('#8ccf4a');
  b.add(sphere(r, 12, 10), (q, n) => c.clone().lerp(C('#ffffff'), Math.max(0, n.y) * 0.08), { p, s: [1, 0.86, 1] });
  for (let i = 0; i < 5; i++) {
    const a = (i / 5) * Math.PI * 2;
    b.add(cone(r * 0.2, r * 0.7, 3), '#3f8a2a', { p: [p[0] + Math.cos(a) * r * 0.25, p[1] + r * 0.8, p[2] + Math.sin(a) * r * 0.25], r: [Math.sin(a) * 1.6, 0, -Math.cos(a) * 1.6], s: [1, 1, 0.3] });
  }
}

function ribbedLathe(r, h, ribs = 8, depth = 0.12, seg = 24) {
  const prof = [];
  for (let i = 0; i <= 12; i++) {
    const t = i / 12, a = t * Math.PI;
    prof.push([Math.sin(a) * r + 0.0001, -Math.cos(a) * h]);
  }
  const g = lathe(prof, seg);
  return deform(g, (v) => {
    const ang = Math.atan2(v.z, v.x);
    const k = 1 - depth * (0.5 - 0.5 * Math.cos(ang * ribs)) * (1 - Math.pow(Math.abs(v.y) / h, 4));
    v.x *= k; v.z *= k;
  });
}

function pumpkin(b, p, r, ripe, col = '#ff8c1a', stemCol = '#6a7a2a', spots) {
  const c = ripe ? C(col) : C('#8ccf4a');
  const g = ribbedLathe(r, r * 0.78, 9, 0.16, 27);
  b.add(g, (q, n) => {
    const base = c.clone().lerp(c.clone().multiplyScalar(0.72), 0.5 - 0.5 * Math.cos(Math.atan2(q.z - p[2], q.x - p[0]) * 9));
    if (spots && Math.sin(q.x * 31) * Math.sin(q.z * 29) * Math.sin(q.y * 27) > 0.4) return C(spots);
    return base;
  }, { p });
  stem(b, [[p[0], p[1] + r * 0.65, p[2]], [p[0] + 0.02, p[1] + r * 0.95, p[2]], [p[0] + 0.07, p[1] + r * 1.05, p[2] + 0.03]], r * 0.12, r * 0.08, stemCol, 6);
}

function melon(b, p, r, ripe, cA = '#2f8f3a', cB = '#9ce05a', len = 1.25) {
  b.add(sphere(r, 22, 14), (q) => {
    const ang = Math.atan2(q.y - p[1], q.x - p[0]);
    const st = Math.sin(ang * 8 + Math.sin((q.z - p[2]) * 9) * 0.6) > 0.1;
    const a = ripe ? C(cA) : C('#7ccf4a'), bb = ripe ? C(cB) : C('#a8e070');
    return st ? a : bb;
  }, { p, s: [1, 0.85, len] });
}

// ------------------------------------------------------------------ species
const BUILD = {
  carrot(b, st, opt = {}) {
    const rainbow = opt.rainbow;
    if (st === 4) {
      const g = cone(0.11, 0.28, 14, 1);
      b.add(g, (p) => {
        if (rainbow) return new THREE.Color().setHSL(((p.y + 0.3) * 1.6) % 1, 0.85, 0.58);
        return C('#ff8a2a').lerp(C('#ffb05a'), THREE.MathUtils.clamp(p.y * 4 + 0.5, 0, 1) * 0.3);
      }, { p: [0, -0.06, 0], r: [Math.PI, 0, 0] });
      b.add(sphere(0.11, 14, 8), rainbow ? '#ff6ad5' : '#ff9a3a', { p: [0, 0.075, 0], s: [1, 0.45, 1] });
    }
    const n = st === 1 ? 2 : st === 2 ? 4 : 7;
    const h = st === 1 ? 0.14 : st === 2 ? 0.3 : 0.5;
    if (st === 1) { sprout(b, LEAF2, 0.12); return; }
    for (let i = 0; i < n; i++) {
      const yaw = (i / n) * Math.PI * 2 + 0.3;
      const out = 0.12 + (i % 2) * 0.05;
      const top = [Math.sin(yaw) * out, h * (0.85 + (i % 3) * 0.08), Math.cos(yaw) * out];
      stem(b, [[0, 0.06, 0], [top[0] * 0.4, top[1] * 0.55, top[2] * 0.4], top], 0.012, 0.006, '#4f9a30', 5);
      // feathery leaflets along the stem
      for (let k = 0; k < 4; k++) {
        const t = 0.45 + k * 0.17;
        const pt = [top[0] * t, top[1] * t, top[2] * t];
        addLeaf(b, pt, yaw + 1.2, 0.5, 0.08 * (1.2 - k * 0.15), 0.05, LEAF, LEAF2, -0.1);
        addLeaf(b, pt, yaw - 1.2, 0.5, 0.08 * (1.2 - k * 0.15), 0.05, LEAF, LEAF2, -0.1);
      }
      addLeaf(b, top, yaw, 0.9, 0.08, 0.06, LEAF, LEAF2, -0.1);
    }
  },
  radish(b, st) {
    if (st === 1) { sprout(b, LEAF2, 0.1); return; }
    const n = st === 2 ? 3 : 5, L = st === 2 ? 0.2 : 0.32;
    for (let i = 0; i < n; i++) addLeaf(b, [0, 0.08, 0], (i / n) * Math.PI * 2, 0.75, L, L * 0.6, '#3f9a32', '#7ed24a', -0.35, 0, (t) => Math.sin(Math.PI * Math.pow(t, 0.6)));
    if (st >= 3) {
      const ripe = st === 4;
      b.add(sphere(ripe ? 0.13 : 0.08, 16, 12), (p, n) => (ripe ? C('#ff3d6a').lerp(C('#ffffff'), Math.max(0, -n.y) * 0.8) : C('#ff9ab0')), { p: [0, 0.06, 0], s: [1, 0.9, 1] });
      b.add(cone(0.025, 0.12, 6), '#ffffff', { p: [0, -0.08, 0], r: [Math.PI, 0, 0] });
    }
  },
  lettuce(b, st) {
    if (st === 1) { sprout(b, '#9be35a', 0.1); return; }
    const layers = st === 2 ? 1 : st === 3 ? 2 : 3;
    const R = st === 4 ? 1 : st === 3 ? 0.8 : 0.55;
    for (let l = 0; l < layers; l++) {
      const n = 7 - l;
      for (let i = 0; i < n; i++) {
        const yaw = (i / n) * Math.PI * 2 + l * 0.4;
        addLeaf(b, [0, 0.05 + l * 0.04, 0], yaw, 0.35 + l * 0.35, (0.3 - l * 0.06) * R, (0.3 - l * 0.05) * R, l === 2 ? '#bff07a' : '#62c03e', l === 0 ? '#a6ec6a' : '#d8ff9a', 0.25 + l * 0.1, 0, (t) => Math.sin(Math.PI * Math.pow(t, 0.5)) * (1 + 0.15 * Math.sin(t * 30)));
      }
    }
    if (st === 4) b.add(sphere(0.1, 14, 10), '#c8f78a', { p: [0, 0.14, 0] });
  },
  tomato(b, st, opt = {}) {
    if (st === 1) { sprout(b, LEAF2, 0.14); return; }
    const H = st === 2 ? 0.45 : 1.05;
    if (st >= 3) {
      b.add(cyl(0.02, 0.025, 1.3, 6), '#b88a52', { p: [0.08, 0.6, -0.04] }); // wooden stake
      b.add(torus(0.05, 0.008, 4, 8), '#e8d8a0', { p: [0.06, 0.7, -0.03], r: [Math.PI / 2, 0, 0] });
    }
    const pts = [[0, 0, 0], [0.03, H * 0.3, 0.01], [-0.02, H * 0.6, 0.0], [0.02, H, 0.01]];
    stem(b, pts, 0.03, 0.012);
    const r = rng(7);
    const nl = st === 2 ? 4 : 9;
    for (let i = 0; i < nl; i++) {
      const t = 0.2 + (i / nl) * 0.75;
      const y = H * t;
      const yaw = i * 2.4;
      const base = [Math.sin(yaw) * 0.03, y, Math.cos(yaw) * 0.03];
      // compound leaf: main + 2 side leaflets
      addLeaf(b, base, yaw, 0.25, 0.22, 0.12, '#3f9a30', '#79cc44', -0.3);
      addLeaf(b, base, yaw + 0.6, 0.1, 0.14, 0.08, '#3f9a30', '#79cc44', -0.2);
      addLeaf(b, base, yaw - 0.6, 0.1, 0.14, 0.08, '#3f9a30', '#79cc44', -0.2);
    }
    if (st >= 3) {
      const ripe = st === 4;
      const clusters = [[0.14, 0.45, 0.1], [-0.13, 0.62, 0.05], [0.05, 0.8, -0.14], [-0.08, 0.32, -0.1]];
      for (const c of clusters) {
        for (let k = 0; k < 3; k++) {
          const p = [c[0] + (k - 1) * 0.07, c[1] - (k % 2) * 0.06, c[2] + (k % 2) * 0.04];
          tomatoFruit(b, p, 0.065 + r() * 0.02, ripe, opt.color);
        }
      }
    }
  },
  corn(b, st, opt = {}) {
    if (st === 1) { sprout(b, LEAF2, 0.16); return; }
    const gold = opt.gold;
    const H = st === 2 ? 0.55 : st === 3 ? 1.5 : 1.75;
    const stalkC = gold ? '#d8b23a' : '#5e9e34';
    stem(b, [[0, 0, 0], [0.01, H * 0.5, 0], [0, H, 0.01]], 0.04, 0.018, stalkC, 8);
    const nl = st === 2 ? 4 : 9;
    for (let i = 0; i < nl; i++) {
      const y = H * (0.12 + (i / nl) * 0.75);
      addLeaf(b, [0, y, 0], i * 2.2, 0.75 - i * 0.03, 0.5 + (st >= 3 ? 0.25 : 0) - i * 0.02, 0.09, gold ? '#c9a42a' : '#4aa232', gold ? '#ffe680' : '#9ade50', -0.9, 0, (t) => 1 - Math.pow(t, 2));
    }
    if (st >= 3) {
      const ripe = st === 4;
      // tassel
      for (let i = 0; i < 6; i++) {
        const a = (i / 6) * Math.PI * 2;
        stem(b, [[0, H, 0], [Math.cos(a) * 0.06, H + 0.12, Math.sin(a) * 0.06], [Math.cos(a) * 0.12, H + 0.08, Math.sin(a) * 0.12]], 0.006, 0.004, gold ? '#fff0a0' : '#d8c27a', 4);
      }
      // two cobs with husks
      for (const [y, yaw] of [[H * 0.5, 0.6], [H * 0.62, 3.6]]) {
        const base = [Math.sin(yaw) * 0.05, y, Math.cos(yaw) * 0.05];
        const tip = [Math.sin(yaw) * 0.16, y + 0.28, Math.cos(yaw) * 0.16];
        const kernel = gold ? C('#ffd700') : ripe ? C('#ffd23a') : C('#d9e88a');
        b.add(capsule(0.055, 0.2, 4, 10), (p) => (Math.sin(p.y * 160) > 0 ? kernel : kernel.clone().multiplyScalar(0.9)), { m: alignM(base, tip) });
        for (let k = 0; k < 3; k++) {
          addLeaf(b, [base[0], base[1] - 0.02, base[2]], yaw + (k - 1) * 0.7, 1.15, ripe ? 0.2 : 0.3, 0.09, gold ? '#e6c24a' : '#7ab83a', gold ? '#fff0a0' : (ripe ? '#cfe07a' : '#9ede5a'), ripe ? -0.6 : -0.05);
        }
        if (ripe) for (let k = 0; k < 4; k++) stem(b, [tip, [tip[0] + (k - 1.5) * 0.02, tip[1] + 0.06, tip[2] + 0.02], [tip[0] + (k - 1.5) * 0.04, tip[1] + 0.02, tip[2] + 0.05]], 0.004, 0.003, '#a85a2a', 3);
      }
    }
  },
  strawberry(b, st) {
    if (st === 1) { sprout(b, LEAF2, 0.1); return; }
    const n = st === 2 ? 3 : 6;
    for (let i = 0; i < n; i++) {
      const yaw = (i / n) * Math.PI * 2;
      const top = [Math.sin(yaw) * 0.1, 0.22, Math.cos(yaw) * 0.1];
      stem(b, [[0, 0, 0], [top[0] * 0.5, 0.15, top[2] * 0.5], top], 0.01, 0.007);
      for (let k = -1; k <= 1; k++) addLeaf(b, top, yaw + k * 0.9, 0.1, 0.12, 0.1, '#3f9a30', '#7ed24a', -0.15, 0, (t) => Math.sin(Math.PI * Math.pow(t, 0.7)));
    }
    if (st === 3) for (let i = 0; i < 3; i++) {
      const a = i * 2.1;
      const p = [Math.sin(a) * 0.2, 0.12, Math.cos(a) * 0.2];
      for (let k = 0; k < 5; k++) { const pa = (k / 5) * Math.PI * 2; b.add(sphere(0.022, 6, 5), '#ffffff', { p: [p[0] + Math.cos(pa) * 0.025, p[1], p[2] + Math.sin(pa) * 0.025] }); }
      b.add(sphere(0.015, 6, 5), '#ffd23a', { p });
    }
    if (st === 4) for (let i = 0; i < 6; i++) {
      const a = i * 1.1 + 0.3, rr = 0.15 + (i % 2) * 0.08;
      const p = [Math.sin(a) * rr, 0.07, Math.cos(a) * rr];
      b.add(sphere(0.055, 12, 10), (q) => (hash3(Math.round(q.x * 400), Math.round(q.y * 400), Math.round(q.z * 400)) > 0.86 ? C('#ffe680') : C('#ff2f4a')), { p, s: [1, 1.25, 1], r: [Math.PI, 0, 0] });
      b.add(cone(0.045, 0.04, 6), '#3f9a30', { p: [p[0], p[1] + 0.06, p[2]], s: [1, 0.5, 1] });
    }
  },
  pumpkin(b, st, opt = {}) {
    if (st === 1) { sprout(b, LEAF2, 0.12); return; }
    const vineC = opt.vine || '#5a9a30';
    const r = rng(11);
    const nVine = st === 2 ? 2 : 4;
    for (let i = 0; i < nVine; i++) {
      const yaw = i * 1.7 + 0.4;
      const L = st === 2 ? 0.35 : 0.75;
      const pts = [];
      for (let k = 0; k <= 6; k++) { const t = k / 6; pts.push([Math.sin(yaw + Math.sin(t * 5) * 0.3) * L * t, 0.04 + Math.sin(t * 3) * 0.03, Math.cos(yaw + Math.sin(t * 5) * 0.3) * L * t]); }
      stem(b, pts, 0.022, 0.012, vineC);
      for (let k = 2; k <= 6; k += 2) {
        const p = pts[k];
        addLeaf(b, [p[0], 0.05, p[2]], yaw + 1.2 * (k % 4 ? 1 : -1), 0.9, 0.26 + r() * 0.06, 0.32, opt.leaf || '#3f9a30', opt.leaf2 || '#7ed24a', -0.5, 0, (t) => Math.sin(Math.PI * Math.pow(t, 0.55)) * (1 + 0.12 * Math.sin(t * 20)));
      }
    }
    if (st >= 3) pumpkin(b, [0.05, 0.24, 0.05], st === 4 ? 0.3 : 0.2, st === 4, opt.color, opt.stem, opt.spots);
  },
  eggplant(b, st) {
    if (st === 1) { sprout(b, LEAF2, 0.14); return; }
    const H = st === 2 ? 0.35 : 0.7;
    stem(b, [[0, 0, 0], [0.02, H * 0.5, 0], [0, H, 0]], 0.03, 0.015, '#5a6a3a');
    const nl = st === 2 ? 4 : 8;
    for (let i = 0; i < nl; i++) addLeaf(b, [0, H * (0.3 + (i / nl) * 0.65), 0], i * 2.3, 0.3, 0.26, 0.17, '#3a8a3a', '#6abf4a', -0.35);
    if (st >= 3) for (let i = 0; i < 3; i++) {
      const a = i * 2.1 + 0.5;
      const top = [Math.sin(a) * 0.12, H * 0.6, Math.cos(a) * 0.12];
      const bot = [Math.sin(a) * 0.2, H * 0.6 - (st === 4 ? 0.3 : 0.18), Math.cos(a) * 0.2];
      b.add(capsule(st === 4 ? 0.075 : 0.05, dist(top, bot), 6, 12), (p) => C(st === 4 ? '#6a2fa8' : '#b07ad8').lerp(C('#ffffff'), 0.05), { m: alignM(top, bot) });
      b.add(cone(0.06, 0.08, 6), '#4a7a2a', { p: [top[0], top[1] + 0.03, top[2]], r: [Math.PI, 0, 0] });
    }
  },
  chili(b, st) {
    if (st === 1) { sprout(b, LEAF2, 0.12); return; }
    const H = st === 2 ? 0.3 : 0.6;
    const r = rng(5);
    for (let k = 0; k < 3; k++) {
      const yaw = k * 2.1;
      stem(b, [[0, 0, 0], [Math.sin(yaw) * 0.08, H * 0.5, Math.cos(yaw) * 0.08], [Math.sin(yaw) * 0.12, H, Math.cos(yaw) * 0.12]], 0.018, 0.01);
    }
    const nl = st === 2 ? 6 : 14;
    for (let i = 0; i < nl; i++) addLeaf(b, [Math.sin(i) * 0.08, H * (0.35 + r() * 0.6), Math.cos(i) * 0.08], i * 1.9, 0.2, 0.14, 0.07, '#3a9a32', '#7ad24a', -0.2);
    if (st >= 3) for (let i = 0; i < 9; i++) {
      const a = i * 0.7;
      const top = [Math.sin(a) * (0.12 + r() * 0.06), H * (0.45 + r() * 0.45), Math.cos(a) * (0.12 + r() * 0.06)];
      const bot = [top[0] * 1.15, top[1] - 0.13, top[2] * 1.15];
      const g = cone(0.022, 0.14, 8);
      b.add(g, st === 4 ? (i % 4 === 0 ? '#ff8a1a' : '#ff2a1a') : '#5fbf3a', { m: alignM(bot, top) });
      b.add(sphere(0.022, 6, 5), '#4a7a2a', { p: top });
    }
  },
  watermelon(b, st) {
    if (st === 1) { sprout(b, LEAF2, 0.12); return; }
    BUILD.pumpkin(b, 2, { leaf: '#3a9a3a', leaf2: '#8ade5a' });
    if (st >= 3) melon(b, [0, 0.2, 0.05], st === 4 ? 0.26 : 0.17, st === 4);
  },
  sunflower(b, st) {
    if (st === 1) { sprout(b, LEAF2, 0.15); return; }
    const H = st === 2 ? 0.5 : st === 3 ? 1.4 : 1.7;
    stem(b, [[0, 0, 0], [0.02, H * 0.5, 0], [0, H, 0.05]], 0.035, 0.025, '#5a9a2a', 8);
    const nl = st === 2 ? 4 : 8;
    for (let i = 0; i < nl; i++) addLeaf(b, [0, H * (0.15 + (i / nl) * 0.7), 0], i * 2.5, 0.25, 0.3, 0.24, '#3a8a2a', '#7ac83a', -0.45);
    if (st >= 3) {
      const ripe = st === 4;
      const fc = [0, H + 0.02, 0.12];
      const m = new THREE.Matrix4().makeRotationX(-0.35);
      const head = new THREE.Group();
      b.add(sphere(ripe ? 0.17 : 0.1, 20, 12), (p, n) => (ripe ? C('#5a3218').lerp(C('#8a5a28'), Math.max(0, n.z) * 0.6) : C('#6a8a3a')), { p: fc, s: [1, 1, 0.38], r: [-0.35, 0, 0] });
      if (ripe) for (let ring = 0; ring < 2; ring++) for (let i = 0; i < 16; i++) {
        const a = (i / 16) * Math.PI * 2 + ring * 0.2;
        const r0 = 0.15, r1 = 0.31 - ring * 0.03;
        const p0 = new THREE.Vector3(Math.cos(a) * r0, Math.sin(a) * r0, -0.02 - ring * 0.02).applyMatrix4(m).add(new THREE.Vector3(...fc));
        const p1 = new THREE.Vector3(Math.cos(a) * r1, Math.sin(a) * r1, 0.02 - ring * 0.03).applyMatrix4(m).add(new THREE.Vector3(...fc));
        b.add(capsule(0.04, dist(p0.toArray(), p1.toArray()) - 0.04, 2, 6), ring ? '#ffb81f' : '#ffd52a', { m: alignM(p0.toArray(), p1.toArray(), 1, 0.25, [0, 0, 1]) });
      }
      else for (let i = 0; i < 8; i++) { const a = (i / 8) * Math.PI * 2; b.add(cone(0.04, 0.12, 4), '#7ab83a', { p: [fc[0] + Math.cos(a) * 0.09, fc[1] + Math.sin(a) * 0.09, fc[2] + 0.01], r: [0, 0, a - Math.PI / 2] }); }
    }
  },
  pineapple(b, st) {
    if (st === 1) { sprout(b, '#7ab84a', 0.12); return; }
    const n = st === 2 ? 7 : 14;
    for (let i = 0; i < n; i++) addLeaf(b, [0, 0.05, 0], (i / n) * Math.PI * 2 + i * 0.3, 0.55 + (i % 3) * 0.15, st === 2 ? 0.3 : 0.5, 0.07, '#4a8a4a', '#9ac86a', -0.4, 0, (t) => 1 - t);
    if (st >= 3) {
      const ripe = st === 4;
      const p = [0, 0.32, 0];
      b.add(sphere(0.14, 18, 14), (q) => {
        const d = Math.sin(q.y * 90 + Math.atan2(q.z, q.x) * 7) * Math.sin(q.y * 90 - Math.atan2(q.z, q.x) * 7);
        const base = ripe ? C('#f2b62a') : C('#9ab84a');
        return d > 0.3 ? base.clone().multiplyScalar(0.72) : base;
      }, { p, s: [1, 1.4, 1] });
      for (let i = 0; i < 9; i++) addLeaf(b, [0, 0.5, 0], (i / 9) * Math.PI * 2, 1.2 - (i % 2) * 0.2, 0.18, 0.05, '#3a7a3a', '#8ac85a', -0.1, 0, (t) => 1 - t);
    }
  },
  goldcorn(b, st) { BUILD.corn(b, st, { gold: true }); },
  rainbowcarrot(b, st) { BUILD.carrot(b, st, { rainbow: true }); },
  moonpumpkin(b, st) { BUILD.pumpkin(b, st, { color: '#7a5aff', stem: '#c8c8e8', vine: '#8a9ac8', leaf: '#4a5a9a', leaf2: '#9ab0ff', spots: '#fff27a' }); },
  crystalmelon(b, st) {
    if (st === 1) { sprout(b, '#8af0ff', 0.12); return; }
    BUILD.pumpkin(b, 2, { leaf: '#3a8a9a', leaf2: '#8af0ff', vine: '#5ab0c0' });
    if (st >= 3) {
      const ripe = st === 4;
      const p = [0, 0.24, 0.04];
      b.add(ico(ripe ? 0.26 : 0.16, 1), (q, n) => C(ripe ? '#5ff3ff' : '#9adfe8').lerp(C('#ffffff'), Math.max(0, n.y) * 0.5), { p, s: [1, 0.9, 1.2] }, {}, { flat: true });
      if (ripe) for (let i = 0; i < 5; i++) {
        const a = i * 1.25;
        b.add(cone(0.04, 0.2, 5), '#c8ffff', { p: [Math.cos(a) * 0.2, 0.42, Math.sin(a) * 0.2 + 0.04], r: [Math.sin(a) * 0.5, 0, -Math.cos(a) * 0.5] }, {}, { flat: true });
      }
    }
  },
};

const cache = new Map();
/** Geometry for crop `id` at growth stage 0..4 */
export function cropGeometry(id, stage) {
  const key = id + ':' + stage;
  if (cache.has(key)) return cache.get(key);
  const b = new Builder();
  mound(b, stage === 0 ? 0.24 : 0.3);
  if (stage === 0) seeds(b);
  else (BUILD[id] || BUILD.carrot)(b, stage);
  const g = b.build();
  cache.set(key, g);
  return g;
}

/** Remains after crows ate the crop. */
export function eatenGeometry() {
  if (cache.has('eaten')) return cache.get('eaten');
  const b = new Builder();
  mound(b, 0.3);
  for (let i = 0; i < 4; i++) {
    const a = i * 1.6;
    stem(b, [[0, 0, 0], [Math.sin(a) * 0.05, 0.08, Math.cos(a) * 0.05], [Math.sin(a) * 0.12, 0.1, Math.cos(a) * 0.12]], 0.015, 0.01, '#8a7a3a', 5);
  }
  for (let i = 0; i < 3; i++) b.add(sphere(0.03, 6, 5), '#6a5a3a', { p: [Math.sin(i * 2) * 0.15, 0.02, Math.cos(i * 2) * 0.15], s: [1, 0.4, 1] });
  const g = b.build();
  cache.set('eaten', g);
  return g;
}
