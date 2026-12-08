// Geometry toolkit: build merged, vertex-colored meshes from primitives.
import * as THREE from 'three';
import { mergeGeometries, mergeVertices } from 'three/examples/jsm/utils/BufferGeometryUtils.js';

const _c = new THREE.Color();
const _v = new THREE.Vector3();
const _n = new THREE.Vector3();
const _m = new THREE.Matrix4();
const _q = new THREE.Quaternion();
const _e = new THREE.Euler();
const _s = new THREE.Vector3();

export function col(hex) { return _c.set(hex).clone(); }

// Linear blend of two colors
export function mix(a, b, t) { return new THREE.Color(a).lerp(new THREE.Color(b), t); }

/**
 * Builder collects transformed, colored primitive geometries and merges them.
 * Custom per-vertex attributes are supported (e.g. wing weights for birds,
 * skinIndex/skinWeight for characters).
 */
export class Builder {
  constructor(customAttrs = {}) {
    this.parts = [];
    this.custom = customAttrs; // name -> itemSize
  }
  /**
   * @param geo BufferGeometry (consumed)
   * @param color hex | THREE.Color | fn(pos, normal) -> color
   * @param tf {p:[x,y,z], r:[x,y,z], s:number|[x,y,z], q:Quaternion, m:Matrix4}
   * @param extra {attrName: number|array|fn(pos,normal)->number|array}
   * @param opts {flat:boolean}
   */
  add(geo, color, tf = {}, extra = {}, opts = {}) {
    let g = geo.index ? geo.toNonIndexed() : geo;
    if (g !== geo) geo.dispose();
    // keep only position + normal
    for (const k of Object.keys(g.attributes)) if (k !== 'position' && k !== 'normal') g.deleteAttribute(k);
    if (!g.attributes.normal) g.computeVertexNormals();
    // transform
    const m = tf.m ? tf.m.clone() : new THREE.Matrix4();
    if (!tf.m) {
      const p = tf.p || [0, 0, 0];
      const r = tf.r || [0, 0, 0];
      const s = tf.s === undefined ? [1, 1, 1] : (typeof tf.s === 'number' ? [tf.s, tf.s, tf.s] : tf.s);
      if (tf.q) _q.copy(tf.q); else _q.setFromEuler(_e.set(r[0], r[1], r[2], tf.order || 'XYZ'));
      m.compose(_v.set(p[0], p[1], p[2]), _q, _s.set(s[0], s[1], s[2]));
    }
    g.applyMatrix4(m);
    if (opts.flat) { g.deleteAttribute('normal'); g.computeVertexNormals(); }
    const pos = g.attributes.position, nor = g.attributes.normal;
    const n = pos.count;
    const colors = new Float32Array(n * 3);
    const isFn = typeof color === 'function';
    const base = isFn ? null : new THREE.Color(color);
    for (let i = 0; i < n; i++) {
      let c = base;
      if (isFn) {
        _v.fromBufferAttribute(pos, i); _n.fromBufferAttribute(nor, i);
        c = color(_v, _n, i);
        if (!(c instanceof THREE.Color)) c = _c.set(c);
      }
      colors[i * 3] = c.r; colors[i * 3 + 1] = c.g; colors[i * 3 + 2] = c.b;
    }
    g.setAttribute('color', new THREE.BufferAttribute(colors, 3));
    for (const name in this.custom) {
      const size = this.custom[name];
      const arr = new Float32Array(n * size);
      const val = extra[name];
      for (let i = 0; i < n; i++) {
        let v = val;
        if (typeof val === 'function') { _v.fromBufferAttribute(pos, i); _n.fromBufferAttribute(nor, i); v = val(_v, _n, i); }
        if (v === undefined) v = 0;
        if (size === 1) arr[i] = typeof v === 'number' ? v : v[0];
        else for (let k = 0; k < size; k++) arr[i * size + k] = (typeof v === 'number') ? (k === 0 ? v : 0) : (v[k] || 0);
      }
      g.setAttribute(name, new THREE.BufferAttribute(arr, size));
    }
    this.parts.push(g);
    return g;
  }
  build(indexed = true) {
    if (!this.parts.length) return new THREE.BufferGeometry();
    let g = mergeGeometries(this.parts, false);
    for (const p of this.parts) p.dispose();
    this.parts = [];
    if (indexed) g = mergeVertices(g, 1e-5);
    g.computeBoundingSphere();
    g.computeBoundingBox();
    return g;
  }
}

const _X = new THREE.Vector3(), _Y = new THREE.Vector3(), _Z = new THREE.Vector3(), _U = new THREE.Vector3();
/**
 * Matrix mapping a primitive built along local +Y (centered at origin) onto
 * the segment a->b. Local Z is aligned to `up` (useful for flattened shapes).
 * sy: scale along the segment (set to length for unit-height primitives).
 */
export function alignM(a, b, sx = 1, sz = 1, up = [0, 1, 0], sy = 1) {
  const A = new THREE.Vector3(...a), B = new THREE.Vector3(...b);
  _Y.subVectors(B, A); _Y.normalize();
  _U.set(up[0], up[1], up[2]).normalize();
  if (Math.abs(_U.dot(_Y)) > 0.98) _U.set(1, 0, 0);
  if (Math.abs(_U.dot(_Y)) > 0.98) _U.set(0, 0, 1);
  _X.crossVectors(_Y, _U).normalize();
  _Z.crossVectors(_X, _Y).normalize();
  const m = new THREE.Matrix4().makeBasis(_X, _Y, _Z);
  m.multiply(new THREE.Matrix4().makeScale(sx, sy, sz));
  m.setPosition(A.add(B).multiplyScalar(0.5));
  return m;
}
export function dist(a, b) { return Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]); }
/** capsule spanning a->b with radius r (flattened by sz) */
export function capsuleAB(a, b, r, segs = 8) {
  const L = Math.max(0.0001, dist(a, b));
  return capsule(r, L, 3, segs);
}

// ---------------------------------------------------------------- shapes
export const sphere = (r = 1, w = 16, h = 12) => new THREE.SphereGeometry(r, w, h);
export const box = (x = 1, y = 1, z = 1) => new THREE.BoxGeometry(x, y, z);
export const cyl = (rt = 1, rb = 1, h = 1, seg = 12, open = false) => new THREE.CylinderGeometry(rt, rb, h, seg, 1, open);
export const cone = (r = 1, h = 1, seg = 12) => new THREE.ConeGeometry(r, h, seg);
export const torus = (r = 1, t = 0.2, rs = 8, ts = 16, arc = Math.PI * 2) => new THREE.TorusGeometry(r, t, rs, ts, arc);
export const capsule = (r = 0.5, len = 1, cs = 6, rs = 12) => new THREE.CapsuleGeometry(r, len, cs, rs);
export const ico = (r = 1, d = 1) => new THREE.IcosahedronGeometry(r, d);
export const dodeca = (r = 1, d = 0) => new THREE.DodecahedronGeometry(r, d);

/** Rounded box (soft cartoon look). */
export function rbox(w, h, d, r = 0.05, seg = 2) {
  r = Math.min(r, w / 2 - 1e-4, h / 2 - 1e-4, d / 2 - 1e-4);
  const g = new THREE.BoxGeometry(w, h, d, seg * 2 + 1, seg * 2 + 1, seg * 2 + 1);
  const pos = g.attributes.position;
  const hw = w / 2 - r, hh = h / 2 - r, hd = d / 2 - r;
  const v = new THREE.Vector3(), inner = new THREE.Vector3();
  for (let i = 0; i < pos.count; i++) {
    v.fromBufferAttribute(pos, i);
    inner.set(THREE.MathUtils.clamp(v.x, -hw, hw), THREE.MathUtils.clamp(v.y, -hh, hh), THREE.MathUtils.clamp(v.z, -hd, hd));
    const d2 = v.clone().sub(inner);
    if (d2.lengthSq() > 1e-10) d2.normalize().multiplyScalar(r);
    v.copy(inner).add(d2);
    pos.setXYZ(i, v.x, v.y, v.z);
  }
  g.computeVertexNormals();
  return g;
}

/** Lathe from [ [r,y], ... ] profile. */
export function lathe(profile, seg = 20, phiStart = 0, phiLen = Math.PI * 2) {
  return new THREE.LatheGeometry(profile.map(p => new THREE.Vector2(p[0], p[1])), seg, phiStart, phiLen);
}

/** Tube along points with per-point radius. Returns geometry with caps. */
export function tube(points, radii, radial = 10, capEnds = true) {
  const pts = points.map(p => (p.isVector3 ? p : new THREE.Vector3(p[0], p[1], p[2])));
  const n = pts.length;
  const positions = [], indices = [];
  // compute frames (parallel transport)
  const tangents = [], normals = [], binormals = [];
  for (let i = 0; i < n; i++) {
    const t = new THREE.Vector3();
    if (i === 0) t.subVectors(pts[1], pts[0]);
    else if (i === n - 1) t.subVectors(pts[n - 1], pts[n - 2]);
    else t.subVectors(pts[i + 1], pts[i - 1]);
    tangents.push(t.normalize());
  }
  let nrm = new THREE.Vector3(0, 0, 1);
  if (Math.abs(tangents[0].dot(nrm)) > 0.9) nrm.set(1, 0, 0);
  nrm = new THREE.Vector3().crossVectors(tangents[0], nrm).normalize();
  for (let i = 0; i < n; i++) {
    if (i > 0) {
      const axis = new THREE.Vector3().crossVectors(tangents[i - 1], tangents[i]);
      const len = axis.length();
      if (len > 1e-6) {
        axis.normalize();
        const ang = Math.acos(THREE.MathUtils.clamp(tangents[i - 1].dot(tangents[i]), -1, 1));
        nrm.applyAxisAngle(axis, ang);
      }
    }
    normals.push(nrm.clone());
    binormals.push(new THREE.Vector3().crossVectors(tangents[i], nrm).normalize());
  }
  const r = (i) => (typeof radii === 'number' ? radii : radii[i]);
  for (let i = 0; i < n; i++) {
    for (let j = 0; j <= radial; j++) {
      const a = (j / radial) * Math.PI * 2;
      const cx = Math.cos(a) * r(i), cy = Math.sin(a) * r(i);
      const p = pts[i].clone().addScaledVector(normals[i], cx).addScaledVector(binormals[i], cy);
      positions.push(p.x, p.y, p.z);
    }
  }
  for (let i = 0; i < n - 1; i++) for (let j = 0; j < radial; j++) {
    const a = i * (radial + 1) + j, b = a + radial + 1;
    indices.push(a, b, a + 1, b, b + 1, a + 1);
  }
  if (capEnds) {
    const capStart = positions.length / 3; positions.push(pts[0].x, pts[0].y, pts[0].z);
    for (let j = 0; j < radial; j++) indices.push(capStart, j + 1, j);
    const capEnd = positions.length / 3; positions.push(pts[n - 1].x, pts[n - 1].y, pts[n - 1].z);
    const o = (n - 1) * (radial + 1);
    for (let j = 0; j < radial; j++) indices.push(capEnd, o + j, o + j + 1);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  g.setIndex(indices);
  g.computeVertexNormals();
  return g;
}

/** A leaf: tapered, slightly cupped & curved blade. Length along +Y, width along X. */
export function leaf(len = 1, wid = 0.3, curl = 0.3, segs = 6, cup = 0.15, tipFn) {
  const positions = [], indices = [];
  const cols = 3;
  for (let i = 0; i <= segs; i++) {
    const t = i / segs;
    const w = (tipFn ? tipFn(t) : Math.sin(Math.PI * Math.pow(t, 0.75))) * wid * 0.5;
    const y = t * len;
    const z = curl * t * t * len;
    for (let j = 0; j < cols; j++) {
      const u = (j / (cols - 1)) * 2 - 1;
      positions.push(u * w, y - Math.abs(u) * cup * w * 0.3 * 0, z + (1 - u * u) * -cup * w);
    }
  }
  for (let i = 0; i < segs; i++) for (let j = 0; j < cols - 1; j++) {
    const a = i * cols + j, b = a + cols;
    indices.push(a, b, a + 1, b, b + 1, a + 1);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  g.setIndex(indices);
  g.computeVertexNormals();
  return g;
}

/** Flat polygon (extruded) from 2D points. */
export function extrude(points2d, depth = 0.05, bevel = 0.01) {
  const shape = new THREE.Shape(points2d.map(p => new THREE.Vector2(p[0], p[1])));
  const g = new THREE.ExtrudeGeometry(shape, { depth, bevelEnabled: bevel > 0, bevelSize: bevel, bevelThickness: bevel, bevelSegments: 1, curveSegments: 6 });
  g.translate(0, 0, -depth / 2);
  return g;
}

/** Deform geometry vertices with fn(v) in place. */
export function deform(g, fn) {
  const pos = g.attributes.position;
  const v = new THREE.Vector3();
  for (let i = 0; i < pos.count; i++) { v.fromBufferAttribute(pos, i); fn(v, i); pos.setXYZ(i, v.x, v.y, v.z); }
  g.computeVertexNormals();
  return g;
}

/** Simple value noise for vertex jitter */
export function hash3(x, y, z) {
  const s = Math.sin(x * 127.1 + y * 311.7 + z * 74.7) * 43758.5453;
  return s - Math.floor(s);
}
export function jitter(g, amt = 0.05, seed = 0) {
  return deform(g, (v) => {
    const h = hash3(Math.round(v.x * 100) + seed, Math.round(v.y * 100), Math.round(v.z * 100));
    const k = (h - 0.5) * 2 * amt;
    v.multiplyScalar(1 + k);
  });
}

/** Gradient color function along an axis. */
export function gradY(c0, c1, y0, y1) {
  const a = new THREE.Color(c0), b = new THREE.Color(c1);
  return (p) => a.clone().lerp(b, THREE.MathUtils.clamp((p.y - y0) / (y1 - y0), 0, 1));
}

export { THREE };
