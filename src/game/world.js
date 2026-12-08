// World: sky, terrain with dirt roads, farm buildings, trees, grass, clouds,
// pond, decorations and time-of-day lighting.
import * as THREE from 'three';
import { G, rand } from './ctx.js';
import { MAT } from '../core/materials.js';
import * as P from '../models/props.js';
import { Builder, sphere, cyl, hash3 } from '../models/geo.js';

export const FIELD = { cols: 6, rows: 8, step: 2.2, x0: -5.5, zSouth: 7.7 };
export const FENCE = { x: 8.2, zMin: -10.4, zMax: 10.4 };

const ROADS = [
  [[70, -34], [40, -24], [22, -16], [14, -8], [13.5, 2], [15, 12], [10, 21], [-4, 23], [-16, 18], [-20, 8], [-17, -4]],
  [[-17, -4], [-13, -4]],
  [[14, -8], [8, -14], [0, -16], [-8, -20]],
  [[-16, 18], [-24, 20]],
  [[15, 12], [21, 22]],
];

function distSeg(px, pz, a, b) {
  const dx = b[0] - a[0], dz = b[1] - a[1];
  const t = Math.max(0, Math.min(1, ((px - a[0]) * dx + (pz - a[1]) * dz) / (dx * dx + dz * dz)));
  return Math.hypot(px - (a[0] + dx * t), pz - (a[1] + dz * t));
}
export function roadDist(x, z) {
  let d = 1e9;
  for (const r of ROADS) for (let i = 0; i < r.length - 1; i++) d = Math.min(d, distSeg(x, z, r[i], r[i + 1]));
  return d;
}
function noise2(x, z) {
  return Math.sin(x * 0.05 + Math.sin(z * 0.03) * 2) * 0.5 + Math.sin(z * 0.07 + x * 0.02) * 0.3 + Math.sin((x + z) * 0.13) * 0.2;
}
export function heightAt(x, z) {
  const r = Math.hypot(x, z);
  if (r < 52) return 0;
  const k = THREE.MathUtils.smoothstep(r, 52, 130);
  return k * (6 + noise2(x, z) * 5) + Math.max(0, r - 160) * 0.15;
}

export class World {
  constructor(scene) {
    this.scene = scene;
    this.colliders = [];   // {minX,maxX,minZ,maxZ}
    this.stations = {};    // id -> {pos, r}
    this.anim = [];        // things to animate
    this.clouds = [];
    this.build();
  }

  addCollider(cx, cz, hw, hd) { this.colliders.push({ minX: cx - hw, maxX: cx + hw, minZ: cz - hd, maxZ: cz + hd }); }

  place(obj, x, z, rotY = 0, y = 0) { obj.position.set(x, y === null ? heightAt(x, z) : y, z); obj.rotation.y = rotY; this.scene.add(obj); return obj; }
  placeGeo(geo, x, z, rotY = 0, s = 1, mat = MAT.toon, shadow = true) {
    const m = new THREE.Mesh(geo, mat); m.castShadow = shadow; m.receiveShadow = true;
    m.position.set(x, heightAt(x, z), z); m.rotation.y = rotY; m.scale.setScalar(s); this.scene.add(m); return m;
  }

  build() {
    const S = this.scene;
    // ---------------- sky dome
    this.skyUniforms = { top: { value: new THREE.Color('#29b6f0') }, mid: { value: new THREE.Color('#7fd8f6') }, horizon: { value: new THREE.Color('#d4f6ff') }, sunDir: { value: new THREE.Vector3(0.3, 0.6, -0.5).normalize() }, sunCol: { value: new THREE.Color('#fff7d6') } };
    const sky = new THREE.Mesh(new THREE.SphereGeometry(900, 32, 16), new THREE.ShaderMaterial({
      uniforms: this.skyUniforms, side: THREE.BackSide, depthWrite: false, fog: false,
      vertexShader: 'varying vec3 vDir; void main(){ vDir = normalize(position); vec4 p = projectionMatrix * modelViewMatrix * vec4(position,1.0); gl_Position = p.xyww; }',
      fragmentShader: `uniform vec3 top; uniform vec3 mid; uniform vec3 horizon; uniform vec3 sunDir; uniform vec3 sunCol; varying vec3 vDir;
        void main(){ float h = clamp(vDir.y, -0.2, 1.0);
          vec3 c = mix(horizon, mid, smoothstep(0.0, 0.18, h)); c = mix(c, top, smoothstep(0.18, 0.75, h));
          float s = max(dot(normalize(vDir), sunDir), 0.0);
          c += sunCol * (pow(s, 600.0) * 2.5 + pow(s, 24.0) * 0.25);
          if (h < 0.0) c = mix(horizon, horizon * 0.85, smoothstep(0.0, -0.2, h));
          gl_FragColor = vec4(c, 1.0); }`,
    }));
    sky.frustumCulled = false; sky.renderOrder = -10;
    S.add(sky); this.sky = sky;

    // ---------------- lights
    this.hemi = new THREE.HemisphereLight('#d6f1ff', '#7aa84a', 1.9);
    S.add(this.hemi);
    this.sun = new THREE.DirectionalLight('#fff3d6', 2.9);
    this.sun.castShadow = true;
    const sh = this.sun.shadow;
    sh.mapSize.set(2048, 2048);
    sh.camera.left = -55; sh.camera.right = 55; sh.camera.top = 55; sh.camera.bottom = -55; sh.camera.near = 1; sh.camera.far = 220;
    sh.bias = -0.0006; sh.normalBias = 0.04;
    S.add(this.sun); S.add(this.sun.target);
    S.fog = new THREE.Fog('#c4eef8', 90, 420);

    // ---------------- terrain (far) + farm ground (near, high-res)
    this.buildTerrain();

    // ---------------- buildings
    const house = P.farmhouse(); this.place(house, -22, -4, Math.PI / 2, 0); this.house = house;
    this.addCollider(-22, -4, 3.6, 4.4); this.addCollider(-17.2, -4, 1.6, 4.7);
    this.chimney = house.localToWorld(house.userData.chimney.clone());

    const barn = P.barn(); this.place(barn, -6, -32, 0, 0); this.addCollider(-6, -32, 4.8, 6.3);
    const stall = P.marketStall(); this.place(stall, 15.5, -8, -Math.PI / 2, 0); this.addCollider(15.5, -8, 1.0, 2.0);
    this.stations.market = { pos: new THREE.Vector3(13.4, 0, -8), r: 3.4, label: 'Dottie\'s Market', key: 'market' };
    this.stallPos = new THREE.Vector3(16.6, 0, -8);

    const armory = P.armoryShed(); this.place(armory, -17, 13, Math.PI / 2, 0);
    this.addCollider(-17.0, 13, 2.2, 2.7);
    this.stations.armory = { pos: new THREE.Vector3(-13.6, 0, 13), r: 3.6, label: 'Armory', key: 'armory' };

    const pump = P.waterPump(); this.place(pump, -11.5, 2, Math.PI / 2, 0); this.addCollider(-11.5, 2, 0.8, 0.8);
    this.stations.pump = { pos: new THREE.Vector3(-11.5, 0, 2), r: 3.0, label: 'Water Pump', key: 'pump' };
    this.pump2 = P.waterPump(); this.place(this.pump2, 4, 12.6, 0, 0); this.pump2.visible = false;

    const tower = P.waterTower(); this.place(tower, 12, -27, 0.3, 0); this.addCollider(12, -27, 2, 2);
    const mill = P.windmill(); this.place(mill, 30, -20, -0.6, 0); this.anim.push({ t: 'rotor', o: mill.userData.rotor });
    const coop = P.coop(); this.place(coop, -27, 21, 0.4, 0); this.addCollider(-27, 21, 1.5, 1.2);
    const out = P.outhouse(); this.place(out, -31, -15, 1.2, 0); this.addCollider(-31, -15, 0.8, 0.8);
    this.coopPos = new THREE.Vector3(-25, 0, 24);

    // signposts
    this.place(P.signpost('ARMORY →'), -9.5, 10.5, 0.3, 0);
    this.place(P.signpost('← MARKET'), 10.2, -3.5, -0.4, 0);

    // ---------------- field fence (white pickets) with gates
    this.buildFence();
    // cow pen + pig mud
    this.buildPens();

    // ---------------- props
    const hay = P.hayBale(false), hayR = P.hayBale(true), barrel = P.barrel(), crate = P.crate(), tire = P.tire(), logs = P.logPile();
    for (const [g, x, z, r] of [[hayR, -12, -27, 0.2], [hayR, -14, -25, 1.0], [hay, 2, -27, 0.1], [hay, 2.3, -26.2, 0.3], [hay, 19, 4, 0.5], [hay, 19.5, 5, 0.2], [hay, -20, 7.5, 1.4],
      [barrel, 18.5, -11.2, 0], [barrel, 19.3, -10.4, 0.5], [barrel, -13.8, 16.4, 0], [crate, 17.8, -5.2, 0.3], [crate, 18.4, -4.2, 0.9], [crate, -12.5, 9, 0.2], [tire, 20, 9, 0], [tire, 20.4, 9.3, 0.4], [logs, -24, 9, 0.2], [logs, 4, -24, 1.2],
      [P.mailbox(), 12.4, 4.5, -1.2], [P.wheelbarrow(), 9.5, 11.5, 0.7]]) {
      this.placeGeo(g, x, z, r);
    }
    this.addCollider(-24, 9, 1, 1); this.addCollider(19.2, 4.5, 0.8, 1.0);

    // ---------------- pond
    this.buildPond(-40, 30);

    // ---------------- vegetation
    this.buildTrees();
    this.buildGrass();
    this.buildClouds();
    this.buildMountains();
  }

  buildTerrain() {
    const S = this.scene;
    const grassA = new THREE.Color('#6cc13c'), grassB = new THREE.Color('#9ad94a'), grassC = new THREE.Color('#4fa83a');
    const dirt = new THREE.Color('#d98f4e'), dirtD = new THREE.Color('#c27a3c'), field = new THREE.Color('#a8622e');
    const colorAt = (x, z, far) => {
      const n = hash3(Math.floor(x * 0.5), 0, Math.floor(z * 0.5));
      const big = noise2(x * 1.7, z * 1.7);
      let c = grassA.clone().lerp(grassB, THREE.MathUtils.clamp(0.5 + big * 0.6, 0, 1)).lerp(grassC, n * 0.25);
      if (!far) {
        const rd = roadDist(x, z);
        if (rd < 2.6) c.lerp(dirt.clone().lerp(dirtD, n * 0.5), THREE.MathUtils.smoothstep(2.6 - rd, 0, 0.8));
        // field dirt rectangle
        const fx = Math.abs(x) - 7.3, fz = Math.max(z - 9.2, -9.4 - z);
        const fd = Math.max(fx, fz);
        if (fd < 0.6) c.lerp(field.clone().lerp(dirtD, n * 0.3), THREE.MathUtils.smoothstep(0.6 - fd, 0, 0.6));
        // around buildings: worn dirt
        for (const [bx, bz, r] of [[-17, 13, 4.5], [15.5, -8, 4.5], [-11.5, 2, 2.6], [17, 8, 4], [-27, 21, 4]]) {
          const d = Math.hypot(x - bx, z - bz);
          if (d < r) c.lerp(dirt, THREE.MathUtils.smoothstep(r - d, 0, 1.5) * 0.6);
        }
      }
      return c;
    };
    // far terrain
    const far = new THREE.PlaneGeometry(1400, 1400, 140, 140); far.rotateX(-Math.PI / 2);
    const fp = far.attributes.position; const fc = new Float32Array(fp.count * 3);
    for (let i = 0; i < fp.count; i++) {
      const x = fp.getX(i), z = fp.getZ(i);
      const r = Math.hypot(x, z);
      fp.setY(i, r < 62 ? -0.05 : heightAt(x, z));
      const c = colorAt(x, z, true); fc[i * 3] = c.r; fc[i * 3 + 1] = c.g; fc[i * 3 + 2] = c.b;
    }
    far.setAttribute('color', new THREE.BufferAttribute(fc, 3)); far.computeVertexNormals();
    const farM = new THREE.Mesh(far, MAT.toon); farM.receiveShadow = true; S.add(farM);
    // near ground
    const seg = G.quality === 'low' ? 124 : G.quality === 'medium' ? 164 : 210;
    const near = new THREE.PlaneGeometry(124, 124, seg, seg); near.rotateX(-Math.PI / 2);
    const np = near.attributes.position; const nc = new Float32Array(np.count * 3);
    for (let i = 0; i < np.count; i++) {
      const x = np.getX(i), z = np.getZ(i);
      const c = colorAt(x, z, false); nc[i * 3] = c.r; nc[i * 3 + 1] = c.g; nc[i * 3 + 2] = c.b;
    }
    near.setAttribute('color', new THREE.BufferAttribute(nc, 3)); near.computeVertexNormals();
    const nearM = new THREE.Mesh(near, MAT.toon); nearM.receiveShadow = true; S.add(nearM);
    this.ground = nearM;
  }

  buildFence() {
    const geo = P.picketFenceGeo(2.4);
    const segs = [];
    const { x: X, zMin, zMax } = FENCE;
    const gate = (a) => Math.abs(a) < 1.7;
    for (let x = -X + 1.2; x < X; x += 2.4) { if (!gate(x)) { segs.push([x, zMax, 0]); segs.push([x, zMin, Math.PI]); } }
    for (let z = zMin + 1.2; z < zMax; z += 2.4) { if (!gate(z)) { segs.push([X, z, Math.PI / 2]); segs.push([-X, z, -Math.PI / 2]); } }
    const im = new THREE.InstancedMesh(geo, MAT.toon, segs.length);
    const m = new THREE.Matrix4(), q = new THREE.Quaternion();
    segs.forEach(([x, z, r], i) => { m.compose(new THREE.Vector3(x, 0, z), q.setFromAxisAngle(new THREE.Vector3(0, 1, 0), r), new THREE.Vector3(1, 1, 1)); im.setMatrixAt(i, m); });
    im.castShadow = true; im.receiveShadow = true;
    this.scene.add(im);
    for (const [x, z, r] of segs) {
      if (Math.abs(r) < 0.1 || Math.abs(r - Math.PI) < 0.1) this.addCollider(x, z, 1.2, 0.15);
      else this.addCollider(x, z, 0.15, 1.2);
    }
  }

  buildPens() {
    const geo = P.railFenceGeo(3);
    const segs = [];
    const pen = (cx, cz, w, d) => {
      for (let x = cx - w / 2 + 1.5; x < cx + w / 2; x += 3) { segs.push([x, cz - d / 2, 0]); segs.push([x, cz + d / 2, 0]); }
      for (let z = cz - d / 2 + 1.5; z < cz + d / 2; z += 3) { segs.push([cx - w / 2, z, Math.PI / 2]); segs.push([cx + w / 2, z, Math.PI / 2]); }
      this.addCollider(cx, cz - d / 2, w / 2, 0.2); this.addCollider(cx, cz + d / 2, w / 2, 0.2);
      this.addCollider(cx - w / 2, cz, 0.2, d / 2); this.addCollider(cx + w / 2, cz, 0.2, d / 2);
    };
    pen(26, 26, 12, 9);
    pen(-26, 27, 9, 6);
    const im = new THREE.InstancedMesh(geo, MAT.toon, segs.length);
    const m = new THREE.Matrix4(), q = new THREE.Quaternion();
    segs.forEach(([x, z, r], i) => { m.compose(new THREE.Vector3(x, 0, z), q.setFromAxisAngle(new THREE.Vector3(0, 1, 0), r), new THREE.Vector3(1, 1, 1)); im.setMatrixAt(i, m); });
    im.castShadow = true; this.scene.add(im);
    this.cowPen = { x: 26, z: 26, w: 12, d: 9 };
    this.chickenRun = { x: -26, z: 27, w: 9, d: 6 };
    // mud puddle for the pig
    const mud = new THREE.Mesh(new THREE.CircleGeometry(2.5, 24), new THREE.MeshToonMaterial({ color: '#7a5232' }));
    mud.rotation.x = -Math.PI / 2; mud.position.set(29, 0.02, 28); mud.scale.set(1, 0.7, 1); this.scene.add(mud);
  }

  buildPond(px, pz) {
    const water = new THREE.Mesh(new THREE.CircleGeometry(7, 40), new THREE.MeshToonMaterial({ color: '#4fc8e8', transparent: true, opacity: 0.92 }));
    water.rotation.x = -Math.PI / 2; water.position.set(px, 0.06, pz); water.scale.set(1.3, 1, 1);
    this.scene.add(water); this.water = water;
    const b = new Builder();
    for (let i = 0; i < 26; i++) {
      const a = i / 26 * Math.PI * 2; const r = 7 + Math.sin(i * 3) * 0.3;
      b.add(sphere(0.5 + hash3(i, 1, 2) * 0.5, 7, 5), (p, n) => new THREE.Color('#9aa0a0').lerp(new THREE.Color('#d8dcd8'), Math.max(0, n.y)), { p: [px + Math.cos(a) * r * 1.3, 0.1, pz + Math.sin(a) * r], s: [1, 0.5, 1] }, {}, { flat: true });
    }
    for (let i = 0; i < 7; i++) {
      const a = i * 0.9, r = 2 + (i % 3) * 1.4;
      b.add(cyl(0.45, 0.45, 0.03, 12), '#4aa83a', { p: [px + Math.cos(a) * r * 1.3, 0.1, pz + Math.sin(a) * r] });
      if (i % 2) b.add(sphere(0.12, 8, 6), '#ffb8d8', { p: [px + Math.cos(a) * r * 1.3, 0.18, pz + Math.sin(a) * r] });
    }
    for (let i = 0; i < 9; i++) { const a = i * 0.7 + 2; b.add(cyl(0.03, 0.03, 1.4, 4), '#5a8a3a', { p: [px + Math.cos(a) * 9, 0.7, pz + Math.sin(a) * 6.5] }); b.add(cyl(0.07, 0.07, 0.35, 6), '#7a4a2a', { p: [px + Math.cos(a) * 9, 1.4, pz + Math.sin(a) * 6.5] }); }
    const m = new THREE.Mesh(b.build(), MAT.toon); m.castShadow = true; this.scene.add(m);
    this.addCollider(px, pz, 8.5, 6.5);
  }

  buildTrees() {
    const types = [
      { geo: P.treeRound(1, 1), n: 70 }, { geo: P.treeRound(4, 1.3), n: 60 }, { geo: P.treeRound(9, 0.85), n: 50 },
      { geo: P.treePine(2, 1.2), n: 70 }, { geo: P.treePoplar(3, 1.1), n: 60 }, { geo: P.bush(3), n: 70, near: true }, { geo: P.bush(5), n: 50, near: true },
      { geo: P.rock(2, 1), n: 30, near: true, mat: MAT.toon }, { geo: P.rock(7, 1.8), n: 25 },
    ];
    const m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), sc = new THREE.Vector3(), pos = new THREE.Vector3();
    const blocked = (x, z) => {
      if (Math.abs(x) < 12 && z > -14 && z < 14) return true;
      if (roadDist(x, z) < 4) return true;
      for (const c of this.colliders) if (x > c.minX - 3 && x < c.maxX + 3 && z > c.minZ - 3 && z < c.maxZ + 3) return true;
      if (Math.hypot(x - 26, z - 26) < 9 || Math.hypot(x + 26, z - 27) < 7 || Math.hypot(x - 40, z - 30) < 4) return true;
      return false;
    };
    let seed = 1;
    const rnd = () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };
    this.treeColliders = [];
    for (const t of types) {
      const im = new THREE.InstancedMesh(t.geo, t.mat || (t.near ? MAT.toon : MAT.tree), t.n);
      let k = 0, guard = 0;
      while (k < t.n && guard++ < 5000) {
        const a = rnd() * Math.PI * 2;
        const r = t.near ? 22 + rnd() * 50 : 34 + Math.pow(rnd(), 0.8) * 150;
        const x = Math.cos(a) * r, z = Math.sin(a) * r;
        if (blocked(x, z)) continue;
        const s = (t.near ? 0.7 : 0.8) + rnd() * 0.7;
        m4.compose(pos.set(x, heightAt(x, z) - 0.1, z), q.setFromAxisAngle(sc.set(0, 1, 0), rnd() * 6.28), sc.set(s, s * (0.85 + rnd() * 0.3), s));
        im.setMatrixAt(k++, m4);
        if (r < 60 && !t.near) this.treeColliders.push({ x, z, r: 0.5 * s });
      }
      im.count = k;
      im.castShadow = true; im.receiveShadow = true;
      this.scene.add(im);
    }
    for (const t of this.treeColliders) this.addCollider(t.x, t.z, t.r, t.r);
    // flower patches
    const fl = P.flowerPatch(2), fl2 = P.flowerPatch(5);
    for (const g of [fl, fl2]) {
      const im = new THREE.InstancedMesh(g, MAT.plant, 40);
      let k = 0, guard = 0;
      while (k < 40 && guard++ < 2000) {
        const a = rnd() * 6.28, r = 12 + rnd() * 45; const x = Math.cos(a) * r, z = Math.sin(a) * r;
        if (blocked(x, z) && !(Math.abs(x) > 9 || Math.abs(z) > 11)) continue;
        if (roadDist(x, z) < 3) continue;
        m4.compose(pos.set(x, 0, z), q.setFromAxisAngle(sc.set(0, 1, 0), rnd() * 6), sc.set(1, 1, 1)); im.setMatrixAt(k++, m4);
      }
      im.count = k; this.scene.add(im);
    }
  }

  buildGrass() {
    const geo = P.grassTuftGeo();
    const N = G.quality === 'low' ? 1200 : G.quality === 'medium' ? 2500 : 3600;
    const im = new THREE.InstancedMesh(geo, MAT.grass, N);
    const m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), sc = new THREE.Vector3(), pos = new THREE.Vector3();
    let k = 0, guard = 0;
    while (k < N && guard++ < N * 6) {
      const x = (Math.random() - 0.5) * 120, z = (Math.random() - 0.5) * 120;
      if (Math.abs(x) < 8.8 && Math.abs(z) < 11) continue;
      if (roadDist(x, z) < 2.4) continue;
      let bad = false;
      for (const c of this.colliders) if (x > c.minX && x < c.maxX && z > c.minZ && z < c.maxZ) { bad = true; break; }
      if (bad) continue;
      const s = 0.7 + Math.random() * 0.9;
      m4.compose(pos.set(x, 0, z), q.setFromAxisAngle(sc.set(0, 1, 0), Math.random() * 6.28), sc.set(s, s, s));
      im.setMatrixAt(k++, m4);
    }
    im.count = k;
    im.receiveShadow = true;
    this.scene.add(im);
  }

  buildClouds() {
    const mat = new THREE.MeshBasicMaterial({ vertexColors: true, fog: false });
    for (let i = 0; i < 16; i++) {
      const c = new THREE.Mesh(P.cloudGeo(i + 1), mat);
      const a = (i / 16) * Math.PI * 2 + rand(-0.2, 0.2), r = rand(160, 320);
      c.position.set(Math.cos(a) * r, rand(55, 110), Math.sin(a) * r);
      c.scale.setScalar(rand(1.6, 3.2)); c.scale.y *= 0.75;
      c.lookAt(0, c.position.y, 0);
      this.scene.add(c); this.clouds.push(c);
    }
  }

  buildMountains() {
    const b = new Builder();
    for (let i = 0; i < 26; i++) {
      const a = (i / 26) * Math.PI * 2, r = 380 + hash3(i, 2, 3) * 120;
      const h = 60 + hash3(i, 5, 1) * 90;
      const g = new THREE.ConeGeometry(70 + hash3(i, 1, 1) * 60, h, 7, 3);
      b.add(g, (p, n) => new THREE.Color('#7ab0a8').lerp(new THREE.Color('#c8e0d8'), Math.max(0, (p.y) / h + 0.5) * 0.6), { p: [Math.cos(a) * r, h / 2 - 5, Math.sin(a) * r], r: [0, i, 0] }, {}, { flat: true });
    }
    for (let i = 0; i < 9; i++) {
      const a = (i / 9) * Math.PI * 2 + 0.3, r = 190 + hash3(i, 7, 7) * 40;
      const g = P.cliff(i + 3, 6);
      const m = new THREE.Mesh(g, MAT.toon);
      m.position.set(Math.cos(a) * r, heightAt(Math.cos(a) * r, Math.sin(a) * r) - 2, Math.sin(a) * r);
      m.rotation.y = -a + Math.PI / 2;
      this.scene.add(m);
    }
    const mm = new THREE.Mesh(b.build(), MAT.toon);
    this.scene.add(mm);
  }

  /** Time of day 0..1 (morning -> evening) */
  setTimeOfDay(t, weather = 0) {
    const elev = Math.sin(Math.PI * (0.12 + t * 0.76)) * 62 + 6;
    const az = -0.6 + t * 1.8;
    const e = THREE.MathUtils.degToRad(elev);
    const dir = new THREE.Vector3(Math.sin(az) * Math.cos(e), Math.sin(e), -Math.cos(az) * Math.cos(e) * 0.8).normalize();
    this.sunDir = dir;
    this.skyUniforms.sunDir.value.copy(dir);
    const warm = Math.max(0, 1 - Math.sin(Math.PI * t) * 1.6);
    const sunC = new THREE.Color('#fff4e0').lerp(new THREE.Color('#ffb070'), warm * 0.8);
    const dim = 1 - weather * 0.45;
    this.sun.color.copy(sunC);
    this.sun.intensity = (2.3 + Math.sin(Math.PI * t) * 0.8) * dim;
    this.hemi.intensity = 1.75 * (1 - weather * 0.25);
    const top = new THREE.Color('#29b6f0').lerp(new THREE.Color('#4a7ad8'), warm * 0.7);
    const mid = new THREE.Color('#7fd8f6').lerp(new THREE.Color('#e8a8c8'), warm * 0.55);
    const hor = new THREE.Color('#d4f6ff').lerp(new THREE.Color('#ffc890'), warm * 0.75);
    const grey = new THREE.Color('#9aa8b4');
    this.skyUniforms.top.value.copy(top.lerp(grey, weather * 0.7));
    this.skyUniforms.mid.value.copy(mid.lerp(grey, weather * 0.7));
    this.skyUniforms.horizon.value.copy(hor.lerp(new THREE.Color('#c0c8d0'), weather * 0.7));
    this.skyUniforms.sunCol.value.copy(sunC).multiplyScalar(dim);
    this.scene.fog.color.copy(this.skyUniforms.horizon.value).lerp(new THREE.Color('#bfe6ee'), 0.3);
  }

  update(dt, playerPos) {
    for (const a of this.anim) if (a.t === 'rotor') a.o.rotation.z += dt * 1.6;
    for (const c of this.clouds) { c.position.x += dt * 1.5; if (c.position.x > 340) c.position.x = -340; }
    // keep shadow camera centered on the player
    const d = this.sunDir || new THREE.Vector3(0.3, 0.8, -0.4);
    const cx = Math.round(playerPos.x / 4) * 4, cz = Math.round(playerPos.z / 4) * 4;
    this.sun.position.set(cx + d.x * 100, d.y * 100, cz + d.z * 100);
    this.sun.target.position.set(cx, 0, cz);
  }

  /** Simple circle-vs-AABB push out. */
  collide(pos, radius = 0.4) {
    for (const c of this.colliders) {
      const nx = Math.max(c.minX, Math.min(pos.x, c.maxX));
      const nz = Math.max(c.minZ, Math.min(pos.z, c.maxZ));
      const dx = pos.x - nx, dz = pos.z - nz;
      const d2 = dx * dx + dz * dz;
      if (d2 < radius * radius) {
        if (d2 > 1e-8) { const d = Math.sqrt(d2); pos.x = nx + dx / d * radius; pos.z = nz + dz / d * radius; }
        else { // inside: push out along shortest axis
          const l = pos.x - c.minX, r = c.maxX - pos.x, t = pos.z - c.minZ, b = c.maxZ - pos.z;
          const m = Math.min(l, r, t, b);
          if (m === l) pos.x = c.minX - radius; else if (m === r) pos.x = c.maxX + radius; else if (m === t) pos.z = c.minZ - radius; else pos.z = c.maxZ + radius;
        }
      }
    }
    const R = 75; const rr = Math.hypot(pos.x, pos.z);
    if (rr > R) { pos.x *= R / rr; pos.z *= R / rr; }
  }
}
