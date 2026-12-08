// Detailed, cute, cartoon birds built from layered feathers.
// Local frame: forward +Z, up +Y, wings along ±X. Body centered at origin.
// Vertex attrs: aWing (signed span weight, 0 = body), aHead (head weight).
import * as THREE from 'three';
import { Builder, sphere, cone, capsule, cyl, torus, alignM, dist, lathe, rbox } from './geo.js';

const PAL = {
  crow:    { top: '#1c2233', belly: '#2b3245', wing: '#1a1f2e', tip: '#3a4766', beak: '#4a5060', beakTip: '#727a8c', leg: '#3c3f4a', eye: '#ffffff', pupil: '#0d0f14', sheen: '#34406a' },
  pigeon:  { top: '#7d8aa3', belly: '#a5afc2', wing: '#9aa6bb', tip: '#3d4456', beak: '#3a3a40', beakTip: '#d9c7b0', leg: '#e0707e', eye: '#ffffff', pupil: '#d2521f', sheen: '#4fa08a', neck: true },
  magpie:  { top: '#14161e', belly: '#f4f4f0', wing: '#191c28', tip: '#2f5a7a', beak: '#20232a', beakTip: '#4a505c', leg: '#2a2c33', eye: '#ffffff', pupil: '#0d0f14', sheen: '#2d5d7d', patch: true },
  raven:   { top: '#15151f', belly: '#22222f', wing: '#13131c', tip: '#3b2d5a', beak: '#2b2b33', beakTip: '#55556a', leg: '#2e2e36', eye: '#ffffff', pupil: '#0d0f14', sheen: '#4a3a7a' },
  golden:  { top: '#e8a915', belly: '#ffd85a', wing: '#d9951a', tip: '#fff0a0', beak: '#fff3c4', beakTip: '#ffffff', leg: '#c98a12', eye: '#ffffff', pupil: '#5a2a00', sheen: '#fff6b0' },
  seagull: { top: '#f2f3f5', belly: '#ffffff', wing: '#b9c2cf', tip: '#202328', beak: '#ffc82a', beakTip: '#ff4a2a', leg: '#ffb52a', eye: '#ffffff', pupil: '#121212', sheen: '#dfe6ef' },
  buzzard: { top: '#5a3d26', belly: '#7a5536', wing: '#4a311e', tip: '#2a1b10', beak: '#e8d6a0', beakTip: '#3a3a3a', leg: '#e0b04a', eye: '#ffffff', pupil: '#2a1500', sheen: '#8a6040', bald: true },
};

function featherBetween(b, a, dirv, L, w, color, side, wdFn, flat = 0.28) {
  const end = [a[0] + dirv[0] * L, a[1] + dirv[1] * L, a[2] + dirv[2] * L];
  const g = capsule(w, Math.max(0.01, L - w * 2), 2, 6);
  const m = alignM(a, end, 1, flat, [0, 1, 0]);
  b.add(g, color, { m }, { aWing: wdFn, aHead: 0 });
}

function norm(v) { const l = Math.hypot(v[0], v[1], v[2]); return [v[0] / l, v[1] / l, v[2] / l]; }

/**
 * Build bird geometry for species `type`.
 */
export function buildBird(type = 'crow') {
  const P = PAL[type] || PAL.crow;
  const b = new Builder({ aWing: 1, aHead: 1 });
  const fat = type === 'fatcrow' ? 1.35 : type === 'raven' ? 1.08 : type === 'pigeon' ? 1.12 : 1.0;
  const top = new THREE.Color(P.top), belly = new THREE.Color(P.belly), sheen = new THREE.Color(P.sheen);

  // --- body: plump ellipsoid with top-to-belly gradient + sheen
  const bodyCol = (p, n) => {
    const t = THREE.MathUtils.clamp(0.5 - n.y * 0.7, 0, 1);
    const c = top.clone().lerp(belly, t);
    if (n.y > 0.4) c.lerp(sheen, (n.y - 0.4) * 0.35);
    if (P.patch && n.y < 0.1 && p.z > -0.12) return belly.clone();
    return c;
  };
  b.add(sphere(1, 18, 14), bodyCol, { p: [0, 0, 0], s: [0.165 * fat, 0.155 * fat, 0.26 * (0.9 + fat * 0.1)], r: [-0.12, 0, 0] }, { aWing: 0, aHead: 0 });
  // chest fluff
  b.add(sphere(1, 14, 10), (p, n) => belly.clone().lerp(top, 0.2 + Math.max(0, n.y) * 0.5), { p: [0, -0.02, 0.12], s: [0.135 * fat, 0.13 * fat, 0.13] }, { aWing: 0, aHead: 0 });
  if (P.neck) { // pigeon iridescent neck ring
    b.add(torus(0.1, 0.035, 6, 16), (p, n) => new THREE.Color(n.x > 0 ? '#5fae8e' : '#8a5ab8'), { p: [0, 0.07, 0.17], r: [1.2, 0, 0] }, { aWing: 0, aHead: 0.3 });
  }
  if (type === 'raven') { // shaggy throat
    for (let i = 0; i < 5; i++) {
      const x = (i - 2) * 0.035;
      b.add(cone(0.03, 0.12, 5), P.top, { p: [x, 0.0, 0.27], r: [Math.PI * 0.85, 0, x * 2] }, { aWing: 0, aHead: 0.4 });
    }
  }
  if (P.bald) { // buzzard ruff collar
    b.add(torus(0.12, 0.05, 8, 18), '#f1e6d2', { p: [0, 0.06, 0.17], r: [1.3, 0, 0] }, { aWing: 0, aHead: 0.2 });
  }

  // --- head
  const headCol = P.bald ? '#e8a08a' : null;
  const hc = (p, n) => headCol ? new THREE.Color(headCol).lerp(new THREE.Color('#c77a66'), Math.max(0, -n.y) * 0.5) : top.clone().lerp(sheen, Math.max(0, n.y) * 0.45);
  b.add(sphere(0.128, 18, 14), hc, { p: [0, 0.105, 0.245], s: [1, 0.96, 1.06] }, { aWing: 0, aHead: 1 });
  // cheeks
  for (const s of [-1, 1]) b.add(sphere(0.06, 10, 8), hc, { p: [s * 0.075, 0.07, 0.285] }, { aWing: 0, aHead: 1 });
  // head tuft
  if (!P.bald) for (let i = 0; i < 3; i++) {
    b.add(cone(0.022, 0.09, 5), P.top, { p: [(i - 1) * 0.025, 0.225, 0.2 - i * 0.012], r: [-0.6 - i * 0.1, 0, (i - 1) * 0.35] }, { aWing: 0, aHead: 1 });
  }
  // --- beak (upper + lower, slightly hooked)
  const beakLen = type === 'raven' ? 0.19 : type === 'buzzard' ? 0.15 : type === 'pigeon' ? 0.1 : 0.16;
  const beakR = type === 'raven' ? 0.058 : type === 'pigeon' ? 0.032 : 0.05;
  const beakC = new THREE.Color(P.beak), beakT = new THREE.Color(P.beakTip);
  const bz = 0.355;
  b.add(cone(beakR, beakLen, 10), (p) => beakC.clone().lerp(beakT, THREE.MathUtils.clamp((p.z - bz) / beakLen * 1.6, 0, 1)),
    { p: [0, 0.095, bz + beakLen / 2 - 0.02], r: [Math.PI / 2 + 0.12, 0, 0], s: [1, 1, 0.72] }, { aWing: 0, aHead: 1 });
  b.add(cone(beakR * 0.75, beakLen * 0.72, 8), beakC.clone().multiplyScalar(0.85),
    { p: [0, 0.062, bz + beakLen * 0.3], r: [Math.PI / 2 - 0.05, 0, 0], s: [1, 1, 0.6] }, { aWing: 0, aHead: 1 });
  if (type === 'buzzard') b.add(sphere(0.03, 8, 6), '#3a3a3a', { p: [0, 0.07, bz + beakLen - 0.03] }, { aWing: 0, aHead: 1 });
  if (type === 'seagull') b.add(sphere(0.014, 6, 5), '#ff3a1a', { p: [0, 0.07, bz + beakLen * 0.55] }, { aWing: 0, aHead: 1 });

  // --- eyes: big, cute, a little mischievous
  const eyeR = type === 'pigeon' ? 0.04 : 0.05;
  for (const s of [-1, 1]) {
    const ex = s * 0.068, ey = 0.135, ez = 0.325;
    b.add(sphere(eyeR, 14, 10), P.eye, { p: [ex, ey, ez], s: [1, 1.18, 0.62], r: [0, s * 0.38, 0] }, { aWing: 0, aHead: 1 });
    b.add(sphere(eyeR * 0.55, 10, 8), P.pupil, { p: [ex + s * 0.004, ey - 0.004, ez + eyeR * 0.42], s: [1, 1.15, 0.6], r: [0, s * 0.3, 0] }, { aWing: 0, aHead: 1 });
    b.add(sphere(eyeR * 0.2, 6, 5), '#ffffff', { p: [ex - s * 0.008, ey + 0.014, ez + eyeR * 0.62] }, { aWing: 0, aHead: 1 });
    // angry little brow
    const brow = capsule(0.013, 0.05, 2, 6);
    b.add(brow, P.bald ? '#7a3a2a' : '#0a0c12', { p: [ex, ey + eyeR * 1.15, ez + 0.012], r: [0, 0, Math.PI / 2 + s * 0.42] }, { aWing: 0, aHead: 1 });
  }

  // --- wings: arm coverts + secondaries + fanned primaries
  const wing = new THREE.Color(P.wing), tip = new THREE.Color(P.tip);
  for (const s of [-1, 1]) {
    const wd = (p) => s * THREE.MathUtils.clamp((Math.abs(p.x) - 0.1) / 0.62, 0.04, 1);
    const wcol = (p) => wing.clone().lerp(tip, THREE.MathUtils.clamp((Math.abs(p.x) - 0.45) / 0.35, 0, 1) * 0.8);
    // covert (shoulder/arm) — plump to blend into body
    b.add(sphere(1, 14, 8), (p, n) => wcol(p).lerp(top, n.y > 0 ? 0.15 : 0), { p: [s * 0.3, 0.085, 0.02], s: [0.25, 0.045, 0.12], r: [0, s * -0.12, s * 0.04] }, { aWing: wd, aHead: 0 });
    b.add(sphere(1, 12, 8), wcol, { p: [s * 0.17, 0.085, 0.02], s: [0.1, 0.07, 0.1] }, { aWing: wd, aHead: 0 });
    // secondaries along trailing edge
    for (let i = 0; i < 5; i++) {
      const x = s * (0.16 + i * 0.085);
      const a = [x, 0.08, -0.03];
      const d = norm([s * 0.12, -0.02, -1]);
      featherBetween(b, a, d, 0.17 + i * 0.01, 0.042, (p) => wcol(p).lerp(tip, THREE.MathUtils.clamp((-p.z - 0.08) * 4, 0, 0.5)), s, wd);
    }
    // primaries fan
    const base = [s * 0.53, 0.083, 0.0];
    for (let i = 0; i < 5; i++) {
      const ang = -0.15 - i * 0.24; // fan backwards
      const d = norm([s * Math.cos(ang), 0.0, Math.sin(ang) * 1.1 + 0.15]);
      const L = 0.32 - Math.abs(i - 1.5) * 0.03;
      featherBetween(b, base, d, L, 0.04, (p) => wing.clone().lerp(tip, THREE.MathUtils.clamp((Math.abs(p.x) - 0.6) * 4, 0, 1)), s, wd);
    }
    if (P.patch) b.add(sphere(1, 10, 6), '#f4f4f0', { p: [s * 0.42, 0.09, 0.0], s: [0.1, 0.045, 0.07] }, { aWing: wd, aHead: 0 });
  }

  // --- tail fan
  const tailN = type === 'magpie' ? 3 : 5;
  const tailL = type === 'magpie' ? 0.42 : 0.24;
  for (let i = 0; i < tailN; i++) {
    const ang = (i - (tailN - 1) / 2) * (type === 'magpie' ? 0.12 : 0.2);
    const d = norm([Math.sin(ang), 0.18, -Math.cos(ang)]);
    featherBetween(b, [0, 0.01, -0.2], d, tailL - Math.abs(ang) * 0.1, 0.045, (p) => wing.clone().lerp(tip, THREE.MathUtils.clamp((-p.z - 0.3) * 5, 0, 0.7)), 0, 0);
  }

  // --- legs + toes
  const leg = P.leg;
  for (const s of [-1, 1]) {
    const hip = [s * 0.055, -0.1, 0.02], ank = [s * 0.06, -0.24, 0.04];
    b.add(cyl(0.016, 0.012, dist(hip, ank), 6), leg, { m: alignM(hip, ank) }, { aWing: 0, aHead: 0 });
    b.add(sphere(0.03, 8, 6), (p, n) => belly.clone().lerp(top, 0.4), { p: [s * 0.055, -0.1, 0.02], s: [1, 1.2, 1] }, { aWing: 0, aHead: 0 }); // thigh fluff
    for (let t = -1; t <= 1; t++) {
      const e = [ank[0] + t * 0.03, -0.25, ank[2] + 0.06 - Math.abs(t) * 0.015];
      b.add(capsule(0.009, dist(ank, e), 2, 5), leg, { m: alignM(ank, e) }, { aWing: 0, aHead: 0 });
    }
    b.add(capsule(0.008, 0.035, 2, 5), leg, { m: alignM(ank, [ank[0], -0.25, ank[2] - 0.04]) }, { aWing: 0, aHead: 0 });
  }

  // --- accessories per species
  if (type === 'armored') {
    // army helmet with chin strap
    b.add(new THREE.SphereGeometry(0.15, 16, 10, 0, Math.PI * 2, 0, Math.PI / 2), (p, n) => new THREE.Color('#5d6b3a').lerp(new THREE.Color('#87955c'), Math.max(0, n.y) * 0.5),
      { p: [0, 0.155, 0.23], s: [1.02, 0.85, 1.08] }, { aWing: 0, aHead: 1 });
    b.add(torus(0.148, 0.014, 6, 22), '#4a5530', { p: [0, 0.158, 0.23], r: [Math.PI / 2, 0, 0], s: [1.03, 1.1, 1] }, { aWing: 0, aHead: 1 });
  } else if (type === 'ninja') {
    b.add(torus(0.125, 0.022, 6, 22), '#e0283a', { p: [0, 0.165, 0.235], r: [Math.PI / 2 + 0.15, 0, 0] }, { aWing: 0, aHead: 1 });
    for (const s of [-1, 1]) b.add(capsule(0.018, 0.16, 2, 5), '#e0283a', { m: alignM([0, 0.16, 0.12], [s * 0.05, 0.13, -0.06], 1, 0.4) }, { aWing: 0, aHead: 1 });
    // mask band over eyes
    b.add(torus(0.13, 0.03, 6, 22, Math.PI * 1.1), '#22252e', { p: [0, 0.135, 0.245], r: [Math.PI / 2 + 0.05, 0, Math.PI * 0.95] }, { aWing: 0, aHead: 1 });
  } else if (type === 'mafia') {
    // fedora
    b.add(cyl(0.2, 0.2, 0.015, 20), '#3a3a44', { p: [0, 0.205, 0.235] }, { aWing: 0, aHead: 1 });
    b.add(cyl(0.1, 0.12, 0.11, 16), '#454552', { p: [0, 0.265, 0.235] }, { aWing: 0, aHead: 1 });
    b.add(cyl(0.122, 0.122, 0.03, 16), '#c8352c', { p: [0, 0.228, 0.235] }, { aWing: 0, aHead: 1 });
    // bow tie
    for (const s of [-1, 1]) b.add(cone(0.04, 0.06, 6), '#c8352c', { p: [s * 0.03, 0.02, 0.3], r: [0, 0, s * Math.PI / 2] }, { aWing: 0, aHead: 0 });
  } else if (type === 'golden') {
    b.add(cone(0.06, 0.08, 5), '#fff2a0', { p: [0, 0.255, 0.235] }, { aWing: 0, aHead: 1 }); // little crown
    for (let i = 0; i < 5; i++) {
      const a = (i / 5) * Math.PI * 2;
      b.add(cone(0.018, 0.06, 4), '#fff6c0', { p: [Math.cos(a) * 0.06, 0.25, 0.235 + Math.sin(a) * 0.06] }, { aWing: 0, aHead: 1 });
    }
  }
  return b.build();
}

/** The boss: Baron von Beak — giant crow in a top hat with a monocle and sash. */
export function buildBossBird() {
  const g = buildBird('raven');
  const b = new Builder({ aWing: 1, aHead: 1 });
  // top hat
  b.add(cyl(0.21, 0.21, 0.02, 22), '#1d1d24', { p: [0, 0.215, 0.23] }, { aWing: 0, aHead: 1 });
  b.add(cyl(0.11, 0.105, 0.22, 20), '#25252e', { p: [0, 0.33, 0.23] }, { aWing: 0, aHead: 1 });
  b.add(cyl(0.112, 0.112, 0.04, 20), '#b0222e', { p: [0, 0.245, 0.23] }, { aWing: 0, aHead: 1 });
  // monocle
  b.add(torus(0.04, 0.009, 6, 18), '#f2c23a', { p: [0.07, 0.135, 0.36], r: [0, 0.35, 0] }, { aWing: 0, aHead: 1 });
  b.add(cyl(0.035, 0.035, 0.004, 14), '#cfefff', { p: [0.07, 0.135, 0.36], r: [Math.PI / 2, 0.35, 0] }, { aWing: 0, aHead: 1 });
  b.add(capsule(0.004, 0.18, 2, 4), '#f2c23a', { m: alignM([0.1, 0.11, 0.35], [0.12, -0.04, 0.24]) }, { aWing: 0, aHead: 1 });
  // fancy mustache
  for (const s of [-1, 1]) {
    b.add(capsule(0.025, 0.09, 3, 8), '#f4f0e8', { m: alignM([0, 0.07, 0.43], [s * 0.1, 0.09, 0.4], 1, 0.7) }, { aWing: 0, aHead: 1 });
    b.add(sphere(0.03, 8, 6), '#f4f0e8', { p: [s * 0.11, 0.1, 0.395] }, { aWing: 0, aHead: 1 });
  }
  // royal sash + medal
  b.add(torus(0.17, 0.022, 6, 24), '#b0222e', { p: [0, -0.01, 0.03], r: [0.3, 0, 0.9], s: [1, 1, 1.5] }, { aWing: 0, aHead: 0 });
  b.add(cyl(0.035, 0.035, 0.012, 14), '#f2c23a', { p: [0.06, 0.02, 0.21], r: [Math.PI / 2 - 0.3, 0, 0] }, { aWing: 0, aHead: 0 });
  const extra = b.build();
  return mergeBird(g, extra);
}

import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
function mergeBird(a, b2) {
  const g = mergeGeometries([a, b2], false);
  g.computeBoundingSphere();
  return g;
}

export const BIRD_TYPES = ['crow', 'pigeon', 'fatcrow', 'magpie', 'raven', 'armored', 'ninja', 'mafia', 'buzzard', 'golden', 'seagull'];
export function birdGeoType(t) {
  if (t === 'fatcrow' || t === 'armored' || t === 'ninja' || t === 'mafia') return t;
  return t;
}
