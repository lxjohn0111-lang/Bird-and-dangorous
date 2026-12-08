// Renders real 3D thumbnails of guns, explosives, defenses and crops for the
// shop and hotbar (cached as data URLs, rendered a few per frame).
import * as THREE from 'three';
import { MAT } from '../core/materials.js';
import { buildGun, buildGadget, buildDefense } from '../models/weapons.js';
import { cropGeometry } from '../models/plants.js';

const cache = new Map();
const waiting = new Map();
const queue = [];
let R = null, scene, cam, holder;

function init() {
  const c = document.createElement('canvas'); c.width = 192; c.height = 144;
  R = new THREE.WebGLRenderer({ canvas: c, alpha: true, antialias: true, preserveDrawingBuffer: true });
  R.setPixelRatio(1); R.setSize(192, 144, false); R.outputColorSpace = THREE.SRGBColorSpace;
  scene = new THREE.Scene();
  scene.add(new THREE.HemisphereLight('#f0f8ff', '#8a7a6a', 2.4));
  const d = new THREE.DirectionalLight('#fff4e0', 2.6); d.position.set(2, 3, 4); scene.add(d);
  const d2 = new THREE.DirectionalLight('#9ad8ff', 1.0); d2.position.set(-3, 1, -2); scene.add(d2);
  cam = new THREE.PerspectiveCamera(28, 192 / 144, 0.01, 100);
  holder = new THREE.Group(); scene.add(holder);
}

function modelFor(item) {
  if (item.kind === 'crop') { const m = new THREE.Mesh(cropGeometry(item.id, 4), MAT.plant); return m; }
  if (item.group === 'gun') { const g = buildGun(item).group; g.rotation.y = -Math.PI / 2; g.rotation.z = 0.08; return g; }
  if (item.group === 'defense') { const g = buildDefense(item); g.rotation.y = 0.6; return g; }
  if (item.group === 'strike') { const g = buildGadget(item); g.rotation.y = 0.4; return g; }
  const g = buildGadget(item); g.rotation.y = 0.5; g.rotation.x = 0.15; return g;
}

function render(item) {
  if (!R) init();
  holder.clear();
  const m = modelFor(item);
  holder.add(m);
  holder.updateMatrixWorld(true);
  const box = new THREE.Box3().setFromObject(holder);
  const size = box.getSize(new THREE.Vector3()), ctr = box.getCenter(new THREE.Vector3());
  const r = Math.max(size.x / 1.33, size.y, size.z * 0.6) * 0.62;
  const dist = r / Math.tan(THREE.MathUtils.degToRad(cam.fov / 2));
  const dir = item.group === 'gun' ? new THREE.Vector3(0.05, 0.12, 1) : new THREE.Vector3(0.4, 0.45, 1);
  cam.position.copy(ctr).addScaledVector(dir.normalize(), dist);
  cam.lookAt(ctr);
  R.render(scene, cam);
  return R.domElement.toDataURL('image/png');
}

/** Get (or queue) an icon. cb(url) is called when ready. */
export function iconFor(item, cb) {
  const key = (item.kind === 'crop' ? 'c_' : 'i_') + item.id;
  if (cache.has(key)) { cb(cache.get(key)); return; }
  if (!waiting.has(key)) { waiting.set(key, []); queue.unshift({ key, item }); }
  else { const i = queue.findIndex(q => q.key === key); if (i > 0) queue.unshift(queue.splice(i, 1)[0]); }
  waiting.get(key).push(cb);
}
export function pumpIcons(maxMs = 6) {
  const t0 = performance.now();
  while (queue.length && performance.now() - t0 < maxMs) {
    const { key, item } = queue.shift();
    let url = '';
    try { url = render(item); } catch (e) { console.warn('icon fail', item.id, e); }
    cache.set(key, url);
    for (const cb of waiting.get(key) || []) cb(url);
    waiting.delete(key);
  }
}
