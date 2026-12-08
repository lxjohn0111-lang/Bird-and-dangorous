import * as THREE from 'three';
import { initMaterials, MAT, U } from '../src/core/materials.js';
import { buildBird, buildBossBird } from '../src/models/birds.js';
import { buildCharacter, CAST } from '../src/models/character.js';
import { cropGeometry } from '../src/models/plants.js';
import { CROPS, GUNS, DEFENSES } from '../src/data.js';
import { buildGun, buildDefense, buildFPArm } from '../src/models/weapons.js';
import * as P from '../src/models/props.js';
const params = new URLSearchParams(location.search);
const what = params.get('m') || 'chars';
const renderer = new THREE.WebGLRenderer({ antialias: true });
renderer.setSize(innerWidth, innerHeight); renderer.setPixelRatio(1);
renderer.outputColorSpace = THREE.SRGBColorSpace;
renderer.shadowMap.enabled = true;
document.body.appendChild(renderer.domElement);
const scene = new THREE.Scene(); scene.background = new THREE.Color('#7fd3ee');
const cam = new THREE.PerspectiveCamera(35, innerWidth / innerHeight, 0.05, 100);
scene.add(new THREE.HemisphereLight('#cfefff', '#6a8a3a', 2.2));
const sun = new THREE.DirectionalLight('#fff4dc', 3.2); sun.position.set(3, 6, 5); sun.castShadow = true; scene.add(sun);
initMaterials();
const ground = new THREE.Mesh(new THREE.PlaneGeometry(40, 40), new THREE.MeshToonMaterial({ color: '#7cc44a' })); ground.rotation.x = -Math.PI / 2; ground.receiveShadow = true; scene.add(ground);
const rigs = [];
if (what === 'chars') {
  const keys = Object.keys(CAST); keys.forEach((k, i) => { const r = buildCharacter(CAST[k]); r.root.position.set((i - (keys.length - 1) / 2) * 0.9, 0, 0); scene.add(r.root); rigs.push(r); r.pose = params.get('pose') || 'idle'; });
  cam.position.set(0, 1.2, 6.2); cam.lookAt(0, 0.85, 0);
  const z = params.get('zoom'); if (z) { const i = +z; cam.position.set((i - 2.5) * 0.9, 1.35, 1.6); cam.lookAt((i - 2.5) * 0.9, 1.2, 0); }
} else if (what === 'plants') {
  const st = params.get('st');
  CROPS.forEach((c, i) => { for (let s = 0; s < 5; s++) { if (st !== null && +st !== s) continue; const m = new THREE.Mesh(cropGeometry(c.id, s), MAT.plant); m.castShadow = true; const col = st !== null ? i % 8 : s; const row = st !== null ? Math.floor(i / 8) : i; m.position.set((col - 3.5) * 1.1, 0, -row * 1.2); scene.add(m); } });
  cam.position.set(0, 3.2, 5.5); cam.lookAt(0, 0.4, -1.2);
} else if (what === 'guns') {
  const off = +(params.get('off') || 0);
  GUNS.slice(off, off + 40).forEach((g, i) => { const r = buildGun(g); r.group.rotation.y = Math.PI / 2; r.group.position.set((i % 5 - 2) * 1.4, 4.2 - Math.floor(i / 5) * 0.55, 0); r.group.scale.setScalar(1.3); scene.add(r.group); });
  scene.background = new THREE.Color('#9ad8f0'); ground.visible = false;
  cam.position.set(0, 2.3, 7.2); cam.lookAt(0, 2.3, 0);
} else if (what === 'defenses') {
  DEFENSES.forEach((d, i) => { const g = buildDefense(d); g.position.set((i % 7 - 3) * 2.6, 0, -Math.floor(i / 7) * 4); scene.add(g); });
  cam.position.set(0, 6, 12); cam.lookAt(0, 1, -3);
} else if (what === 'props') {
  const items = [P.farmhouse(), P.barn(), P.marketStall(), P.truck(), P.armoryShed(), P.waterPump(), P.waterTower(), P.windmill(), P.coop(), P.outhouse()];
  items.forEach((g, i) => { g.position.set((i % 5 - 2) * 13, 0, -Math.floor(i / 5) * 16); scene.add(g); });
  [P.treeRound(1), P.treePine(2), P.treePoplar(3), P.bush(3), P.rock(2), P.hayBale(true), P.hayBale(false), P.barrel(), P.crate(), P.logPile(), P.flowerPatch(2)].forEach((geo, i) => { const m = new THREE.Mesh(geo, MAT.toon); m.position.set((i - 5) * 3, 0, 9); scene.add(m); });
  cam.position.set(0, 22, 42); cam.lookAt(0, 0, -4); cam.fov = 50; cam.updateProjectionMatrix();
} else if (what === 'birds') {
  const types = ['crow', 'pigeon', 'fatcrow', 'magpie', 'raven', 'armored', 'ninja', 'mafia', 'buzzard', 'golden', 'seagull'];
  types.forEach((t, i) => {
    const g = buildBird(t); const n = g.attributes.position.count;
    const anim = new THREE.InstancedBufferAttribute(new Float32Array(4), 4);
    const fold = params.get('fold') ? +params.get('fold') : 0; const flap = params.get('flap') ? +params.get('flap') : 0.4;
    anim.setXYZW(0, flap, fold, 0, 0); g.setAttribute('aAnim', anim);
    const m = new THREE.InstancedMesh(g, MAT.crow, 1); m.setMatrixAt(0, new THREE.Matrix4().compose(new THREE.Vector3((i % 4 - 1.5) * 1.6, 1.2 + Math.floor(i / 4) * -0.0, Math.floor(i / 4) * -1.6), new THREE.Quaternion().setFromEuler(new THREE.Euler(0.5, +params.get('yaw') || 0.6, 0)), new THREE.Vector3(1.4, 1.4, 1.4)));
    scene.add(m); console.log(t, n);
  });
  cam.position.set(0, 3.6, 6); cam.lookAt(0, 1, -1.5);
}
function loop(t) { U.time.value = t / 1000; for (const r of rigs) r.update(0.016, +(params.get('speed') || 0)); renderer.render(scene, cam); requestAnimationFrame(loop); }
requestAnimationFrame(loop);
window.__ready = true;
