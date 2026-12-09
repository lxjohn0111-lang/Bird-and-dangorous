// Kaboom Acres: boot, wiring and the main loop.
import '@fontsource/lilita-one/latin-400.css';
import '@fontsource/nunito/latin-700.css';
import '@fontsource/nunito/latin-800.css';
import '@fontsource/nunito/latin-900.css';
import './ui/style.css';
import * as THREE from 'three';
import { G, clamp, pick } from './game/ctx.js';
import { sdk } from './core/sdk.js';
import { loadState, saveState } from './core/save.js';
import { input } from './core/input.js';
import { audio, sfx } from './core/audio.js';
import { initMaterials, U } from './core/materials.js';
import { TIPS, CROPS } from './data.js';
import { World } from './game/world.js';
import { FX } from './game/fx.js';
import { Farm } from './game/farm.js';
import { Birds } from './game/birds.js';
import { Combat } from './game/combat.js';
import { Events } from './game/events.js';
import { Defenses } from './game/defenses.js';
import { Strikes } from './game/strikes.js';
import { Progress } from './game/progress.js';
import { NPCs } from './game/npcs.js';
import { Player } from './game/player.js';
import { Director } from './game/director.js';
import { HUD } from './ui/hud.js';
import { Tutorial } from './game/tutorial.js';
import { Menus } from './ui/menus.js';
import { pumpIcons } from './ui/icons.js';
import { isTouchDevice, initTouch } from './ui/touch.js';
import { ic } from './ui/ic.js';

const loadFill = document.getElementById('loadFill');
const loadTip = document.getElementById('loadTip');
const frame = () => new Promise(r => requestAnimationFrame(() => setTimeout(r, 0)));
async function step(p, tip) { loadFill.style.width = (p * 100).toFixed(0) + '%'; if (tip) loadTip.textContent = tip; await frame(); }

function detectQuality(setting) {
  if (setting && setting !== 'auto') return setting;
  const mem = navigator.deviceMemory || 8, cores = navigator.hardwareConcurrency || 8;
  if (input.touch || mem <= 2 || cores <= 2) return 'low';
  if (mem <= 4 || cores <= 4) return 'medium';
  return 'high';
}
const MAX_PR = { low: 1, medium: 1.25, high: 1.75 };
let pixelRatio = 1;

async function boot() {
  loadTip.textContent = pick(TIPS);
  await step(0.03);
  await sdk.init();
  sdk.loadingStart();
  await step(0.1, pick(TIPS));

  if (isTouchDevice()) initTouch();
  G.state = loadState();
  G.quality = detectQuality(G.state.settings.quality);

  // renderer
  const canvas = document.getElementById('game');
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: G.quality !== 'low', powerPreference: 'high-performance', stencil: false });
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.NoToneMapping;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFShadowMap;
  pixelRatio = Math.min(devicePixelRatio || 1, MAX_PR[G.quality]);
  renderer.setPixelRatio(pixelRatio);
  renderer.setSize(innerWidth, innerHeight);
  G.renderer = renderer;
  G.scene = new THREE.Scene();
  G.camera = new THREE.PerspectiveCamera(G.state.settings.fov || 78, innerWidth / innerHeight, 0.08, 1600);
  G.vmScene = new THREE.Scene();
  G.vmCam = new THREE.PerspectiveCamera(56, innerWidth / innerHeight, 0.01, 10);
  input.init(canvas);
  audio.setVolume(G.state.settings.vol); audio.setMusic(G.state.settings.music);

  await step(0.18, 'Painting the sky...');
  initMaterials();
  G.world = new World(G.scene);
  if (G.quality === 'low') { G.world.sun.shadow.mapSize.set(1024, 1024); }
  await step(0.42, 'Planting the crops...');
  G.fx = new FX(G.scene);
  G.farm = new Farm(G.scene);
  await step(0.52, 'Teaching crows bad manners...');
  G.birds = new Birds(G.scene);
  G.combat = new Combat(G.scene);
  G.events = new Events(G.scene);
  await step(0.64, 'Oiling the turrets...');
  G.defenses = new Defenses(G.scene);
  G.strikes = new Strikes(G.scene);
  G.progress = new Progress();
  await step(0.74, 'Waking up the neighbours...');
  G.npcs = new NPCs(G.scene);
  G.player = new Player();
  G.director = new Director();
  await step(0.86, 'Polishing the arsenal...');
  G.hud = new HUD();
  G.menus = new Menus();
  G.tutorial = new Tutorial(G.scene);
  G.hud.refreshHotbar(); G.hud.updateXP(); G.hud.refreshObjectives();

  // stations
  const W = G.world;
  // E at Dottie's stall sells everything at once; with an empty basket it opens the seed shop
  const hasProduce = () => CROPS.some(c => (G.state.produce[c.id] || 0) > 0);
  G.interactables.push({ pos: W.stations.market.pos, r: W.stations.market.r, label: () => (hasProduce() ? `Sell all ${ic('coin')}` : `Seeds ${ic('seed')}`), onUse: () => {
    if (!hasProduce()) { G.menus.market(); return; }
    let tot = 0; for (const c of CROPS) { const n = G.state.produce[c.id] || 0; if (n) tot += G.progress.sell(c.id, n); }
    sfx.coin(); sfx.buy();
    const at = W.stations.market.pos.clone().setY(2.2);
    G.fx.coinBurst(at, Math.min(16, 4 + Math.ceil(tot / 15))); G.fx.floatText(at, `+${tot} ${ic('coin')}`, 'coin', 1.5);
    G.npcs.say('dottie', 'Thank you, sugar!', 2);
  } });
  G.interactables.push({ pos: W.stations.armory.pos, r: W.stations.armory.r, label: 'Open the Armory', onUse: () => G.menus.shop() });
  G.interactables.push({ pos: W.stations.pump.pos, r: W.stations.pump.r, label: 'Refill watering can', cond: () => G.player.water < 0.999, onUse: () => { G.player.water = 1; sfx.splash(); G.fx.splash(W.stations.pump.pos.clone().setY(0.6), 8); } });
  const pump2Pos = W.pump2.position.clone();
  G.interactables.push({ pos: pump2Pos, r: 3, label: 'Refill watering can', cond: () => W.pump2.visible && G.player.water < 0.999, onUse: () => { G.player.water = 1; sfx.splash(); G.fx.splash(pump2Pos.clone().setY(0.6), 8); } });
  G.enablePump2 = () => { if (W.pump2.visible) return; W.pump2.visible = true; W.addCollider(pump2Pos.x, pump2Pos.z, 0.5, 0.5); };
  if (G.state.upgrades.pump) G.enablePump2();
  G.applyQuality = () => {
    G.quality = detectQuality(G.state.settings.quality);
    pixelRatio = Math.min(devicePixelRatio || 1, MAX_PR[G.quality]);
    renderer.setPixelRatio(pixelRatio); renderer.setSize(innerWidth, innerHeight);
    G.world.sun.shadow.mapSize.set(G.quality === 'low' ? 1024 : 2048, G.quality === 'low' ? 1024 : 2048);
    if (G.world.sun.shadow.map) { G.world.sun.shadow.map.dispose(); G.world.sun.shadow.map = null; }
    G.hud.toast('Graphics updated (grass density applies after reload)', 'sel');
  };

  // the day begins: Gus's truck rolls in with today's order
  if (!G.state.truck) G.progress.newOrder();
  G.npcs.truckArrive();
  G.world.setTimeOfDay(G.director.frac, 0);

  // SDK ads: pause + mute while an ad runs
  sdk.on('adStart', () => { audio.setDuck(0); G.adPause = true; });
  sdk.on('adEnd', () => { audio.setDuck(1); G.adPause = false; });
  sdk.on('mute', (m) => audio.setMuted(m));
  if (sdk.muted) audio.setMuted(true);

  addEventListener('resize', onResize);
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) { G.state.plots = G.farm.serialize(); saveState(G.state, true); if (G.started && !G.menus.open && input.touch) G.menus.pause(); }
  });
  const saveNow = () => { G.state.plots = G.farm.serialize(); saveState(G.state, true); };
  addEventListener('beforeunload', saveNow); addEventListener('pagehide', saveNow);
  // first click anywhere (incl. touch) starts audio
  const unlockAudio = () => audio.unlock();
  addEventListener('pointerdown', unlockAudio); addEventListener('keydown', unlockAudio);

  // warm up shaders so the first frames don't hitch
  await step(0.95, 'Almost ready...');
  G.player.update(0.016);
  try { renderer.compile(G.scene, G.camera); renderer.compile(G.vmScene, G.vmCam); } catch (e) { /* optional */ }
  renderer.render(G.scene, G.camera);

  await step(1, 'Let\'s go!');
  sdk.loadingStop();
  document.getElementById('loading').classList.add('done');
  setTimeout(() => document.getElementById('loading').remove(), 800);
  G.menus.ctp.classList.add('show');
  last = performance.now();
  requestAnimationFrame(loop);
}

if (import.meta.env.DEV) { window.__G = G; window.__input = input; window.__THREE = THREE; import("./data.js").then(m => { window.__ITEMS = m.ITEMS; }); }

function onResize() {
  const w = innerWidth, h = innerHeight;
  G.renderer.setSize(w, h);
  G.camera.aspect = w / h; G.camera.updateProjectionMatrix();
  G.vmCam.aspect = w / h; G.vmCam.updateProjectionMatrix();
}

// adaptive resolution: keep the frame rate up on weaker machines
let perfAcc = 0, perfN = 0, perfT = 0;
function adapt(rdt) {
  perfAcc += rdt; perfN++; perfT += rdt;
  if (perfT < 2.5) return;
  const avg = perfAcc / perfN; perfAcc = 0; perfN = 0; perfT = 0;
  const max = Math.min(devicePixelRatio || 1, MAX_PR[G.quality]);
  let pr = pixelRatio;
  if (avg > 1 / 40 && pr > 0.6) pr = Math.max(0.6, pr - 0.15);
  else if (avg < 1 / 58 && pr < max) pr = Math.min(max, pr + 0.1);
  if (pr !== pixelRatio) { pixelRatio = pr; G.renderer.setPixelRatio(pr); G.renderer.setSize(innerWidth, innerHeight); }
}

let last = 0, saveT = performance.now();
function simulate(rdt) {
  G.realDt = rdt;
  const paused = G.paused || G.adPause;
  // nuke slow-motion
  let ts = 1;
  if (G.slowmo > 0) { G.slowmo -= rdt; ts = G.slowmo > 0.6 ? 0.3 : 0.3 + (0.6 - Math.max(0, G.slowmo)) / 0.6 * 0.7; }
  const dt = paused ? 0 : rdt * ts;
  G.dt = dt; G.timeScale = ts;
  U.time.value += rdt * (paused ? 0.6 : ts);
  input.tick(rdt);
  try {
    if (!paused) {
      G.time += dt;
      if (input.hit('KeyB') || input.hit('Tab')) { if (G.mode === 'fp' && !G.strikes.busy()) G.menus.shop(); }
      G.director.update(dt);
      G.events.update(dt);
      G.birds.update(dt);
      G.farm.update(dt);
      G.combat.update(dt);
      G.defenses.update(dt);
      G.strikes.update(dt);
      G.npcs.update(dt);
      G.player.update(dt);
      G.progress.update(dt);
      G.fx.update(dt, rdt);
      // autosave every 6 real seconds while playing (slow devices run fewer, longer frames)
      const nowMs = performance.now();
      if (nowMs - saveT > 6000) { saveT = nowMs; G.state.plots = G.farm.serialize(); saveState(G.state); }
    } else {
      if (!G.started) G.npcs.update(rdt * 0.5);
      G.player.update(0);
      G.fx.update(0, rdt);
    }
    G.world.update(rdt, G.player.pos);
    G.tutorial.update(dt, rdt);
    G.hud.update(rdt);
  } catch (e) { console.error(e); }
  G.shake = Math.max(0, G.shake - rdt * 2.2);
  input.endFrame();
}
function render() {
  const r = G.renderer;
  r.render(G.scene, G.camera);
  if (G.mode === 'fp' && G.player.vmRoot.visible) { r.autoClear = false; r.clearDepth(); r.render(G.vmScene, G.vmCam); r.autoClear = true; }
}
function loop(now) {
  requestAnimationFrame(loop);
  if (G.capture) { last = now; return; }      // dev video capture steps frames itself
  const rdt = Math.min(0.05, Math.max(0, (now - last) / 1000)); last = now;
  simulate(rdt);
  pumpIcons(G.paused ? 14 : 3);
  render();
  adapt(rdt);
}
if (import.meta.env.DEV) window.__sim = (n = 30, dt = 1 / 30) => { for (let i = 0; i < n; i++) simulate(dt); };
// dev only: record preview videos frame by frame (tools/record-preview.cjs)
if (import.meta.env.DEV) window.__frame = (dt = 1 / 30) => { simulate(dt); pumpIcons(4); render(); };

boot().catch((e) => {
  console.error(e);
  const t = document.getElementById('loadTip');
  if (t) t.textContent = 'Oops, something went wrong while loading. Please refresh! (' + e.message + ')';
});
