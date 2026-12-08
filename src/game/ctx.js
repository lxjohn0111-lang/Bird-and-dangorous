// Shared game context.
import * as THREE from 'three';
export const G = {
  state: null,
  renderer: null, scene: null, camera: null,
  vmScene: null, vmCam: null,
  dt: 0, time: 0, realDt: 0,
  timeScale: 1,
  paused: true,
  started: false,
  mode: 'fp',        // 'fp' | 'drone' | 'heli' | 'menu'
  shake: 0,
  world: null, farm: null, birds: null, fx: null, player: null, combat: null,
  defenses: null, strikes: null, npcs: null, events: null, progress: null, director: null, hud: null, menus: null, tutorial: null,
  quality: 'high',
  interactables: [], extraTargets: [], slowmo: 0,
  tmpV: new THREE.Vector3(), tmpV2: new THREE.Vector3(),
};
export const rand = (a, b) => a + Math.random() * (b - a);
export const randi = (a, b) => Math.floor(rand(a, b + 1));
export const pick = (arr) => arr[Math.floor(Math.random() * arr.length)];
export const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
export function weightedPick(items, wfn) {
  let tot = 0; for (const it of items) tot += wfn(it);
  let r = Math.random() * tot;
  for (const it of items) { r -= wfn(it); if (r <= 0) return it; }
  return items[items.length - 1];
}
export function fmt(n) {
  n = Math.floor(n);
  if (n >= 1e6) return (n / 1e6).toFixed(n >= 1e7 ? 1 : 2).replace(/\.0+$/, '') + 'M';
  if (n >= 1e4) return (n / 1e3).toFixed(1).replace(/\.0$/, '') + 'K';
  return n.toLocaleString('en-US');
}
