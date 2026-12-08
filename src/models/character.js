// Lovable chunky farm folk — each character is ONE skinned mesh with a
// real skeleton, so limbs bend smoothly at shoulders/elbows/knees (no
// "lego" seams). Rest pose: standing, arms slightly out (A-pose).
import * as THREE from 'three';
import { Builder, sphere, cyl, capsule, torus, cone, lathe, tube, rbox, alignM, dist, box } from './geo.js';
import { toon } from '../core/materials.js';

// bone indices
export const B = {
  root: 0, hips: 1, spine: 2, chest: 3, neck: 4, head: 5,
  uArmL: 6, fArmL: 7, handL: 8, uArmR: 9, fArmR: 10, handR: 11,
  thighL: 12, shinL: 13, footL: 14, thighR: 15, shinR: 16, footR: 17, eyes: 18,
};
const BONE_DEF = [
  // name, parent, rest position (model space)
  ['root', -1, [0, 0, 0]],
  ['hips', 0, [0, 0.6, 0]],
  ['spine', 1, [0, 0.74, 0]],
  ['chest', 2, [0, 0.9, 0]],
  ['neck', 3, [0, 1.06, 0]],
  ['head', 4, [0, 1.12, 0]],
  ['uArmL', 3, [0.25, 0.99, 0]],
  ['fArmL', 6, [0.33, 0.78, 0.02]],
  ['handL', 7, [0.37, 0.59, 0.05]],
  ['uArmR', 3, [-0.25, 0.99, 0]],
  ['fArmR', 9, [-0.33, 0.78, 0.02]],
  ['handR', 10, [-0.37, 0.59, 0.05]],
  ['thighL', 1, [0.115, 0.56, 0]],
  ['shinL', 12, [0.12, 0.32, 0.015]],
  ['footL', 13, [0.12, 0.1, 0]],
  ['thighR', 1, [-0.115, 0.56, 0]],
  ['shinR', 15, [-0.12, 0.32, 0.015]],
  ['footR', 16, [-0.12, 0.1, 0]],
  ['eyes', 5, [0, 1.362, 0.2]],
];
const BP = BONE_DEF.map(b => b[2]);

const rigid = (i) => ({ skinIndex: [i, 0, 0, 0], skinWeight: [1, 0, 0, 0] });
const ss = (e0, e1, x) => { const t = THREE.MathUtils.clamp((x - e0) / (e1 - e0), 0, 1); return t * t * (3 - 2 * t); };
function blend2(a, b, t) { return { skinIndex: [a, b, 0, 0], skinWeight: [1 - t, t, 0, 0] }; }

/** torso weights: hips -> spine -> chest by height */
function torsoW(p) {
  if (p.y < 0.74) { const t = ss(0.6, 0.74, p.y); return [[B.hips, B.spine, 0, 0], [1 - t, t, 0, 0]]; }
  const t = ss(0.78, 0.92, p.y); return [[B.spine, B.chest, 0, 0], [1 - t, t, 0, 0]];
}

function addSkinned(b, geo, color, tf, wfn) {
  b.add(geo, color, tf, {
    skinIndex: (p) => wfn(p).skinIndex || wfn(p)[0],
    skinWeight: (p) => wfn(p).skinWeight || wfn(p)[1],
  });
}
function addRigid(b, geo, color, tf, bone) {
  const r = rigid(bone);
  b.add(geo, color, tf, { skinIndex: r.skinIndex, skinWeight: r.skinWeight });
}

/** limb tube along joint chain [a, j, c] with radii, blended weights at joint */
function limb(b, pts, radii, colorFn, boneA, boneB, jointIdx) {
  const P = pts.map(p => new THREE.Vector3(...p));
  // densify
  const dense = [], dr = [];
  for (let i = 0; i < P.length - 1; i++) {
    const steps = 6;
    for (let k = 0; k < steps; k++) {
      const t = k / steps;
      dense.push(P[i].clone().lerp(P[i + 1], t));
      dr.push(THREE.MathUtils.lerp(radii[i], radii[i + 1], t));
    }
  }
  dense.push(P[P.length - 1].clone()); dr.push(radii[radii.length - 1]);
  const g = tube(dense, dr, 14, true);
  const J = P[jointIdx];
  const dirA = P[jointIdx].clone().sub(P[0]).normalize();
  const dirB = P[P.length - 1].clone().sub(P[jointIdx]).normalize();
  const bis = dirA.clone().add(dirB).normalize();
  const fn = (p) => {
    const d = p.clone().sub(J).dot(bis);
    const t = ss(-0.05, 0.05, d);
    return { skinIndex: [boneA, boneB, 0, 0], skinWeight: [1 - t, t, 0, 0] };
  };
  b.add(g, colorFn, {}, { skinIndex: (p) => fn(p).skinIndex, skinWeight: (p) => fn(p).skinWeight });
}

/** Chunky cartoon hand (palm + 4 fingers + thumb), hanging down along -Y. */
function hand(b, wrist, side, skin, bone, glove) {
  const c = glove || skin;
  const [x, y, z] = wrist;
  addRigid(b, sphere(1, 12, 10), c, { p: [x + side * 0.005, y - 0.06, z], s: [0.06, 0.075, 0.04] }, bone);
  for (let i = 0; i < 4; i++) {
    const fz = z + 0.03 - i * 0.02;
    const a = [x + side * 0.012, y - 0.1, fz], e = [x + side * 0.024, y - 0.16 + Math.abs(i - 1.5) * 0.01, fz + 0.014];
    addRigid(b, capsule(0.02, dist(a, e), 3, 8), c, { m: alignM(a, e) }, bone);
  }
  const t0 = [x - side * 0.02, y - 0.05, z + 0.035], t1 = [x - side * 0.04, y - 0.105, z + 0.065];
  addRigid(b, capsule(0.021, dist(t0, t1), 3, 8), c, { m: alignM(t0, t1) }, bone);
}

/** Boot: rounded toe, sole, laces hint. */
function boot(b, ankle, side, col, soleCol, bone, shinBone) {
  const [x, , z] = ankle;
  addRigid(b, sphere(1, 14, 10), col, { p: [x, 0.075, z + 0.04], s: [0.088, 0.075, 0.14] }, bone);
  addRigid(b, rbox(0.17, 0.035, 0.3, 0.015), soleCol, { p: [x, 0.018, z + 0.04] }, bone);
  addRigid(b, sphere(1, 10, 8), new THREE.Color(col).multiplyScalar(1.12), { p: [x, 0.1, z + 0.1], s: [0.06, 0.04, 0.06] }, bone);
  // shaft rises into the pants cuff — weighted to shin to stay attached
  addRigid(b, cyl(0.082, 0.088, 0.12, 14), col, { p: [x, 0.13, z] }, shinBone);
}

const SKIN = { light: '#ffcfa8', tan: '#e9a878', brown: '#b8754a', dark: '#7a4a2e', rosy: '#ffc0a0' };

/**
 * Character spec examples (see CAST below):
 * { skin, shirt, shirt2 (plaid), pants, shoes, hair, hat:{type,color,band}, beard, mustache, glasses, apron, skirt,
 *   overalls, suspenders, belly, sleeves:'long'|'short', eyesColor, brows }
 */
export function buildCharacter(spec) {
  const b = new Builder({ skinIndex: 4, skinWeight: 4 });
  const skin = new THREE.Color(spec.skin || SKIN.light);
  const skinShade = skin.clone().multiplyScalar(0.92);
  const belly = spec.belly || 1.0;
  const shirt = new THREE.Color(spec.shirt);
  const shirt2 = spec.shirt2 ? new THREE.Color(spec.shirt2) : null;
  const pants = new THREE.Color(spec.pants);
  const plaid = () => shirt;

  // ---------------- torso (lathe) with clothing zones
  const prof = [[0.0, 0.47], [0.17, 0.48], [0.215, 0.52], [0.26, 0.6], [0.285 * belly, 0.7], [0.29 * belly, 0.79], [0.275, 0.9], [0.245, 0.99], [0.19, 1.04], [0.11, 1.08], [0.085, 1.13], [0.0, 1.14]];
  // densify the profile so clothing color edges stay crisp
  const dprof = [];
  for (let i = 0; i < prof.length - 1; i++) for (let k = 0; k < 5; k++) {
    const t = k / 5; dprof.push([prof[i][0] + (prof[i + 1][0] - prof[i][0]) * t, prof[i][1] + (prof[i + 1][1] - prof[i][1]) * t]);
  }
  dprof.push(prof[prof.length - 1]);
  const torsoG = lathe(dprof, 26);
  torsoG.scale(1, 1, 0.86);
  const waist = spec.waist || 0.62;
  const torsoCol = (p) => {
    // belt
    if (p.y > waist - 0.02 && p.y < waist + 0.03 && !spec.overalls && !spec.dress) return new THREE.Color(spec.belt || '#4a2e1c');
    if (p.y < waist) return spec.dress ? new THREE.Color(spec.dress) : pants;
    if (spec.overalls) {
      // bib on front, straps over shoulders
      const front = p.z > 0.05;
      if (front && Math.abs(p.x) < 0.17 && p.y < 0.93) return pants;
      if (Math.abs(Math.abs(p.x) - 0.12) < 0.035 && p.y > 0.85) return pants;
      if (p.z < -0.05 && Math.abs(p.x) < 0.15 && p.y < 0.82) return pants;
    }
    if (spec.dress && p.y < 0.95) return new THREE.Color(spec.dress);
    if (p.y > 1.03) return skin;
    if (spec.vneck && p.z > 0.1 && p.y > 0.95 && Math.abs(p.x) < (p.y - 0.95) * 1.2) return skin;
    return plaid(p);
  };
  b.add(torsoG, torsoCol, {}, { skinIndex: (p) => torsoW(p)[0], skinWeight: (p) => torsoW(p)[1] });

  // shirt details: breast pockets + buttons
  if (!spec.overalls && !spec.dress && !spec.apron) {
    for (const sd of [-1, 1]) addRigid(b, rbox(0.085, 0.075, 0.02, 0.008), shirt.clone().multiplyScalar(0.9), { p: [sd * 0.11, 0.9, 0.235 * Math.max(1, belly * 0.98)], r: [-0.25, sd * 0.35, 0] }, B.chest);
    for (let i = 0; i < 3; i++) addRigid(b, cyl(0.013, 0.013, 0.01, 8), spec.buttons || '#f2efe6', { p: [0, 0.98 - i * 0.12, 0.25 * (i === 2 ? belly : 1) + 0.01 - i * 0.0], r: [Math.PI / 2 - 0.3 + i * 0.25, 0, 0] }, i === 2 ? B.spine : B.chest);
  }
  // overalls details: pocket + buttons
  if (spec.overalls) {
    addRigid(b, rbox(0.14, 0.09, 0.02, 0.01), pants.clone().multiplyScalar(0.88), { p: [0, 0.83, 0.25 * belly] }, B.chest);
    for (const s of [-1, 1]) addRigid(b, cyl(0.022, 0.022, 0.015, 10), '#ffd34a', { p: [s * 0.12, 0.9, 0.235], r: [Math.PI / 2 - 0.4, 0, 0] }, B.chest);
  }
  if (spec.suspenders) {
    for (const s of [-1, 1]) {
      const pts = [[s * 0.11, waist, 0.25 * belly], [s * 0.12, 0.82, 0.255 * belly], [s * 0.13, 0.97, 0.18], [s * 0.13, 1.02, 0.0], [s * 0.11, 0.95, -0.2], [s * 0.09, waist, -0.22]];
      const g = tube(pts, 0.016, 6, true);
      g.scale(1.01, 1, 1.04);
      b.add(g, spec.suspenders, {}, { skinIndex: (p) => torsoW(p)[0], skinWeight: (p) => torsoW(p)[1] });
      addRigid(b, cyl(0.02, 0.02, 0.012, 10), '#e8e0c0', { p: [s * 0.11, waist + 0.02, 0.255 * belly], r: [Math.PI / 2, 0, 0] }, B.hips);
    }
  }
  if (spec.apron) {
    const ap = lathe([[0.3 * belly, 0.42], [0.3 * belly, 0.46], [0.3 * belly, 0.48], [0.3 * belly, 0.6], [0.3 * belly, 0.75], [0.29, 0.88], [0.27, 0.97]], 16, -0.75, 1.5);
    ap.scale(1, 1, 0.9);
    // lathe phi=0 points to +Z? LatheGeometry rotates around Y starting at +Z... ensure front
    b.add(ap, (p) => {
      const base = new THREE.Color(spec.apron);
      if (spec.apronDots && p.y < 0.47) return new THREE.Color(spec.apronDots);
      return base;
    }, {}, { skinIndex: (p) => torsoW(p)[0], skinWeight: (p) => torsoW(p)[1] });
    // apron pocket
    addRigid(b, rbox(0.16, 0.08, 0.02, 0.01), new THREE.Color(spec.apron).multiplyScalar(0.9), { p: [0, 0.55, 0.29 * belly] }, B.hips);
  }
  if (spec.skirt) {
    const sk = lathe([[0.27, 0.66], [0.3, 0.55], [0.34, 0.42], [0.37, 0.3], [0.36, 0.28]], 24);
    sk.scale(1, 1, 0.9);
    b.add(sk, (p) => (Math.sin(Math.atan2(p.x, p.z) * 9) > 0.7 ? new THREE.Color(spec.skirt).multiplyScalar(0.9) : new THREE.Color(spec.skirt)), {}, { skinIndex: [B.hips, 0, 0, 0], skinWeight: [1, 0, 0, 0] });
  }
  if (spec.coat) {
    // long coat tails + lapels
    const ct = lathe([[0.3, 0.62], [0.31, 0.5], [0.315, 0.38]], 20, Math.PI * 0.62, Math.PI * 0.76);
    ct.scale(1, 1, 0.9);
    b.add(ct, spec.coat, {}, { skinIndex: [B.hips, 0, 0, 0], skinWeight: [1, 0, 0, 0] });
    for (const s of [-1, 1]) addRigid(b, box(0.06, 0.2, 0.02), new THREE.Color(spec.coat).multiplyScalar(0.85), { p: [s * 0.07, 0.95, 0.225], r: [-0.25, 0, s * 0.35] }, B.chest);
  }
  if (spec.tie) {
    addRigid(b, cone(0.05, 0.22, 4), spec.tie, { p: [0, 0.89, 0.25], r: [Math.PI, 0, 0], s: [1, 1, 0.3] }, B.chest);
    addRigid(b, sphere(0.032, 8, 6), spec.tie, { p: [0, 1.0, 0.22] }, B.chest);
  }
  if (spec.scarf) {
    addRigid(b, torus(0.13, 0.05, 8, 18), spec.scarf, { p: [0, 1.06, 0.01], r: [Math.PI / 2, 0, 0], s: [1, 0.9, 1] }, B.chest);
  }
  // collar
  if (!spec.scarf && !spec.dress) for (const s of [-1, 1]) {
    addRigid(b, cone(0.07, 0.11, 3), spec.collar || plaid(new THREE.Vector3(0, 1, 0)), { p: [s * 0.075, 1.035, 0.13], r: [0.9, s * 0.6, s * 0.4], s: [1, 1, 0.3] }, B.chest);
  }

  // ---------------- arms (smooth skinned tubes)
  const sleeveLong = spec.sleeves !== 'short';
  for (const side of [1, -1]) {
    const sh = [side * 0.19, 1.0, 0], el = [side * 0.33, 0.78, 0.02], wr = [side * 0.37, 0.6, 0.05];
    const elbowY = 0.78;
    const armCol = (p) => {
      if (sleeveLong) {
        if (p.y < 0.625) return skin;
        if (p.y < 0.655) return new THREE.Color(spec.cuff || shirt).multiplyScalar(0.92);
        return plaid(p);
      }
      return p.y > 0.86 ? plaid(p) : skin;
    };
    const ua = side > 0 ? B.uArmL : B.uArmR, fa = side > 0 ? B.fArmL : B.fArmR, hb = side > 0 ? B.handL : B.handR;
    limb(b, [sh, el, wr], [0.092, 0.075, 0.06], armCol, ua, fa, 1);
    // sleeve edge ring
    if (!sleeveLong) addRigid(b, torus(0.088, 0.016, 6, 16), plaid(new THREE.Vector3()), { m: alignM([side * 0.255, 0.885, 0.006], [side * 0.27, 0.86, 0.01]).multiply(new THREE.Matrix4().makeRotationX(Math.PI / 2)) }, ua);
    else addRigid(b, torus(0.064, 0.014, 6, 16), new THREE.Color(spec.cuff || shirt).multiplyScalar(0.92), { m: alignM([side * 0.363, 0.645, 0.044], [side * 0.366, 0.635, 0.046]).multiply(new THREE.Matrix4().makeRotationX(Math.PI / 2)) }, fa);
    // shoulder fill (keeps the shoulder round and attached)
    addSkinned(b, sphere(0.1, 14, 10), plaid, { p: [side * 0.2, 0.985, 0], s: [1, 0.9, 0.95] }, () => ({ skinIndex: [B.chest, ua, 0, 0], skinWeight: [0.5, 0.5, 0, 0] }));
    hand(b, wr, side, skin, hb, spec.gloves);
  }

  // ---------------- legs (smooth skinned tubes) + boots
  for (const side of [1, -1]) {
    const hip = [side * 0.115, 0.64, 0], kn = [side * 0.12, 0.32, 0.015], an = [side * 0.12, 0.13, 0];
    const th = side > 0 ? B.thighL : B.thighR, sh = side > 0 ? B.shinL : B.shinR, ft = side > 0 ? B.footL : B.footR;
    const legCol = (p) => (spec.shorts && p.y < 0.4 ? skin : (spec.socks && p.y < 0.24 ? new THREE.Color(spec.socks) : pants));
    limb(b, [hip, kn, an], [0.118, 0.098, 0.088], legCol, th, sh, 1);
    if (!spec.skirt) addRigid(b, torus(0.092, 0.018, 6, 16), pants.clone().multiplyScalar(0.9), { p: [side * 0.12, 0.2, 0.004], r: [Math.PI / 2, 0, 0] }, sh);
    boot(b, an, side, spec.shoes || '#6b4226', spec.sole || '#3a2618', ft, sh);
  }

  // ---------------- head
  const H = B.head;
  const hy = 1.35;
  const headCol = (p, n) => skin.clone().lerp(skinShade, Math.max(0, -n.y) * 0.6);
  addRigid(b, sphere(0.27, 28, 22), headCol, { p: [0, hy, 0], s: [1, 0.96, 0.95] }, H);
  addRigid(b, sphere(0.2, 20, 16), headCol, { p: [0, hy - 0.11, 0.07], s: [1.12, 0.9, 1] }, H); // jaw/cheeks
  addRigid(b, cyl(0.11, 0.13, 0.14, 16), skin, { p: [0, 1.08, -0.01] }, B.neck); // neck
  // ears
  for (const s of [-1, 1]) {
    addRigid(b, sphere(1, 12, 10), headCol, { p: [s * 0.262, hy - 0.01, -0.01], s: [0.035, 0.075, 0.06] }, H);
    addRigid(b, sphere(1, 10, 8), skin.clone().multiplyScalar(0.82), { p: [s * 0.275, hy - 0.01, 0.0], s: [0.012, 0.045, 0.035] }, H);
  }
  // nose — big and friendly
  const noseC = skin.clone().lerp(new THREE.Color('#ff8a7a'), spec.rosyNose ? 0.35 : 0.12);
  addRigid(b, sphere(spec.noseSize || 0.072, 16, 12), noseC, { p: [0, hy - 0.04, 0.265], s: [1, 0.92, 0.95] }, H);
  // cheeks blush
  for (const s of [-1, 1]) addRigid(b, sphere(0.05, 10, 8), skin.clone().lerp(new THREE.Color('#ff7a7a'), 0.32), { p: [s * 0.15, hy - 0.08, 0.2], s: [1, 0.7, 0.4] }, H);
  // eyes (blink via eyes bone)
  const E = B.eyes;
  for (const s of [-1, 1]) {
    const ex = s * 0.098, ey = hy + 0.012, ez = 0.222;
    addRigid(b, sphere(0.068, 18, 14), '#ffffff', { p: [ex, ey, ez], s: [1, 1.22, 0.62], r: [0, s * 0.28, 0] }, E);
    addRigid(b, sphere(0.036, 14, 10), spec.eyes || '#3a2a1e', { p: [ex - s * 0.006, ey - 0.008, ez + 0.036], s: [1, 1.15, 0.6], r: [0, s * 0.2, 0] }, E);
    addRigid(b, sphere(0.02, 10, 8), '#0e0b0a', { p: [ex - s * 0.006, ey - 0.008, ez + 0.045], s: [1, 1.15, 0.5] }, E);
    addRigid(b, sphere(0.011, 6, 5), '#ffffff', { p: [ex - s * 0.018, ey + 0.012, ez + 0.055] }, E);
    // upper lid (gives a friendly half-lidded look)
    if (spec.lids !== false) addRigid(b, new THREE.SphereGeometry(0.071, 16, 8, 0, Math.PI * 2, 0, Math.PI * 0.36), skin.clone().multiplyScalar(0.96), { p: [ex, ey, ez], s: [1.03, 1.24, 0.66], r: [0.18, s * 0.28, 0] }, E);
    // eyebrows
    const bc = spec.brows || spec.hair || '#5a3a22';
    const bw = spec.browSize || 0.024;
    addRigid(b, capsule(bw, 0.075, 3, 8), bc, { p: [ex, ey + 0.098, ez + 0.022], r: [0.2, 0, Math.PI / 2 + s * (spec.browTilt || 0.15)] }, H);
  }
  // mouth: smile arc
  addRigid(b, torus(0.055, 0.013, 6, 14, Math.PI * 0.85), '#7a2e2e', { p: [0, hy - 0.125, 0.235], r: [0.25, 0, Math.PI + Math.PI * 0.075] }, H);
  if (spec.tooth) addRigid(b, rbox(0.03, 0.025, 0.01, 0.004), '#ffffff', { p: [0.0, hy - 0.168, 0.247], r: [0.25, 0, 0] }, H);

  // facial hair
  if (spec.mustache) {
    const mc = spec.mustache;
    for (const s of [-1, 1]) {
      addRigid(b, capsule(0.038, 0.08, 4, 10), mc, { m: alignM([s * 0.015, hy - 0.085, 0.27], [s * 0.115, hy - 0.115, 0.22], 1, 0.75, [0, 0, 1]) }, H);
      addRigid(b, sphere(0.036, 10, 8), mc, { p: [s * 0.125, hy - 0.125, 0.21] }, H);
    }
  }
  if (spec.beard) {
    addRigid(b, sphere(1, 18, 14), (p, n) => new THREE.Color(spec.beard).lerp(new THREE.Color(spec.beard).multiplyScalar(0.8), Math.max(0, -n.y)), { p: [0, hy - 0.17, 0.11], s: [0.21, 0.17, 0.17] }, H);
    for (const s of [-1, 1]) addRigid(b, sphere(1, 12, 10), spec.beard, { p: [s * 0.17, hy - 0.08, 0.06], s: [0.08, 0.13, 0.12] }, H);
  }
  // hair
  if (spec.hair) {
    const hc = spec.hair;
    if (spec.hairStyle === 'bun') {
      addRigid(b, sphere(0.285, 24, 16, 0, Math.PI * 2, 0, Math.PI * 0.55), hc, { p: [0, hy + 0.01, -0.01] }, H);
      addRigid(b, sphere(0.12, 14, 12), hc, { p: [0, hy + 0.24, -0.12] }, H);
      addRigid(b, cyl(0.008, 0.008, 0.3, 6), '#e0b04a', { p: [0.0, hy + 0.27, -0.12], r: [0, 0, 1.0] }, H);
    } else if (spec.hairStyle === 'pigtails') {
      addRigid(b, new THREE.SphereGeometry(0.285, 24, 16, 0, Math.PI * 2, 0, Math.PI * 0.5), hc, { p: [0, hy + 0.012, -0.01] }, H);
      for (const s of [-1, 1]) {
        addRigid(b, sphere(0.1, 12, 10), hc, { p: [s * 0.3, hy - 0.06, -0.05] }, H);
        addRigid(b, sphere(0.085, 12, 10), hc, { p: [s * 0.33, hy - 0.18, -0.06] }, H);
        addRigid(b, torus(0.045, 0.018, 6, 12), spec.ribbon || '#ff5a8a', { p: [s * 0.29, hy + 0.04, -0.04], r: [0, Math.PI / 2, 0] }, H);
      }
      // bangs
      for (let i = 0; i < 5; i++) addRigid(b, sphere(0.06, 10, 8), hc, { p: [(i - 2) * 0.07, hy + 0.2, 0.17 - Math.abs(i - 2) * 0.02] }, H);
    } else {
      // side + back tufts (under a hat)
      for (const s of [-1, 1]) {
        addRigid(b, sphere(1, 12, 10), hc, { p: [s * 0.22, hy + 0.06, -0.06], s: [0.07, 0.1, 0.12] }, H);
        addRigid(b, sphere(1, 12, 10), hc, { p: [s * 0.16, hy + 0.04, -0.17], s: [0.09, 0.1, 0.1] }, H);
      }
      addRigid(b, sphere(1, 14, 10), hc, { p: [0, hy + 0.02, -0.2], s: [0.16, 0.12, 0.1] }, H);
      if (!spec.hat) addRigid(b, new THREE.SphereGeometry(0.28, 22, 14, 0, Math.PI * 2, 0, Math.PI * 0.42), hc, { p: [0, hy + 0.015, -0.015] }, H);
    }
  }
  // glasses
  if (spec.glasses) {
    for (const s of [-1, 1]) {
      addRigid(b, torus(0.075, 0.011, 6, 18), spec.glasses, { p: [s * 0.098, hy + 0.012, 0.275] }, H);
      addRigid(b, cyl(0.072, 0.072, 0.004, 16), '#dff4ff', { p: [s * 0.098, hy + 0.012, 0.277], r: [Math.PI / 2, 0, 0] }, H);
      addRigid(b, capsule(0.008, 0.2, 2, 5), spec.glasses, { m: alignM([s * 0.17, hy + 0.02, 0.255], [s * 0.255, hy + 0.03, 0.05]) }, H);
    }
    addRigid(b, capsule(0.009, 0.04, 2, 5), spec.glasses, { m: alignM([-0.025, hy + 0.03, 0.29], [0.025, hy + 0.03, 0.29]) }, H);
  }
  // hats
  const hat = spec.hat;
  if (hat) {
    const hc = new THREE.Color(hat.color);
    if (hat.type === 'trucker') {
      addRigid(b, new THREE.SphereGeometry(0.29, 24, 14, 0, Math.PI * 2, 0, Math.PI * 0.5), (p) => (p.z > 0.05 ? hc : new THREE.Color(hat.mesh || '#f2efe6')), { p: [0, hy + 0.115, -0.01], s: [1, 0.82, 1] }, H);
      addRigid(b, cyl(0.2, 0.21, 0.022, 20, false), hc, { p: [0, hy + 0.125, 0.25], r: [0.12, 0, 0], s: [1, 1, 0.78] }, H);
      addRigid(b, sphere(0.025, 8, 6), hc, { p: [0, hy + 0.355, -0.01] }, H);
      if (hat.patch) addRigid(b, cyl(0.075, 0.075, 0.012, 16), hat.patch, { p: [0, hy + 0.245, 0.215], r: [Math.PI / 2 - 0.75, 0, 0] }, H);
    } else if (hat.type === 'bucket') {
      addRigid(b, lathe([[0.0, 0.2], [0.2, 0.2], [0.27, 0.1], [0.3, 0.0], [0.4, -0.06], [0.41, -0.075], [0.0, -0.075]], 26), (p) => (p.y > hy + 0.11 && p.y < hy + 0.15 ? new THREE.Color(hat.band || hc).multiplyScalar(0.85) : hc), { p: [0, hy + 0.12, -0.01] }, H);
    } else if (hat.type === 'straw') {
      const weave = (p) => (Math.sin(p.x * 70 + p.z * 70) > 0.2 ? hc : hc.clone().multiplyScalar(0.88));
      addRigid(b, lathe([[0.0, 0.2], [0.17, 0.19], [0.22, 0.08], [0.24, 0.0], [0.48, -0.02], [0.5, -0.04], [0.0, -0.04]], 28), weave, { p: [0, hy + 0.13, -0.01] }, H);
      addRigid(b, cyl(0.243, 0.243, 0.05, 26, true), hat.band || '#3a6fd8', { p: [0, hy + 0.16, -0.01] }, H);
    } else if (hat.type === 'bowler') {
      addRigid(b, new THREE.SphereGeometry(0.24, 22, 14, 0, Math.PI * 2, 0, Math.PI * 0.5), hc, { p: [0, hy + 0.12, -0.01], s: [1, 0.95, 1] }, H);
      addRigid(b, lathe([[0.24, 0.0], [0.34, 0.02], [0.35, 0.04], [0.24, 0.02]], 24), hc, { p: [0, hy + 0.11, -0.01] }, H);
      addRigid(b, cyl(0.243, 0.243, 0.04, 22, true), hat.band || '#2a2a2a', { p: [0, hy + 0.14, -0.01] }, H);
    } else if (hat.type === 'bandana') {
      addRigid(b, new THREE.SphereGeometry(0.29, 22, 12, 0, Math.PI * 2, 0, Math.PI * 0.45), hc, { p: [0, hy + 0.1, -0.01] }, H);
      addRigid(b, sphere(0.06, 8, 6), hc, { p: [0, hy + 0.12, -0.28] }, H);
    } else if (hat.type === 'beanie') {
      addRigid(b, new THREE.SphereGeometry(0.295, 22, 14, 0, Math.PI * 2, 0, Math.PI * 0.52), (p) => (Math.sin(p.y * 90) > 0 ? hc : hc.clone().multiplyScalar(0.9)), { p: [0, hy + 0.11, -0.01], s: [1, 0.95, 1] }, H);
      addRigid(b, torus(0.29, 0.04, 8, 24), hc.clone().multiplyScalar(0.9), { p: [0, hy + 0.12, -0.01], r: [Math.PI / 2, 0, 0] }, H);
      addRigid(b, sphere(0.075, 10, 8), hat.pom || '#ffffff', { p: [0, hy + 0.4, -0.01] }, H);
    }
  }
  if (spec.flower) {
    for (let i = 0; i < 5; i++) {
      const a = (i / 5) * Math.PI * 2;
      addRigid(b, sphere(0.03, 8, 6), spec.flower, { p: [0.2 + Math.cos(a) * 0.035, hy + 0.2 + Math.sin(a) * 0.035, 0.12] }, H);
    }
    addRigid(b, sphere(0.022, 8, 6), '#ffd23a', { p: [0.2, hy + 0.2, 0.125] }, H);
  }

  const geo = b.build();
  return makeSkinned(geo, spec);
}

function makeSkinned(geo, spec) {
  const bones = BONE_DEF.map(([name]) => { const bn = new THREE.Bone(); bn.name = name; return bn; });
  BONE_DEF.forEach(([, parent, pos], i) => {
    const pp = parent >= 0 ? BONE_DEF[parent][2] : [0, 0, 0];
    bones[i].position.set(pos[0] - pp[0], pos[1] - pp[1], pos[2] - pp[2]);
    if (parent >= 0) bones[parent].add(bones[i]);
  });
  const mat = spec._mat || (makeSkinned._mat || (makeSkinned._mat = toon({ rim: 0.2, key: 'char' })));
  const mesh = new THREE.SkinnedMesh(geo, mat);
  mesh.add(bones[0]);
  mesh.updateMatrixWorld(true);
  const skeleton = new THREE.Skeleton(bones);
  mesh.bind(skeleton);
  mesh.castShadow = true;
  mesh.frustumCulled = false;
  const root = new THREE.Group();
  root.add(mesh);
  const rig = new Rig(root, mesh, bones, spec);
  return rig;
}

/** Procedural animation rig */
export class Rig {
  constructor(root, mesh, bones, spec) {
    this.root = root; this.mesh = mesh; this.bones = bones; this.spec = spec;
    this.t = Math.random() * 10;
    this.walk = 0; // 0..1 blend
    this.phase = 0;
    this.blinkT = 1 + Math.random() * 3;
    this.pose = 'idle';
    this.lookYaw = 0; this.lookPitch = 0;
    this.talk = 0;
    this.base = bones.map(b => b.position.clone());
  }
  update(dt, speed = 0) {
    const b = this.bones;
    this.t += dt;
    const target = THREE.MathUtils.clamp(speed / 2.2, 0, 1);
    this.walk += (target - this.walk) * Math.min(1, dt * 6);
    this.phase += dt * (4 + speed * 2.6) * (this.walk > 0.02 ? 1 : 0);
    const w = this.walk, ph = this.phase, t = this.t;
    const s = Math.sin(ph), c = Math.cos(ph);
    // reset rotations
    for (const bn of b) bn.rotation.set(0, 0, 0);
    b[B.hips].position.copy(this.base[B.hips]);
    // breathing + walk bob
    const breathe = Math.sin(t * 1.8) * 0.012;
    b[B.hips].position.y += Math.abs(s) * 0.04 * w - 0.01 * w;
    b[B.chest].rotation.x = breathe - 0.03 * w;
    b[B.spine].rotation.y = s * 0.1 * w;
    b[B.hips].rotation.y = -s * 0.08 * w;
    b[B.hips].rotation.z = c * 0.03 * w;
    // legs
    b[B.thighL].rotation.x = -s * 0.65 * w;
    b[B.thighR].rotation.x = s * 0.65 * w;
    b[B.shinL].rotation.x = Math.max(0, s) * 0.9 * w + 0.02;
    b[B.shinR].rotation.x = Math.max(0, -s) * 0.9 * w + 0.02;
    b[B.footL].rotation.x = -Math.max(0, -s) * 0.3 * w;
    b[B.footR].rotation.x = -Math.max(0, s) * 0.3 * w;
    // arms swing
    b[B.uArmL].rotation.x = s * 0.6 * w;
    b[B.uArmR].rotation.x = -s * 0.6 * w;
    b[B.uArmL].rotation.z = 0.08 + Math.sin(t * 1.8) * 0.02;
    b[B.uArmR].rotation.z = -0.08 - Math.sin(t * 1.8) * 0.02;
    b[B.fArmL].rotation.x = -0.25 - Math.max(0, s) * 0.3 * w;
    b[B.fArmR].rotation.x = -0.25 - Math.max(0, -s) * 0.3 * w;
    // head
    b[B.head].rotation.y = this.lookYaw + Math.sin(t * 0.7) * 0.06;
    b[B.head].rotation.x = this.lookPitch + Math.sin(t * 1.8 + 1) * 0.02 + this.talk * Math.sin(t * 14) * 0.05;
    b[B.neck].rotation.x = -0.03;
    // poses
    const P = this.pose;
    if (P === 'wave') {
      b[B.uArmL].rotation.z = 2.5; b[B.uArmL].rotation.x = 0;
      b[B.fArmL].rotation.z = 0.4 + Math.sin(t * 9) * 0.45; b[B.fArmL].rotation.x = 0;
    } else if (P === 'carry' || P === 'pie') {
      for (const [u, f, sd] of [[B.uArmL, B.fArmL, 1], [B.uArmR, B.fArmR, -1]]) {
        b[u].rotation.x = -0.55; b[u].rotation.z = sd * 0.15;
        b[f].rotation.x = -1.1; b[f].rotation.z = -sd * 0.25;
      }
    } else if (P === 'clipboard') {
      b[B.uArmR].rotation.x = -0.4; b[B.fArmR].rotation.x = -1.4; b[B.fArmR].rotation.y = 0.5;
      b[B.uArmL].rotation.x = -0.3; b[B.fArmL].rotation.x = -1.2; b[B.fArmL].rotation.y = -0.6;
    } else if (P === 'drive') {
      b[B.thighL].rotation.x = -1.45; b[B.thighR].rotation.x = -1.45;
      b[B.shinL].rotation.x = 1.45; b[B.shinR].rotation.x = 1.45;
      b[B.uArmL].rotation.x = -0.9; b[B.uArmR].rotation.x = -0.9;
      b[B.fArmL].rotation.x = -0.5; b[B.fArmR].rotation.x = -0.5;
      b[B.hips].position.y = this.base[B.hips].y - 0.0;
    } else if (P === 'sit') {
      b[B.thighL].rotation.x = -1.5; b[B.thighR].rotation.x = -1.5;
      b[B.shinL].rotation.x = 1.5; b[B.shinR].rotation.x = 1.5;
      b[B.uArmL].rotation.x = -0.3; b[B.uArmR].rotation.x = -0.3; b[B.fArmL].rotation.x = -0.9; b[B.fArmR].rotation.x = -0.9;
    } else if (P === 'cheer') {
      const k = Math.abs(Math.sin(t * 6));
      b[B.uArmL].rotation.z = 2.6; b[B.uArmR].rotation.z = -2.6;
      b[B.hips].position.y += k * 0.08;
    } else if (P === 'shrug') {
      b[B.uArmL].rotation.z = 0.5; b[B.uArmR].rotation.z = -0.5;
      b[B.fArmL].rotation.x = -1.2; b[B.fArmR].rotation.x = -1.2;
      b[B.fArmL].rotation.y = -0.8; b[B.fArmR].rotation.y = 0.8;
    } else if (P === 'scared') {
      const k = Math.sin(t * 30) * 0.05;
      b[B.uArmL].rotation.z = 2.2 + k; b[B.uArmR].rotation.z = -2.2 - k;
      b[B.fArmL].rotation.z = 0.8; b[B.fArmR].rotation.z = -0.8;
    } else if (P === 'point') {
      b[B.uArmR].rotation.x = -1.5; b[B.fArmR].rotation.x = -0.1;
    }
    // blink
    this.blinkT -= dt;
    let eyeS = 1;
    if (this.blinkT < 0.12) eyeS = Math.max(0.08, Math.abs(this.blinkT - 0.06) / 0.06);
    if (this.blinkT < 0) this.blinkT = 2 + Math.random() * 4;
    b[B.eyes].scale.set(1, eyeS, 1);
  }
}

// ---------------------------------------------------------------- CAST
export const CAST = {
  gus: { // Grandpa Gus — the delivery truck driver
    name: 'Grandpa Gus', skin: '#ffc9a0', shirt: '#2f8f83', shirt2: '#f2d06b', pants: '#b08a5a', shoes: '#5a3420', belt: '#3a2414',
    suspenders: '#c8352c', belly: 1.18, mustache: '#f4f1ea', brows: '#f4f1ea', browSize: 0.03, hair: '#e8e4dc', glasses: '#4a3a2a', rosyNose: true,
    hat: { type: 'trucker', color: '#2a7a3a', mesh: '#f7f1dc', patch: '#ffd23a' }, eyes: '#3a6a8a',
  },
  dottie: { // Dottie — market stand owner
    name: 'Dottie', skin: '#ffd6b5', shirt: '#7fd6b0', pants: '#5a4a8a', shoes: '#c8352c', sole: '#7a1f18', sleeves: 'short',
    apron: '#ff8fb0', apronDots: '#ffffff', hair: '#e2602a', hairStyle: 'pigtails', ribbon: '#ffd23a', belly: 1.0, eyes: '#2f7a3a', lids: false, browSize: 0.02, browTilt: -0.1,
  },
  mabel: { // Grandma Mabel — pie champion
    name: 'Grandma Mabel', skin: '#ffd2b8', shirt: '#b9a2e0', pants: '#8a7ab0', dress: '#8a7ab0', skirt: '#8a7ab0', apron: '#fff4dc', apronDots: '#ff8a8a', shoes: '#4a3a5a',
    hair: '#e9e6ef', hairStyle: 'bun', glasses: '#c8352c', belly: 1.12, scarf: null, eyes: '#5a4a7a', flower: '#ff6a8a', browSize: 0.018,
  },
  toby: { // Inspector Toby — clipboard enthusiast
    name: 'Inspector Toby', skin: '#f6c49c', shirt: '#f2f0ea', pants: '#6a4a32', coat: '#7a5636', tie: '#c8352c', shoes: '#2a1a12', vneck: false,
    mustache: '#3a2414', hair: '#3a2414', hat: { type: 'bowler', color: '#3a2a20', band: '#1a1410' }, belly: 1.02, eyes: '#3a2a1e', browTilt: 0.35, cuff: '#7a5636',
  },
  earl: { // Cousin Earl — farmhand
    name: 'Cousin Earl', skin: '#e9b088', shirt: '#f4f1e8', pants: '#4a7a9a', overalls: true, shoes: '#6b4226', sleeves: 'short',
    beard: '#c4622a', hair: '#c4622a', hat: { type: 'bucket', color: '#7a8a3a', band: '#5a6a2a' }, belly: 1.15, tooth: true, eyes: '#4a6a3a', browSize: 0.028,
  },
  pip: { // Pip — the kid who runs the event stand
    name: 'Pip', skin: '#c98a5e', shirt: '#ffcf3a', pants: '#3a6fd8', shoes: '#ffffff', sole: '#c8352c', sleeves: 'short', shorts: true, socks: '#ffffff',
    hair: '#2a1a12', hat: { type: 'beanie', color: '#ff5a3a', pom: '#ffd23a' }, belly: 0.95, eyes: '#2a1a12', lids: false,
  },
};
