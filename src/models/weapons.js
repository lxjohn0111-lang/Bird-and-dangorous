// Procedural weapon, gadget, tool and defense models built from descriptors.
// Guns: barrel points -Z, origin at the pistol grip (right-hand anchor).
import * as THREE from 'three';
import { Builder, sphere, cyl, cone, capsule, torus, lathe, tube, rbox, box, alignM, dist, ico } from './geo.js';
import { MAT, toon } from '../core/materials.js';

const C = (h) => new THREE.Color(h);
const dk = (h, k = 0.7) => C(h).multiplyScalar(k);
const lt = (h, k = 1.25) => { const c = C(h).multiplyScalar(k); c.r = Math.min(1, c.r); c.g = Math.min(1, c.g); c.b = Math.min(1, c.b); return c; };
const RX = Math.PI / 2;
function mk(geo, mat) { const m = new THREE.Mesh(geo, mat || MAT.toon); m.castShadow = true; return m; }

// barrel along -Z from z0 to z1 (z1 < z0)
function barrel(b, x, y, z0, z1, r, col, seg = 12) { b.add(cyl(r, r, Math.abs(z1 - z0), seg), col, { p: [x, y, (z0 + z1) / 2], r: [RX, 0, 0] }); }
function grip(b, col, tilt = 0.25, h = 0.13, z = 0.02) { b.add(rbox(0.045, h, 0.06, 0.015), col, { p: [0, -h / 2 + 0.01, z], r: [tilt, 0, 0] }); }
function trigger(b, col = '#2a2a2a', z = -0.04) {
  b.add(torus(0.025, 0.006, 4, 10, Math.PI), col, { p: [0, -0.02, z], r: [0, RX, 0] });
  b.add(capsule(0.005, 0.02, 2, 4), col, { p: [0, -0.02, z], r: [0.4, 0, 0] });
}
function ironSight(b, col, z0, z1, y) {
  b.add(rbox(0.012, 0.025, 0.012, 0.003), col, { p: [0, y + 0.012, z1] });
  b.add(rbox(0.03, 0.02, 0.012, 0.003), col, { p: [0, y + 0.01, z0] });
}
function scope(b, y, z0, z1, r, col, lens = '#7ad0ff') {
  const L = Math.abs(z1 - z0);
  b.add(cyl(r, r, L, 14), col, { p: [0, y, (z0 + z1) / 2], r: [RX, 0, 0] });
  b.add(cyl(r * 1.35, r, L * 0.18, 14), col, { p: [0, y, z1 + L * 0.06], r: [RX, 0, 0] });
  b.add(cyl(r * 1.25, r, L * 0.15, 14), col, { p: [0, y, z0 - L * 0.05], r: [RX, 0, 0] });
  b.add(cyl(r * 1.15, r * 1.15, 0.005, 14), lens, { p: [0, y, z1 - 0.005], r: [RX, 0, 0] });
  b.add(cyl(r * 0.9, r * 0.9, 0.005, 14), '#3a5a7a', { p: [0, y, z0 + 0.003], r: [RX, 0, 0] });
  for (const z of [z0 - L * 0.25, z1 + L * 0.25]) b.add(rbox(0.025, 0.035, 0.025, 0.005), '#2a2a2a', { p: [0, y - r - 0.012, (z0 + z1) / 2 + (z - (z0 + z1) / 2) * 0.5] });
  b.add(cyl(r * 0.45, r * 0.45, 0.03, 10), col, { p: [0, y + r + 0.01, (z0 + z1) / 2] });
}
function redDot(b, y, z, col) {
  b.add(rbox(0.04, 0.035, 0.06, 0.008), col, { p: [0, y + 0.018, z] });
  b.add(cyl(0.017, 0.017, 0.062, 12), '#ff5a5a', { p: [0, y + 0.03, z], r: [RX, 0, 0] });
}
function mag(b, type, col, z, y = -0.03, size = 1) {
  if (type === 'none') return;
  if (type === 'drum') { b.add(cyl(0.08 * size, 0.08 * size, 0.06, 16), col, { p: [0, y - 0.07 * size, z], r: [0, 0, RX] }); b.add(cyl(0.03, 0.03, 0.065, 8), dk(col, 0.6), { p: [0, y - 0.07 * size, z], r: [0, 0, RX] }); return; }
  if (type === 'curved') { const pts = []; for (let i = 0; i <= 6; i++) { const t = i / 6; pts.push([0, y - t * 0.14 * size, z + Math.sin(t * 1.1) * 0.06 * size]); } b.add(tube(pts, 0.022, 4, true), col, { s: [1.1, 1, 1.8] }); return; }
  if (type === 'cob') { b.add(capsule(0.035, 0.15, 4, 10), (p) => (Math.sin(p.y * 160) > 0 ? C('#ffd23a') : C('#e8b82a')), { p: [0, y - 0.09, z], r: [0.15, 0, 0] }); return; }
  if (type === 'belt') { b.add(rbox(0.09, 0.1, 0.12, 0.015), col, { p: [0.03, y - 0.06, z] }); for (let i = 0; i < 5; i++) b.add(cyl(0.007, 0.007, 0.04, 6), '#e8c040', { p: [0.08 + i * 0.008, y - 0.0 - i * 0.012, z - 0.03 + i * 0.012], r: [RX, 0, 0] }); return; }
  if (type === 'long') { b.add(rbox(0.032, 0.2 * size, 0.045, 0.008), col, { p: [0, y - 0.1 * size, z], r: [0.2, 0, 0] }); return; }
  b.add(rbox(0.032, 0.11 * size, 0.055, 0.008), col, { p: [0, y - 0.055 * size, z], r: [0.12, 0, 0] });
}
function stock(b, type, col, wood, z, y = 0) {
  if (type === 'wood') { b.add(rbox(0.045, 0.075, 0.22, 0.02), wood || '#8a5a35', { p: [0, y - 0.01, z + 0.11], r: [-0.08, 0, 0] }); b.add(rbox(0.05, 0.11, 0.06, 0.02), wood || '#8a5a35', { p: [0, y - 0.03, z + 0.22] }); }
  else if (type === 'tac') { b.add(rbox(0.04, 0.06, 0.18, 0.012), col, { p: [0, y, z + 0.09] }); b.add(rbox(0.045, 0.1, 0.05, 0.015), col, { p: [0, y - 0.02, z + 0.18] }); b.add(rbox(0.05, 0.11, 0.015, 0.006), '#2a2a2a', { p: [0, y - 0.02, z + 0.21] }); }
  else if (type === 'wire') { b.add(capsule(0.006, 0.16, 2, 4), col, { p: [0.015, y, z + 0.08], r: [RX, 0, 0] }); b.add(capsule(0.006, 0.16, 2, 4), col, { p: [-0.015, y, z + 0.08], r: [RX, 0, 0] }); b.add(rbox(0.04, 0.07, 0.015, 0.006), col, { p: [0, y - 0.01, z + 0.16] }); }
  else if (type === 'skel') { b.add(torus(0.06, 0.012, 4, 10), col, { p: [0, y - 0.02, z + 0.1], r: [0, RX, 0], s: [1, 0.7, 1.6] }); b.add(rbox(0.04, 0.1, 0.02, 0.008), col, { p: [0, y - 0.02, z + 0.2] }); }
}

/** Build a gun from its descriptor. Returns {group, muzzle:Vector3, spinner}. */
export function buildGun(item) {
  const m = item.m || {};
  const b = new Builder();
  const body = m.body || '#3b3f46', acc = m.acc || '#2a2d33', woodC = m.wood || m.grip || '#8a5a35';
  let muzzle = new THREE.Vector3(0, 0.03, -0.3);
  let spinner = null;
  const glowParts = [];
  const t = m.t;
  const long = m.long ? 1.3 : 1;
  if (t === 'pistol') {
    const big = m.big ? 1.2 : 1;
    b.add(rbox(0.045 * big, 0.07 * big, 0.22 * big, 0.012), body, { p: [0, 0.035, -0.06] });
    b.add(rbox(0.05 * big, 0.04, 0.2 * big, 0.01), lt(body, 1.15), { p: [0, 0.075 * big, -0.06] }); // slide
    for (let i = 0; i < 5; i++) b.add(box(0.052 * big, 0.03, 0.005), dk(body), { p: [0, 0.078 * big, 0.0 + i * 0.008] });
    barrel(b, 0, 0.065 * big, -0.17 * big, -0.2 * big, 0.012, '#1a1a1a', 8);
    grip(b, m.grip || acc, 0.22, 0.13 * big, 0.02);
    trigger(b);
    mag(b, m.mag === 'long' ? 'long' : 'none', acc, 0.035, -0.11);
    ironSight(b, '#1a1a1a', 0.03, -0.16 * big, 0.095 * big);
    b.add(rbox(0.05, 0.02, 0.05, 0.008), acc, { p: [0, -0.005, -0.02] });
    muzzle.set(0, 0.065 * big, -0.21 * big);
  } else if (t === 'revolver') {
    const L = m.long ? 0.26 : 0.18;
    b.add(rbox(0.04, 0.06, 0.12, 0.012), body, { p: [0, 0.04, -0.02] });
    b.add(cyl(0.042, 0.042, 0.07, 6), lt(body, 1.1), { p: [0, 0.042, -0.06], r: [RX, 0, 0] }); // cylinder
    for (let i = 0; i < 6; i++) { const a = i / 6 * Math.PI * 2; b.add(cyl(0.008, 0.008, 0.072, 6), dk(body, 0.5), { p: [Math.cos(a) * 0.026, 0.042 + Math.sin(a) * 0.026, -0.06], r: [RX, 0, 0] }); }
    barrel(b, 0, 0.055, -0.08, -0.08 - L, 0.016, body, 10);
    b.add(rbox(0.012, 0.02, L, 0.004), body, { p: [0, 0.075, -0.08 - L / 2] }); // rib
    b.add(rbox(0.008, 0.02, 0.012, 0.003), '#1a1a1a', { p: [0, 0.09, -0.07 - L] });
    b.add(rbox(0.015, 0.035, 0.02, 0.004), dk(body), { p: [0, 0.085, 0.04], r: [-0.6, 0, 0] }); // hammer
    b.add(rbox(0.046, 0.13, 0.055, 0.02), woodC, { p: [0, -0.05, 0.035], r: [0.35, 0, 0] });
    b.add(cyl(0.006, 0.006, 0.05, 6), m.acc || '#c8a040', { p: [0, -0.05, 0.035], r: [0, 0, RX] });
    trigger(b, '#1a1a1a', -0.01);
    muzzle.set(0, 0.055, -0.09 - L);
  } else if (t === 'smg') {
    b.add(rbox(0.05, 0.08, 0.26, 0.012), body, { p: [0, 0.04, -0.08] });
    b.add(rbox(0.054, 0.03, 0.2, 0.01), lt(body, 1.12), { p: [0, 0.09, -0.08] });
    barrel(b, 0, 0.05, -0.21, -0.3, 0.015, '#1a1a1a', 10);
    b.add(cyl(0.022, 0.022, 0.06, 10), acc, { p: [0, 0.05, -0.23], r: [RX, 0, 0] });
    grip(b, acc, 0.25, 0.12, 0.03);
    trigger(b, '#1a1a1a', -0.01);
    mag(b, m.mag || 'box', acc, -0.09, -0.0);
    stock(b, m.stock || 'wire', acc, m.wood, 0.05, 0.05);
    if (m.sight === 'dot') redDot(b, 0.1, -0.06, acc); else ironSight(b, '#1a1a1a', 0.02, -0.18, 0.105);
    if (m.wood) b.add(rbox(0.055, 0.05, 0.1, 0.015), m.wood, { p: [0, 0.03, -0.17] });
    muzzle.set(0, 0.05, -0.31);
  } else if (t === 'rifle' || t === 'bullpup') {
    const L = long;
    const bp = t === 'bullpup';
    const rz = bp ? 0.05 : -0.08;
    b.add(rbox(0.05, 0.085, 0.3, 0.012), body, { p: [0, 0.04, rz] });
    b.add(rbox(0.054, 0.035, 0.28, 0.01), lt(body, 1.1), { p: [0, 0.095, rz] });
    // handguard
    const hz0 = rz - 0.15, hz1 = hz0 - 0.22 * L;
    b.add(rbox(0.058, 0.065, Math.abs(hz1 - hz0), 0.015), m.wood || acc, { p: [0, 0.045, (hz0 + hz1) / 2] });
    if (m.rails) for (let i = 0; i < 6; i++) b.add(box(0.06, 0.012, 0.012), '#1a1a1a', { p: [0, 0.082, hz0 - 0.02 - i * 0.035] });
    barrel(b, 0, 0.05, hz1, hz1 - 0.14 * L, 0.014, '#1a1a1a', 10);
    b.add(cyl(0.02, 0.016, 0.05, 8), '#1a1a1a', { p: [0, 0.05, hz1 - 0.14 * L - 0.02], r: [RX, 0, 0] }); // flash hider
    b.add(rbox(0.012, 0.06, 0.012, 0.003), '#1a1a1a', { p: [0, 0.09, hz1 - 0.02] }); // front post
    grip(b, acc, 0.3, 0.12, bp ? -0.07 : 0.03);
    trigger(b, '#1a1a1a', bp ? -0.1 : -0.01);
    mag(b, m.mag || 'curved', acc, bp ? 0.12 : -0.1, 0.0);
    if (!bp) stock(b, m.stock || 'wood', acc, m.wood, 0.07, 0.04);
    else b.add(rbox(0.05, 0.12, 0.06, 0.015), body, { p: [0, 0.02, 0.22] });
    if (m.sight === 'dot') redDot(b, 0.112, rz, acc);
    else if (m.sight === 'holo') { b.add(rbox(0.05, 0.05, 0.06, 0.008), acc, { p: [0, 0.135, rz] }); b.add(rbox(0.04, 0.035, 0.004, 0.003), '#9ae8ff', { p: [0, 0.14, rz] }); }
    else if (m.sight === 'scope') scope(b, 0.14, rz + 0.08, rz - 0.12, 0.025, '#1f2228');
    else { b.add(rbox(0.035, 0.03, 0.03, 0.006), body, { p: [0, 0.125, rz + 0.08] }); }
    muzzle.set(0, 0.05, hz1 - 0.14 * L - 0.04);
  } else if (t === 'lever') {
    b.add(rbox(0.045, 0.07, 0.16, 0.012), body, { p: [0, 0.035, -0.04] });
    barrel(b, 0, 0.055, -0.12, -0.62, 0.014, '#2a2a2a', 10);
    barrel(b, 0, 0.03, -0.12, -0.5, 0.011, '#3a3a3a', 8); // tube mag
    b.add(rbox(0.05, 0.05, 0.26, 0.015), woodC, { p: [0, 0.03, -0.25] });
    b.add(rbox(0.048, 0.085, 0.28, 0.02), woodC, { p: [0, -0.01, 0.15], r: [-0.12, 0, 0] });
    b.add(torus(0.035, 0.008, 4, 12, Math.PI * 1.3), '#2a2a2a', { p: [0, -0.03, 0.0], r: [0, RX, -0.5] });
    trigger(b, '#1a1a1a', -0.02);
    if (m.sight === 'scope') scope(b, 0.11, 0.02, -0.2, 0.024, '#1f2228');
    else ironSight(b, '#1a1a1a', -0.05, -0.6, 0.075);
    muzzle.set(0, 0.055, -0.63);
  } else if (t === 'sniper') {
    const L = long;
    b.add(rbox(0.055, 0.085, 0.3, 0.012), body, { p: [0, 0.04, -0.05] });
    b.add(rbox(0.06, 0.06, 0.34 * L, 0.02), m.wood || acc, { p: [0, 0.025, -0.33 * L] });
    barrel(b, 0, 0.055, -0.2, -0.2 - 0.55 * L, 0.016, '#1a1a1a', 10);
    if (m.muzzle === 'brake') { b.add(rbox(0.05, 0.04, 0.08, 0.008), '#2a2a2a', { p: [0, 0.055, -0.24 - 0.55 * L] }); for (const s of [-1, 1]) b.add(box(0.01, 0.025, 0.05), '#111', { p: [s * 0.026, 0.055, -0.24 - 0.55 * L] }); }
    b.add(cyl(0.012, 0.012, 0.05, 6), '#2a2a2a', { p: [0.04, 0.07, 0.03], r: [0, 0, RX] }); // bolt handle
    b.add(sphere(0.017, 8, 6), '#2a2a2a', { p: [0.065, 0.07, 0.03] });
    grip(b, acc, 0.35, 0.12, 0.06);
    trigger(b, '#1a1a1a', 0.02);
    mag(b, 'box', acc, -0.07, 0.0, 0.7);
    stock(b, m.stock || 'wood', acc, m.wood, 0.1, 0.04);
    if (m.sight === 'twinscope') { b.add(rbox(0.13, 0.02, 0.03, 0.005), '#2a2a2a', { p: [0, 0.12, -0.05] }); for (const s of [-1, 1]) { b.add(cyl(0.028, 0.028, 0.32, 12), '#1f2228', { p: [s * 0.04, 0.15, -0.05], r: [RX, 0, 0] }); b.add(cyl(0.028, 0.028, 0.004, 12), m.acc || '#7ad0ff', { p: [s * 0.04, 0.15, -0.21], r: [RX, 0, 0] }); } }
    else scope(b, 0.15, 0.12, -0.24, 0.032, '#1f2228');
    if (m.bipod) for (const s of [-1, 1]) b.add(capsule(0.008, 0.2, 2, 5), '#2a2a2a', { m: alignM([0, 0.02, -0.5 * L], [s * 0.08, -0.15, -0.55 * L]) });
    muzzle.set(0, 0.055, -0.26 - 0.55 * L);
  } else if (t === 'shotgun') {
    const nb = m.barrels || 1, short = m.short;
    const BL = short ? 0.28 : 0.5;
    b.add(rbox(0.055, 0.08, 0.18, 0.015), body, { p: [0, 0.04, -0.03] });
    if (nb === 1) { barrel(b, 0, 0.065, -0.12, -0.12 - BL, 0.02, '#2a2a2a', 12); barrel(b, 0, 0.03, -0.12, -0.12 - BL * 0.8, 0.017, dk(body), 10); }
    else if (nb === 2) for (const s of [-1, 1]) barrel(b, s * 0.021, 0.055, -0.12, -0.12 - BL, 0.02, '#2a2a2a', 12);
    else for (const sx of [-1, 1]) for (const sy of [-1, 1]) barrel(b, sx * 0.021, 0.055 + sy * 0.021, -0.12, -0.12 - BL, 0.02, '#2a2a2a', 12);
    if (m.pump) b.add(rbox(0.06, 0.055, 0.14, 0.02), m.wood || acc, { p: [0, 0.03, -0.32] });
    else b.add(rbox(0.06, 0.05, 0.2, 0.02), m.wood || acc, { p: [0, 0.025, -0.25] });
    if (m.wood && !m.stock) { b.add(rbox(0.05, 0.08, 0.3, 0.02), m.wood, { p: [0, -0.0, 0.17], r: [-0.12, 0, 0] }); b.add(rbox(0.05, 0.1, 0.05, 0.02), dk(m.wood, 0.7), { p: [0, -0.02, 0.32] }); }
    else { grip(b, acc, 0.3, 0.12, 0.04); stock(b, m.stock || 'tac', acc, null, 0.06, 0.04); }
    if (m.mag) mag(b, m.mag, acc, -0.07, 0.0);
    trigger(b, '#1a1a1a', 0.0);
    b.add(sphere(0.008, 6, 4), '#e8e8e8', { p: [0, 0.09, -0.11 - BL] });
    muzzle.set(0, 0.06, -0.14 - BL);
  } else if (t === 'lmg') {
    const tw = m.twin;
    for (const s of (tw ? [-1, 1] : [0])) {
      const x = s * 0.06;
      b.add(rbox(0.06, 0.1, 0.36, 0.015), body, { p: [x, 0.045, -0.08] });
      barrel(b, x, 0.05, -0.26, -0.7, 0.02, '#1a1a1a', 10);
      b.add(cyl(0.035, 0.035, 0.24, 12), m.heavy ? '#2a2a2a' : acc, { p: [x, 0.05, -0.38], r: [RX, 0, 0] });
      for (let i = 0; i < 6; i++) b.add(cyl(0.006, 0.006, 0.072, 4), '#111', { p: [x, 0.05, -0.29 - i * 0.035], r: [0, 0, RX] });
      b.add(rbox(0.066, 0.03, 0.14, 0.01), lt(body, 1.15), { p: [x, 0.11, -0.02] });
    }
    b.add(capsule(0.012, 0.12, 2, 6), '#2a2a2a', { p: [0, 0.14, -0.15], r: [RX, 0, 0] }); // carry handle
    grip(b, acc, 0.3, 0.12, 0.05);
    trigger(b, '#1a1a1a', 0.0);
    mag(b, m.mag || 'belt', acc, -0.12, 0.0);
    stock(b, 'tac', acc, null, 0.1, 0.04);
    if (m.bipod) for (const s of [-1, 1]) b.add(capsule(0.01, 0.2, 2, 5), '#2a2a2a', { m: alignM([0, 0.02, -0.6], [s * 0.08, -0.14, -0.64]) });
    muzzle.set(0, 0.05, -0.72);
  } else if (t === 'minigun') {
    const k = m.big ? 1.2 : 1;
    b.add(rbox(0.12 * k, 0.14 * k, 0.24, 0.03), body, { p: [0, 0.04, 0.02] });
    b.add(cyl(0.07 * k, 0.07 * k, 0.12, 14), acc, { p: [0.09 * k, 0.02, 0.02], r: [0, 0, RX] }); // motor
    b.add(rbox(0.1, 0.16, 0.18, 0.02), m.acc || '#5d6b3a', { p: [-0.11 * k, -0.04, 0.05] }); // ammo box
    b.add(capsule(0.012, 0.2, 2, 6), '#2a2a2a', { p: [0, 0.16 * k, 0.0], r: [RX, 0, 0] }); // handle
    b.add(cyl(0.012, 0.012, 0.18, 6), '#2a2a2a', { p: [0, 0.12 * k, 0.1] });
    grip(b, '#2a2a2a', 0.2, 0.12, 0.1);
    trigger(b, '#1a1a1a', 0.05);
    // spinning barrel cluster
    const sb = new Builder();
    for (let i = 0; i < 6; i++) { const a = i / 6 * Math.PI * 2; sb.add(cyl(0.013 * k, 0.013 * k, 0.6, 8), '#2a2a2a', { p: [Math.cos(a) * 0.04 * k, Math.sin(a) * 0.04 * k, -0.3], r: [RX, 0, 0] }); }
    for (const z of [-0.05, -0.32, -0.58]) sb.add(cyl(0.06 * k, 0.06 * k, 0.025, 14), dk(body, 0.8), { p: [0, 0, z], r: [RX, 0, 0] });
    sb.add(cyl(0.015, 0.015, 0.62, 6), '#555', { p: [0, 0, -0.3], r: [RX, 0, 0] });
    spinner = mk(sb.build());
    spinner.position.set(0, 0.04, -0.1);
    muzzle.set(0, 0.04, -0.72);
  } else if (t === 'launcher') {
    const st = m.style;
    if (st === 'rpg' || st === 'bazooka') {
      const R = st === 'bazooka' ? 0.07 : 0.05, L = st === 'bazooka' ? 1.0 : 0.85;
      b.add(cyl(R, R, L, 16), body, { p: [0, 0.07, -0.2], r: [RX, 0, 0] });
      b.add(cyl(R * 1.25, R, 0.12, 16), dk(body, 0.8), { p: [0, 0.07, 0.25], r: [RX, 0, 0] });
      b.add(rbox(0.06, 0.12, 0.2, 0.02), m.acc || '#8a5a35', { p: [0, 0.0, -0.15] });
      grip(b, '#2a2a2a', 0.2, 0.12, 0.0);
      b.add(rbox(0.04, 0.1, 0.04, 0.01), '#2a2a2a', { p: [0, -0.02, -0.3] });
      if (st === 'rpg') { b.add(cone(0.075, 0.22, 12), '#5d6b3a', { p: [0, 0.07, -0.72], r: [-RX, 0, 0] }); b.add(cyl(0.04, 0.05, 0.08, 10), '#8a7a4a', { p: [0, 0.07, -0.6], r: [RX, 0, 0] }); }
      else b.add(torus(R, 0.01, 6, 16), '#e8c040', { p: [0, 0.07, -0.7] });
      b.add(rbox(0.03, 0.06, 0.05, 0.008), '#2a2a2a', { p: [0.05, 0.15, -0.1] });
      muzzle.set(0, 0.07, st === 'rpg' ? -0.85 : -0.72);
    } else if (st === 'gl' || st === 'drumgl') {
      barrel(b, 0, 0.06, -0.05, -0.38, 0.04, body, 14);
      b.add(rbox(0.06, 0.08, 0.18, 0.015), acc, { p: [0, 0.03, 0.03] });
      if (st === 'drumgl') { b.add(cyl(0.1, 0.1, 0.14, 12), lt(body, 1.1), { p: [0, 0.05, -0.08], r: [RX, 0, 0] }); for (let i = 0; i < 6; i++) { const a = i / 6 * Math.PI * 2; b.add(cyl(0.022, 0.022, 0.145, 8), dk(body, 0.5), { p: [Math.cos(a) * 0.065, 0.05 + Math.sin(a) * 0.065, -0.08], r: [RX, 0, 0] }); } }
      grip(b, acc, 0.25, 0.12, 0.04);
      trigger(b, '#1a1a1a', 0.0);
      stock(b, 'tac', acc, null, 0.1, 0.03);
      b.add(rbox(0.05, 0.05, 0.1, 0.015), acc, { p: [0, 0.0, -0.26] });
      muzzle.set(0, 0.06, -0.4);
    } else if (st === 'quad') {
      for (const sx of [-1, 1]) for (const sy of [-1, 1]) { b.add(cyl(0.04, 0.04, 0.7, 12), body, { p: [sx * 0.045, 0.08 + sy * 0.045, -0.2], r: [RX, 0, 0] }); b.add(cyl(0.03, 0.03, 0.71, 10), '#1a1a1a', { p: [sx * 0.045, 0.08 + sy * 0.045, -0.2], r: [RX, 0, 0] }); }
      b.add(rbox(0.2, 0.2, 0.08, 0.02), acc, { p: [0, 0.08, -0.55] });
      b.add(rbox(0.2, 0.2, 0.08, 0.02), acc, { p: [0, 0.08, 0.12] });
      grip(b, '#2a2a2a', 0.2, 0.12, 0.0);
      b.add(rbox(0.05, 0.04, 0.08, 0.01), m.acc || '#ff3a2a', { p: [0, 0.2, -0.2] });
      muzzle.set(0, 0.08, -0.58);
    } else if (st === 'veg') {
      b.add(sphere(0.12, 16, 12), body, { p: [0, 0.08, -0.05], s: [1, 1, 1.3] });
      barrel(b, 0, 0.08, -0.15, -0.42, 0.045, acc, 12);
      b.add(torus(0.05, 0.012, 6, 14), lt(acc, 1.2), { p: [0, 0.08, -0.42] });
      for (let i = 0; i < 5; i++) b.add(cone(0.025, 0.08, 4), acc, { p: [Math.cos(i * 1.25) * 0.05, 0.2, -0.05 + Math.sin(i * 1.25) * 0.05], r: [Math.sin(i * 1.25) * 0.5, 0, -Math.cos(i * 1.25) * 0.5] });
      grip(b, '#5a3a20', 0.25, 0.12, 0.04);
      trigger(b, '#1a1a1a', 0.0);
      muzzle.set(0, 0.08, -0.45);
    } else if (st === 'cannon') {
      b.add(lathe([[0.0, 0], [0.11, 0], [0.13, 0.1], [0.09, 0.3], [0.08, 0.65], [0.1, 0.7], [0.0, 0.7]], 18), body, { p: [0, 0.08, 0.2], r: [-RX, 0, 0] });
      b.add(cyl(0.065, 0.065, 0.71, 14), '#1a1a1a', { p: [0, 0.08, -0.15], r: [RX, 0, 0] });
      for (const z of [0.05, -0.25, -0.45]) b.add(torus(0.1, 0.015, 6, 16), acc, { p: [0, 0.08, z] });
      b.add(cyl(0.02, 0.02, 0.1, 6), '#2a2a2a', { p: [0, 0.2, 0.15] });
      grip(b, acc, 0.2, 0.12, 0.02);
      muzzle.set(0, 0.08, -0.52);
    }
  } else if (t === 'flamer') {
    const k = m.big ? 1.15 : 1;
    // fuel tank(s) on the side
    b.add(capsule(0.07 * k, 0.22, 4, 12), body, { p: [-0.1, 0.0, 0.0], r: [RX, 0, 0] });
    if (!m.blower) b.add(capsule(0.055 * k, 0.18, 4, 12), lt(body, 1.15), { p: [-0.1, 0.13, 0.02], r: [RX, 0, 0] });
    b.add(rbox(0.07, 0.09, 0.3, 0.02), acc, { p: [0, 0.04, -0.05] });
    if (m.blower) {
      b.add(cyl(0.09, 0.06, 0.18, 16), body, { p: [0, 0.06, -0.24], r: [RX, 0, 0] });
      b.add(cyl(0.05, 0.07, 0.5, 14), lt(body, 1.1), { p: [0, 0.04, -0.55], r: [RX, 0, 0] });
      b.add(cyl(0.06, 0.06, 0.005, 14), '#1a1a1a', { p: [0, 0.04, -0.8], r: [RX, 0, 0] });
      muzzle.set(0, 0.04, -0.82);
    } else {
      barrel(b, 0, 0.05, -0.2, -0.6, 0.025, '#3a3a3a', 10);
      b.add(cyl(0.04, 0.03, 0.08, 12), acc, { p: [0, 0.05, -0.62], r: [RX, 0, 0] });
      b.add(rbox(0.03, 0.04, 0.05, 0.01), '#ffb03a', { p: [0, 0.02, -0.6] }); // pilot light housing
      b.add(tube([[-0.1, 0.0, 0.12], [-0.08, -0.08, 0.05], [0, -0.03, -0.12]], 0.012, 6), '#2a2a2a');
      muzzle.set(0, 0.05, -0.66);
    }
    grip(b, '#2a2a2a', 0.25, 0.12, 0.04);
    trigger(b, '#1a1a1a', 0.0);
    b.add(rbox(0.04, 0.1, 0.04, 0.01), '#2a2a2a', { p: [0, -0.02, -0.3] });
  } else if (t === 'ray') {
    const L = m.long ? 1.35 : 1;
    b.add(rbox(0.07, 0.1, 0.3, 0.035), body, { p: [0, 0.05, -0.06] });
    b.add(sphere(0.07, 14, 10), acc, { p: [0, 0.07, 0.06], s: [1, 1, 1.3] });
    b.add(cyl(0.035, 0.05, 0.3 * L, 14), body, { p: [0, 0.06, -0.3 * L], r: [RX, 0, 0] });
    if (m.coils) for (let i = 0; i < 4; i++) b.add(torus(0.055, 0.014, 6, 14), acc, { p: [0, 0.06, -0.18 - i * 0.07 * L] });
    else for (let i = 0; i < 3; i++) b.add(rbox(0.12, 0.012, 0.04, 0.005), acc, { p: [0, 0.06, -0.15 - i * 0.07 * L] });
    if (m.fork) for (const s of [-1, 0, 1]) b.add(cone(0.012, 0.14, 6), '#d8d8e8', { p: [s * 0.035, 0.06, -0.52 * L], r: [-RX, 0, 0] });
    grip(b, acc, 0.2, 0.12, 0.04);
    trigger(b, '#1a1a1a', 0.0);
    b.add(rbox(0.03, 0.08, 0.025, 0.008), acc, { p: [0, 0.13, -0.08] });
    // glow parts (separate unlit)
    const gb = new Builder();
    gb.add(sphere(0.035, 10, 8), m.glow || '#9ae8ff', { p: [0, 0.07, 0.06], s: [1, 1, 1.4] });
    gb.add(cyl(0.022, 0.022, 0.31 * L, 10), m.glow || '#9ae8ff', { p: [0, 0.06, -0.3 * L], r: [RX, 0, 0] });
    gb.add(sphere(0.03, 10, 8), m.glow || '#9ae8ff', { p: [0, 0.06, -0.45 * L] });
    glowParts.push(gb.build());
    muzzle.set(0, 0.06, -0.46 * L - 0.03);
  } else if (t === 'banjo') {
    b.add(cyl(0.16, 0.16, 0.06, 22), body, { p: [0, 0.03, 0.05], r: [RX, 0, 0] });
    b.add(cyl(0.14, 0.14, 0.065, 22), '#fff4dc', { p: [0, 0.03, 0.05], r: [RX, 0, 0] });
    b.add(rbox(0.05, 0.03, 0.55, 0.01), '#5a3a20', { p: [0, 0.07, -0.3] });
    b.add(rbox(0.07, 0.03, 0.1, 0.01), '#5a3a20', { p: [0, 0.08, -0.6] });
    for (let i = 0; i < 4; i++) b.add(cyl(0.008, 0.008, 0.04, 6), m.acc || '#f2c23a', { p: [(i % 2 ? 0.04 : -0.04), 0.08, -0.58 - Math.floor(i / 2) * 0.04], r: [0, 0, RX] });
    for (let i = 0; i < 5; i++) b.add(cyl(0.0015, 0.0015, 0.75, 3), '#e8e8e8', { p: [-0.016 + i * 0.008, 0.088, -0.25], r: [RX, 0, 0] });
    b.add(rbox(0.05, 0.12, 0.05, 0.02), '#5a3a20', { p: [0, -0.05, 0.05], r: [0.3, 0, 0] });
    muzzle.set(0, 0.08, -0.66);
  } else {
    b.add(rbox(0.05, 0.08, 0.3, 0.01), body, { p: [0, 0.04, -0.1] });
    grip(b, acc);
  }
  const g = new THREE.Group();
  g.add(mk(b.build()));
  for (const gp of glowParts) g.add(new THREE.Mesh(gp, MAT.glow));
  if (spinner) g.add(spinner);
  return { group: g, muzzle, spinner, glow: glowParts.length > 0 };
}

// ------------------------------------------------------------- gadgets/tools
export function buildGadget(item) {
  const m = item.m || {};
  const b = new Builder();
  const col = m.body || '#5d6b3a';
  switch (m.t) {
    case 'grenade':
      b.add(sphere(0.06, 14, 10), (p) => (Math.sin(p.y * 90) > 0.6 || Math.sin(Math.atan2(p.z, p.x) * 6) > 0.7 ? dk(col, 0.75) : C(col)), { s: [1, 1.15, 1] });
      b.add(cyl(0.022, 0.025, 0.04, 8), '#8a8a8a', { p: [0, 0.075, 0] });
      b.add(rbox(0.015, 0.07, 0.025, 0.005), '#9a9a9a', { p: [0.03, 0.05, 0], r: [0, 0, -0.4] });
      b.add(torus(0.016, 0.004, 4, 10), '#d8d8d8', { p: [-0.025, 0.09, 0], r: [0, RX, 0] });
      break;
    case 'bottle':
      b.add(lathe([[0, 0], [0.05, 0], [0.055, 0.02], [0.055, 0.12], [0.025, 0.17], [0.018, 0.24], [0, 0.24]], 14), col);
      b.add(cyl(0.05, 0.05, 0.06, 12), '#f2e6c8', { p: [0, 0.07, 0] });
      b.add(capsule(0.014, 0.06, 2, 6), '#f8f4ea', { p: [0.01, 0.27, 0], r: [0, 0, 0.4] });
      break;
    case 'dynamite':
      for (let i = 0; i < 3; i++) b.add(cyl(0.022, 0.022, 0.2, 10), col, { p: [(i - 1) * 0.045, 0.1, (i === 1 ? 0.03 : 0)] });
      b.add(torus(0.07, 0.008, 4, 14), '#2a2a2a', { p: [0, 0.1, 0.01], r: [RX, 0, 0], s: [1, 0.7, 1] });
      b.add(tube([[0, 0.2, 0.03], [0.02, 0.25, 0.03], [0.05, 0.27, 0.01]], 0.004, 4), '#e8d8a0');
      break;
    case 'sticky':
      b.add(sphere(0.07, 14, 10), col);
      for (let i = 0; i < 6; i++) b.add(sphere(0.02, 6, 4), lt(col, 1.3), { p: [Math.cos(i) * 0.06, Math.sin(i * 2) * 0.05, Math.sin(i) * 0.06] });
      b.add(cyl(0.02, 0.02, 0.03, 8), '#ff3a2a', { p: [0, 0.075, 0] });
      break;
    case 'mine':
      b.add(cyl(0.1, 0.11, 0.05, 16), col);
      b.add(sphere(0.03, 8, 6), '#ff3a2a', { p: [0, 0.03, 0] });
      for (let i = 0; i < 8; i++) b.add(sphere(0.012, 4, 3), '#c89a4a', { p: [Math.cos(i) * 0.07, 0.03, Math.sin(i) * 0.07] });
      break;
    case 'hive':
      for (let i = 0; i < 5; i++) b.add(torus(0.07 - Math.abs(i - 2) * 0.012, 0.025, 6, 14), (i % 2 ? dk(col, 0.85) : C(col)), { p: [0, i * 0.035, 0], r: [RX, 0, 0] });
      b.add(cyl(0.015, 0.015, 0.01, 8), '#3a2a1a', { p: [0, 0.06, 0.068], r: [RX, 0, 0] });
      break;
    case 'box':
      b.add(rbox(0.16, 0.12, 0.12, 0.01), col, { p: [0, 0.06, 0] });
      for (let i = 0; i < 6; i++) b.add(cyl(0.015, 0.015, 0.04, 6), '#ffd23a', { p: [-0.05 + (i % 3) * 0.05, 0.13, -0.025 + Math.floor(i / 3) * 0.05] });
      break;
    case 'orb':
      b.add(sphere(0.065, 16, 12), col);
      b.add(torus(0.075, 0.01, 6, 16), '#b07aff', { r: [RX, 0, 0] });
      b.add(torus(0.075, 0.01, 6, 16), '#b07aff', { r: [0.3, 0.6, 0] });
      break;
    case 'bucket':
      b.add(cyl(0.08, 0.06, 0.14, 14, true), (p) => (Math.sin(Math.atan2(p.z, p.x) * 6) > 0 ? C(col) : C('#ffffff')), { p: [0, 0.07, 0] });
      for (let i = 0; i < 9; i++) b.add(sphere(0.025, 6, 4), '#fff6d0', { p: [Math.cos(i) * 0.04, 0.15 + (i % 3) * 0.015, Math.sin(i) * 0.04] });
      break;
    case 'jar':
      b.add(cyl(0.06, 0.06, 0.14, 14), '#cfefff', { p: [0, 0.07, 0] });
      b.add(cyl(0.065, 0.065, 0.03, 14), '#8a8a8a', { p: [0, 0.15, 0] });
      b.add(ico(0.035, 0), col, { p: [0, 0.07, 0] }, {}, { flat: true });
      break;
    case 'pie':
      b.add(cyl(0.12, 0.1, 0.05, 18), '#e8b46a', { p: [0, 0.025, 0] });
      b.add(cyl(0.11, 0.11, 0.02, 18), '#c8443a', { p: [0, 0.05, 0] });
      for (let i = 0; i < 4; i++) b.add(box(0.22, 0.012, 0.018), '#f2c88a', { p: [0, 0.062, -0.06 + i * 0.04] });
      break;
    case 'radio': {
      b.add(rbox(0.08, 0.16, 0.05, 0.015), col, { p: [0, 0.0, 0] });
      b.add(rbox(0.06, 0.05, 0.005, 0.005), '#9adf8a', { p: [0, 0.04, 0.027] });
      for (let i = 0; i < 4; i++) b.add(box(0.05, 0.004, 0.004), '#2a2a2a', { p: [0, -0.03 - i * 0.012, 0.026] });
      b.add(cyl(0.006, 0.008, 0.16, 6), '#2a2a2a', { p: [0.025, 0.15, 0] });
      b.add(sphere(0.012, 6, 4), '#ff3a2a', { p: [0.025, 0.23, 0] });
      b.add(cyl(0.012, 0.012, 0.02, 8), '#2a2a2a', { p: [-0.02, 0.09, 0] });
      break;
    }
    default:
      b.add(sphere(0.06, 10, 8), col);
  }
  const g = new THREE.Group();
  g.add(mk(b.build()));
  return g;
}

export function buildWateringCan() {
  const b = new Builder();
  b.add(cyl(0.11, 0.12, 0.2, 18), '#4ab8c8', { p: [0, 0.1, 0] });
  b.add(cyl(0.112, 0.112, 0.02, 18), '#3a9aa8', { p: [0, 0.2, 0] });
  b.add(tube([[0, 0.06, -0.1], [0, 0.18, -0.25], [0, 0.26, -0.33]], [0.025, 0.02, 0.016], 8), '#4ab8c8');
  b.add(cyl(0.04, 0.025, 0.05, 12), '#3a9aa8', { p: [0, 0.27, -0.35], r: [-1.0, 0, 0] });
  b.add(torus(0.09, 0.018, 6, 14, Math.PI), '#3a9aa8', { p: [0, 0.2, 0.02], r: [0, RX, 0] });
  b.add(rbox(0.08, 0.06, 0.01, 0.01), '#ffd23a', { p: [0, 0.12, -0.115] });
  const g = new THREE.Group(); g.add(mk(b.build()));
  return g;
}
export function buildSeedBag(color = '#ff8a2a') {
  const b = new Builder();
  b.add(sphere(1, 14, 10), '#e8d2a0', { p: [0, 0.06, 0], s: [0.09, 0.11, 0.07] });
  b.add(cyl(0.04, 0.06, 0.05, 12), '#d8c290', { p: [0, 0.17, 0] });
  b.add(torus(0.045, 0.01, 4, 12), '#c8352c', { p: [0, 0.155, 0], r: [RX, 0, 0] });
  b.add(sphere(0.04, 10, 8), color, { p: [0, 0.07, 0.065], s: [1, 1, 0.3] });
  const g = new THREE.Group(); g.add(mk(b.build()));
  return g;
}

// ------------------------------------------------------------- first person arms
const SKIN = '#f6bf92';
/** Right arm with a hand gripping a vertical handle at origin; forearm goes back toward the camera. */
export function buildFPArm(side = 1, sleeve = '#3a8ad0', pose = 'grip') {
  const b = new Builder();
  const s = side;
  const skin = C(SKIN), skinD = C(SKIN).multiplyScalar(0.9);
  if (pose === 'grip') {
    // palm wraps the back/side of the grip
    b.add(sphere(1, 16, 12), (p, n) => skin.clone().lerp(skinD, Math.max(0, -n.y) * 0.5), { p: [s * 0.035, -0.01, 0.025], s: [0.045, 0.065, 0.055] });
    // fingers wrapping the front
    for (let i = 0; i < 4; i++) {
      const y = 0.02 - i * 0.027;
      b.add(tube([[s * 0.045, y, -0.0], [s * 0.03, y, -0.045], [-s * 0.005, y, -0.055], [-s * 0.035, y - 0.004, -0.03]], [0.017, 0.017, 0.016, 0.015], 8), skin);
      b.add(sphere(0.015, 8, 6), skin, { p: [-s * 0.035, y - 0.004, -0.03] });
    }
    // thumb over the top-left
    b.add(tube([[s * 0.02, 0.03, 0.04], [-s * 0.012, 0.045, 0.01], [-s * 0.035, 0.04, -0.025]], [0.022, 0.019, 0.017], 8), skin);
    b.add(sphere(0.017, 8, 6), skin, { p: [-s * 0.035, 0.04, -0.025] });
  } else {
    // support hand: palm under the handguard, fingers curl up the side
    b.add(sphere(1, 16, 12), skin, { p: [0, -0.035, 0.0], s: [0.055, 0.035, 0.06] });
    for (let i = 0; i < 4; i++) {
      const z = 0.035 - i * 0.024;
      b.add(tube([[s * 0.04, -0.035, z], [s * 0.05, 0.0, z], [s * 0.035, 0.03, z - 0.003]], [0.016, 0.016, 0.015], 8), skin);
    }
    b.add(tube([[-s * 0.035, -0.03, 0.03], [-s * 0.05, 0.0, 0.0], [-s * 0.04, 0.025, -0.02]], [0.02, 0.018, 0.016], 8), skin);
  }
  // wrist + forearm with sleeve, going back toward the camera
  const wrist = pose === 'grip' ? [s * 0.045, -0.05, 0.06] : [s * 0.005, -0.06, 0.06];
  const elbow = [wrist[0] + s * 0.17, wrist[1] - 0.16, wrist[2] + 0.44];
  b.add(tube([wrist, [wrist[0] + s * 0.03, wrist[1] - 0.06, wrist[2] + 0.1], elbow], [0.045, 0.05, 0.065], 12), (p) => {
    const d = dist([p.x, p.y, p.z], wrist);
    return d < 0.1 ? skin : C(sleeve);
  });
  // sleeve cuff
  const cuffA = [wrist[0] + s * 0.03, wrist[1] - 0.06, wrist[2] + 0.1];
  b.add(torus(0.054, 0.014, 6, 16), C(sleeve).multiplyScalar(0.88), { m: alignM(cuffA, [cuffA[0] + s * 0.013, cuffA[1] - 0.025, cuffA[2] + 0.04]).multiply(new THREE.Matrix4().makeRotationX(RX)) });
  const g = new THREE.Group();
  const mm = mk(b.build());
  mm.castShadow = false;
  g.add(mm);
  return g;
}

// ------------------------------------------------------------- defenses
export function buildDefense(item) {
  const m = item.m || {};
  const b = new Builder();
  const group = new THREE.Group();
  let head = null, headY = 0, muzzleZ = -0.6;
  const woodLeg = '#8a5a35';
  const tripod = (h = 0.9) => {
    for (let i = 0; i < 3; i++) { const a = i / 3 * Math.PI * 2; b.add(cyl(0.05, 0.06, Math.hypot(0.55, h), 6), woodLeg, { m: alignM([Math.cos(a) * 0.55, 0, Math.sin(a) * 0.55], [0, h, 0]) }); }
    b.add(cyl(0.22, 0.25, 0.15, 12), '#5a4a3a', { p: [0, h, 0] });
    return h + 0.08;
  };
  switch (m.t) {
    case 'scarecrow': {
      b.add(cyl(0.05, 0.06, 2.2, 6), woodLeg, { p: [0, 1.1, 0] });
      b.add(cyl(0.04, 0.04, 1.6, 6), woodLeg, { p: [0, 1.6, 0], r: [0, 0, RX] });
      b.add(rbox(0.6, 0.7, 0.3, 0.12), m.shirt || '#d8523a', { p: [0, 1.45, 0] });
      for (const s of [-1, 1]) {
        b.add(capsule(0.1, 0.4, 3, 8), m.shirt || '#d8523a', { p: [s * 0.45, 1.6, 0], r: [0, 0, RX] });
        for (let i = 0; i < 4; i++) b.add(cone(0.03, 0.15, 4), '#f2d26a', { p: [s * 0.78, 1.6 + (i - 1.5) * 0.04, (i % 2) * 0.03], r: [0, 0, -s * RX + (i - 1.5) * 0.3] });
      }
      b.add(rbox(0.5, 0.3, 0.28, 0.1), '#5a7ad0', { p: [0, 1.0, 0] });
      for (let i = 0; i < 5; i++) b.add(cone(0.035, 0.2, 4), '#f2d26a', { p: [-0.16 + i * 0.08, 0.8, 0], r: [Math.PI, 0, (i - 2) * 0.2] });
      // sack head with stitched face
      b.add(sphere(0.25, 16, 12), '#e8d2a0', { p: [0, 2.05, 0], s: [1, 1.05, 0.95] });
      for (const s of [-1, 1]) { b.add(sphere(0.05, 8, 6), m.deluxe ? '#ffcc22' : '#2a2a2a', { p: [s * 0.09, 2.1, 0.22] }); }
      b.add(torus(0.08, 0.012, 4, 10, Math.PI), '#2a2a2a', { p: [0, 1.96, 0.22], r: [0, 0, Math.PI] });
      b.add(cone(0.05, 0.12, 6), '#ff8a2a', { p: [0, 2.03, 0.27], r: [RX, 0, 0] });
      // hat
      if (m.deluxe) { b.add(cyl(0.35, 0.35, 0.03, 18), m.hat, { p: [0, 2.27, 0] }); b.add(cyl(0.2, 0.22, 0.35, 16), m.hat, { p: [0, 2.45, 0] }); b.add(cyl(0.225, 0.225, 0.06, 16), '#c8352c', { p: [0, 2.32, 0] }); }
      else { b.add(lathe([[0, 0.2], [0.18, 0.18], [0.22, 0.05], [0.45, 0.0], [0.46, -0.03], [0, -0.03]], 18), m.hat || '#e8c25a', { p: [0, 2.22, 0] }); }
      break;
    }
    case 'sprinkler': {
      const mega = m.mega;
      b.add(cyl(0.15, 0.2, 0.15, 12), '#5a5a62', { p: [0, 0.07, 0] });
      b.add(cyl(0.04, 0.04, mega ? 1.2 : 0.6, 8), '#3a6fd8', { p: [0, mega ? 0.6 : 0.3, 0] });
      headY = mega ? 1.2 : 0.6;
      const hb = new Builder();
      hb.add(cyl(0.07, 0.07, 0.1, 12), '#ffd23a');
      for (const s of [-1, 1]) hb.add(cyl(0.02, 0.02, mega ? 0.5 : 0.3, 8), '#3a6fd8', { p: [s * (mega ? 0.25 : 0.15), 0.03, 0], r: [0, 0, RX] });
      for (const s of [-1, 1]) hb.add(cyl(0.025, 0.03, 0.06, 8), '#c8352c', { p: [s * (mega ? 0.5 : 0.3), 0.05, 0], r: [0, 0, -s * 0.5] });
      head = mk(hb.build());
      break;
    }
    case 'turret': {
      const h = tripod(0.85);
      headY = h;
      const hb = new Builder();
      const c = m.body || '#4a7a3a';
      hb.add(sphere(0.3, 16, 12), c, { p: [0, 0.15, 0], s: [1, 0.85, 1.1] });
      hb.add(rbox(0.5, 0.12, 0.5, 0.05), dk(c, 0.8), { p: [0, 0.02, 0] });
      hb.add(cyl(0.07, 0.07, 0.04, 12), m.eye || '#ff3322', { p: [0.0, 0.25, -0.31], r: [RX, 0, 0] });
      for (const s of [-1, 1]) hb.add(rbox(0.06, 0.12, 0.2, 0.02), dk(c, 0.85), { p: [s * 0.3, 0.15, 0] });
      if (m.rocket) { for (const sx of [-1, 1]) { hb.add(rbox(0.18, 0.25, 0.35, 0.03), dk(c, 0.9), { p: [sx * 0.38, 0.18, -0.05] }); for (let i = 0; i < 4; i++) hb.add(cyl(0.035, 0.035, 0.36, 8), '#1a1a1a', { p: [sx * 0.38 + (i % 2 - 0.5) * 0.08, 0.18 + (Math.floor(i / 2) - 0.5) * 0.1, -0.06], r: [RX, 0, 0] }); } muzzleZ = -0.25; }
      else if (m.flame) { hb.add(cyl(0.06, 0.08, 0.5, 10), '#3a3a3a', { p: [0, 0.12, -0.45], r: [RX, 0, 0] }); hb.add(sphere(0.12, 10, 8), '#c8a03a', { p: [0, 0.35, 0.2] }); muzzleZ = -0.7; }
      else if (m.laser) { hb.add(cyl(0.05, 0.08, 0.55, 12), '#c8c8d8', { p: [0, 0.12, -0.45], r: [RX, 0, 0] }); for (let i = 0; i < 3; i++) hb.add(torus(0.08, 0.015, 6, 12), m.eye || '#ff2266', { p: [0, 0.12, -0.3 - i * 0.1] }); muzzleZ = -0.75; }
      else if (m.net) { hb.add(cyl(0.12, 0.1, 0.45, 12), '#6a5a3a', { p: [0, 0.12, -0.4], r: [RX, 0, 0] }); hb.add(torus(0.12, 0.02, 6, 14), '#3a3a3a', { p: [0, 0.12, -0.62] }); muzzleZ = -0.65; }
      else { const xs = m.twin ? [-0.1, 0.1] : [0]; for (const x of xs) { hb.add(cyl(0.035, 0.035, 0.6, 10), '#1a1a1a', { p: [x, 0.12, -0.5], r: [RX, 0, 0] }); hb.add(cyl(0.055, 0.055, 0.2, 10), dk(c, 0.7), { p: [x, 0.12, -0.3], r: [RX, 0, 0] }); } hb.add(rbox(0.12, 0.15, 0.2, 0.03), '#5d6b3a', { p: [0.3, 0.05, 0.1] }); muzzleZ = -0.82; }
      head = mk(hb.build());
      break;
    }
    case 'zapper': {
      b.add(cyl(0.06, 0.08, 1.6, 8), '#5a5a62', { p: [0, 0.8, 0] });
      b.add(cyl(0.3, 0.3, 0.06, 14), '#3a3a42', { p: [0, 1.6, 0] });
      b.add(cyl(0.3, 0.3, 0.06, 14), '#3a3a42', { p: [0, 2.4, 0] });
      for (let i = 0; i < 12; i++) { const a = i / 12 * Math.PI * 2; b.add(cyl(0.012, 0.012, 0.8, 4), '#9aa0a8', { p: [Math.cos(a) * 0.28, 2.0, Math.sin(a) * 0.28] }); }
      const gb = new Builder(); gb.add(cyl(0.2, 0.2, 0.75, 14), '#8a6aff', { p: [0, 2.0, 0] });
      group.add(new THREE.Mesh(gb.build(), MAT.glow));
      headY = 2.0;
      break;
    }
    case 'nest': {
      for (const x of [-1, 1]) for (const z of [-1, 1]) b.add(cyl(0.08, 0.1, 3.2, 6), woodLeg, { m: alignM([x * 0.9, 0, z * 0.9], [x * 0.7, 3.1, z * 0.7]) });
      b.add(rbox(1.8, 0.12, 1.8, 0.03), '#a8703e', { p: [0, 3.1, 0] });
      for (const [x, z, w, d] of [[0, 0.85, 1.8, 0.1], [0, -0.85, 1.8, 0.1], [0.85, 0, 0.1, 1.8], [-0.85, 0, 0.1, 1.8]]) b.add(rbox(w, 0.6, d, 0.02), '#b07a48', { p: [x, 3.45, z] });
      b.add(cone(1.4, 0.8, 4), '#5d6b3a', { p: [0, 4.9, 0], r: [0, Math.PI / 4, 0] });
      for (const x of [-1, 1]) for (const z of [-1, 1]) b.add(cyl(0.04, 0.04, 1.0, 5), woodLeg, { p: [x * 0.8, 4.0, z * 0.8] });
      // sniper scarecrow
      b.add(sphere(0.2, 12, 10), '#e8d2a0', { p: [0, 3.95, 0] });
      b.add(rbox(0.4, 0.45, 0.25, 0.08), '#5d6b3a', { p: [0, 3.55, 0] });
      b.add(lathe([[0, 0.12], [0.14, 0.1], [0.3, 0.0], [0, 0.0]], 12), '#4a5a3a', { p: [0, 4.08, 0] });
      headY = 3.7;
      const hb = new Builder();
      hb.add(cyl(0.025, 0.025, 1.0, 8), '#2a2a2a', { p: [0, 0, -0.5], r: [RX, 0, 0] });
      hb.add(cyl(0.04, 0.04, 0.3, 10), '#1f2228', { p: [0, 0.07, -0.15], r: [RX, 0, 0] });
      head = mk(hb.build());
      muzzleZ = -1.0;
      break;
    }
    case 'tesla': {
      b.add(cyl(0.5, 0.6, 0.3, 12), '#4a4a52', { p: [0, 0.15, 0] });
      b.add(cyl(0.12, 0.2, 2.0, 12), '#6a6a72', { p: [0, 1.3, 0] });
      for (let i = 0; i < 9; i++) b.add(torus(0.22 - i * 0.008, 0.035, 6, 16), '#c88a3a', { p: [0, 0.6 + i * 0.18, 0], r: [RX, 0, 0] });
      b.add(torus(0.45, 0.12, 10, 20), '#c8ccd2', { p: [0, 2.5, 0], r: [RX, 0, 0] });
      const gb = new Builder(); gb.add(sphere(0.25, 14, 10), '#9ae8ff', { p: [0, 2.5, 0] });
      group.add(new THREE.Mesh(gb.build(), MAT.glow));
      headY = 2.5;
      break;
    }
    case 'mortar': {
      for (let i = 0; i < 10; i++) { const a = i / 10 * Math.PI * 2; b.add(capsule(0.18, 0.35, 3, 8), '#c8b080', { p: [Math.cos(a) * 1.0, 0.2, Math.sin(a) * 1.0], r: [RX, a, 0] }); }
      b.add(cyl(0.3, 0.3, 0.06, 12), '#4a4a4a', { p: [0, 0.05, 0] });
      headY = 0.1;
      const hb = new Builder();
      hb.add(cyl(0.1, 0.1, 0.9, 12), '#5d6b3a', { p: [0, 0.4, -0.15], r: [-0.4, 0, 0] });
      for (const s of [-1, 1]) hb.add(cyl(0.02, 0.02, 0.6, 6), '#3a3a3a', { m: alignM([s * 0.25, 0, -0.4], [0, 0.45, -0.3]) });
      head = mk(hb.build());
      break;
    }
    case 'flak': {
      b.add(cyl(0.8, 0.9, 0.3, 14), '#5a5a52', { p: [0, 0.15, 0] });
      headY = 0.3;
      const hb = new Builder();
      hb.add(rbox(0.9, 0.5, 0.9, 0.08), '#6a7a4a', { p: [0, 0.3, 0] });
      for (const s of [-1, 1]) { hb.add(cyl(0.06, 0.06, 1.6, 10), '#2a2a2a', { p: [s * 0.2, 0.6, -0.8], r: [RX - 0.0, 0, 0] }); hb.add(cyl(0.1, 0.1, 0.3, 10), '#4a5a3a', { p: [s * 0.2, 0.6, -0.2], r: [RX, 0, 0] }); }
      hb.add(rbox(0.6, 0.4, 0.1, 0.03), '#5a6a3a', { p: [0, 0.6, -0.2] });
      head = mk(hb.build());
      muzzleZ = -1.6;
      break;
    }
    case 'gatlingtower': {
      for (const x of [-1, 1]) for (const z of [-1, 1]) b.add(cyl(0.1, 0.12, 2.6, 6), woodLeg, { m: alignM([x * 0.8, 0, z * 0.8], [x * 0.55, 2.5, z * 0.55]) });
      b.add(rbox(1.5, 0.15, 1.5, 0.03), '#a8703e', { p: [0, 2.5, 0] });
      for (let i = 0; i < 2; i++) b.add(cyl(0.04, 0.04, 2.2, 5), '#8a5a35', { m: alignM([-0.7, 0.5 + i * 1.0, 0.7], [0.7, 1.4 + i * 1.0, 0.7]) });
      headY = 2.6;
      const hb = new Builder();
      hb.add(rbox(0.5, 0.35, 0.6, 0.06), '#4a4a52', { p: [0, 0.2, 0] });
      for (let i = 0; i < 6; i++) { const a = i / 6 * Math.PI * 2; hb.add(cyl(0.03, 0.03, 0.9, 8), '#1a1a1a', { p: [Math.cos(a) * 0.08, 0.2 + Math.sin(a) * 0.08, -0.65], r: [RX, 0, 0] }); }
      hb.add(cyl(0.13, 0.13, 0.05, 12), '#2a2a2a', { p: [0, 0.2, -0.95], r: [RX, 0, 0] });
      head = mk(hb.build());
      muzzleZ = -1.1;
      break;
    }
    case 'piestand': {
      b.add(rbox(1.6, 0.9, 0.8, 0.05), '#f2e6d0', { p: [0, 0.45, 0] });
      b.add(rbox(1.7, 0.08, 0.9, 0.03), '#c8352c', { p: [0, 0.92, 0] });
      for (let i = 0; i < 3; i++) { b.add(cyl(0.18, 0.15, 0.08, 16), '#e8b46a', { p: [-0.5 + i * 0.5, 1.0, 0] }); b.add(cyl(0.16, 0.16, 0.03, 16), ['#c8443a', '#7a3fb5', '#ff8a2a'][i], { p: [-0.5 + i * 0.5, 1.05, 0] }); }
      for (const x of [-0.8, 0.8]) b.add(cyl(0.04, 0.04, 1.4, 6), '#8a5a35', { p: [x, 1.6, -0.35] });
      b.add(rbox(1.8, 0.4, 0.06, 0.02), '#ff8fb0', { p: [0, 2.2, -0.35] });
      headY = 1.0;
      break;
    }
    case 'silo': {
      b.add(cyl(1.4, 1.5, 0.4, 20), '#7a7a72', { p: [0, 0.2, 0] });
      b.add(cyl(1.1, 1.1, 0.45, 20), '#3a3a3a', { p: [0, 0.25, 0] });
      for (let i = 0; i < 4; i++) { const a = i / 4 * Math.PI * 2 + Math.PI / 4; b.add(cyl(0.22, 0.22, 0.5, 10), '#c8c8c8', { p: [Math.cos(a) * 0.55, 0.45, Math.sin(a) * 0.55] }); b.add(cone(0.2, 0.3, 10), '#c8352c', { p: [Math.cos(a) * 0.55, 0.85, Math.sin(a) * 0.55] }); }
      for (let i = 0; i < 8; i++) { const a = i / 8 * Math.PI * 2; b.add(rbox(0.3, 0.08, 0.6, 0.02), i % 2 ? '#f2c23a' : '#2a2a2a', { p: [Math.cos(a) * 1.3, 0.42, Math.sin(a) * 1.3], r: [0, -a, 0] }); }
      headY = 1.0;
      break;
    }
    case 'doombeam': {
      b.add(cyl(0.8, 1.0, 0.5, 8), '#4a4a5a', { p: [0, 0.25, 0] }, {}, { flat: true });
      b.add(cyl(0.3, 0.5, 3.0, 8), '#5a5a6a', { p: [0, 2.0, 0] }, {}, { flat: true });
      for (let i = 0; i < 4; i++) { const a = i / 4 * Math.PI * 2; b.add(cone(0.15, 1.6, 5), '#8a7aaa', { p: [Math.cos(a) * 0.55, 1.3, Math.sin(a) * 0.55], r: [Math.sin(a) * 0.25, 0, -Math.cos(a) * 0.25] }, {}, { flat: true }); }
      const gb = new Builder(); gb.add(ico(0.55, 0), '#ff6aff', { p: [0, 4.0, 0], s: [1, 1.5, 1] }, {}, { flat: true });
      const crystal = new THREE.Mesh(gb.build(), MAT.glow);
      group.add(crystal); group.userData.crystal = crystal;
      headY = 4.0;
      break;
    }
    default:
      b.add(rbox(0.6, 0.6, 0.6, 0.05), '#8a8a8a', { p: [0, 0.3, 0] });
  }
  group.add(mk(b.build()));
  if (head) { head.position.y = headY; group.add(head); }
  group.userData = Object.assign(group.userData || {}, { head, headY, muzzleZ });
  return group;
}

// small textured coin / gem models for pickups
export function coinGeo() {
  const b = new Builder();
  b.add(cyl(0.18, 0.18, 0.05, 20), '#ffc81a', { r: [RX, 0, 0] });
  b.add(cyl(0.13, 0.13, 0.06, 20), '#ffe066', { r: [RX, 0, 0] });
  return b.build();
}
