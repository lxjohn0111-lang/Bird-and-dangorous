// Records a CrazyGames preview video from real gameplay, frame by frame (so it
// is smooth even on a slow machine), then encodes a silent H.264 mp4.
//   npx vite --port 5173 &   (dev server: the frame-step hooks are dev-only)
//   NODE_PATH=$(npm root -g) node tools/record-preview.cjs 1920 1080 out.mp4
//   NODE_PATH=$(npm root -g) node tools/record-preview.cjs 1080 1620 out.mp4
const { chromium } = require('playwright');
const fs = require('fs'), path = require('path'), os = require('os');
const { execFileSync } = require('child_process');

const [W, H] = [+(process.argv[2] || 1920), +(process.argv[3] || 1080)];
const OUT = path.resolve(process.argv[4] || `preview-${W}x${H}.mp4`);
const SECONDS = +(process.env.SECONDS_LEN || 18), FPS = 30, N = SECONDS * FPS;
const STRIDE = +(process.env.STRIDE || 1);   // >1: quick storyboard (every Nth frame, no video)
const URL = process.env.GAME_URL || 'http://localhost:5173/';
const frames = fs.mkdtempSync(path.join(os.tmpdir(), 'cgvid-'));

// a mid-game save: big field, lots of toys, morning light
const SAVE = {
  v: 1, coins: 48250, gems: 37, level: 52, xp: 0, day: 4, dayTime: 20,
  owned: { oldbetsy: true, minigun: true, quadrocket: true, teslagun: true },
  loadout: ['minigun', 'quadrocket'],
  throwables: { grenade: 5 }, strikes: { popcornnuke: 1, artillery: 2 },
  defInv: {}, defPlaced: [
    { id: 'autoturret', x: -7.3, z: 4.5, ry: 0 }, { id: 'teslacoil', x: 7.3, z: -1.5, ry: 0 },
    { id: 'scarecrow', x: -7.3, z: -5.5, ry: 0.4 }, { id: 'rocketturret', x: 7.3, z: 5.2, ry: 0 },
  ],
  seeds: { carrot: 40, pumpkin: 12, watermelon: 8 }, produce: {}, plots: null,
  upgrades: { field: 5 }, perks: {}, gadgetSel: 0, seedSel: 'carrot', truck: null,
  stats: { kills: 812, harvested: 640, earned: 90000, days: 3, bestCombo: 31, bossKills: 0, shots: 9000, thrown: 40, nukes: 2, planted: 700, sold: 600 },
  tut: 7, tutStep: 5, tutStepProg: 0, tutDone: true, challenges: null, rerolls: 0,
  settings: { sens: 1, vol: 0, music: 0, fov: 78, quality: 'high', invertY: false }, seenEvents: {},
};

// runs inside the page: the "player" for the video
function director() {
  const G = window.__G, I = window.__input, T = window.__THREE;
  const P = G.player, portrait = innerHeight > innerWidth;
  const v = new T.Vector3();
  const wrap = (a) => Math.atan2(Math.sin(a), Math.cos(a));
  const look = (tx, ty, tz, k) => {
    const c = G.camera.position, dx = tx - c.x, dz = tz - c.z, dy = ty - c.y;
    const yaw = Math.atan2(-dx, -dz), pitch = Math.atan2(dy, Math.hypot(dx, dz));
    const ey = wrap(yaw - P.yaw), ep = pitch - P.pitch;
    P.yaw += ey * k; P.pitch += ep * k;
    return Math.abs(ey) + Math.abs(ep);
  };
  const front = (b) => { v.copy(b.pos).sub(G.camera.position); const yaw = Math.atan2(-v.x, -v.z); return Math.abs(wrap(yaw - P.yaw)); };
  const target = () => {
    let best = null, bs = 1e9;
    for (const b of G.birds.list) {
      if (!b.alive || b.state === 'dead' || b.state === 'leave') continue;
      const d = b.pos.distanceTo(G.camera.position); if (d > 80) continue;
      const s = d * 0.03 + front(b) * 3;
      if (s < bs) { bs = s; best = b; }
    }
    return best;
  };
  const spread = portrait ? 0.45 : 1;
  const flock = (n, types, cx, cz, r, h0, h1) => {
    for (let i = 0; i < n; i++) {
      const a = Math.random() * 6.283, rr = Math.random() * r;
      G.birds.spawn(types[i % types.length], { pos: new T.Vector3(cx + Math.cos(a) * rr * spread, h0 + Math.random() * (h1 - h0), cz + Math.sin(a) * rr * 0.6) });
    }
  };
  const fire = (on) => { if (on && !I.mouse.left) I.mouse.leftPressed = true; I.mouse.left = on; };
  const key = (code, on) => { if (on) { if (!I.keys.has(code)) I.pressed.add(code); I.keys.add(code); } else I.keys.delete(code); };
  const done = {};
  const once = (k, fn) => { if (!done[k]) { done[k] = 1; fn(); } };
  let cur = null, nukeAt = null;
  return {
    setup() {
      // a colourful, mostly ripe field
      const kinds = ['pumpkin', 'watermelon', 'corn', 'sunflower', 'tomato', 'carrot', 'eggplant', 'strawberry', 'pineapple', 'lettuce'];
      for (const p of G.farm.plots) {
        if (p.r >= G.farm.unlockedRows) continue;
        const id = p.r === 0 ? 'carrot' : kinds[(p.c * 3 + p.r * 5) % kinds.length];
        G.farm.plant(p, id, true, p.r === 0 || Math.random() < 0.55 ? 1 : 0.55 + Math.random() * 0.4);
        p.water = 1;
      }
      P.pos.set(0.4, 0, 12.2); P.vel.set(0, 0, 0); P.yaw = 0.05; P.pitch = 0.12;
      P.equip(0, true);
      flock(12, ['crow', 'crow', 'pigeon', 'fatcrow'], -2, -30, 16, 9, 18);
    },
    tick(t) {
      fire(false);
      if (t < 7.4) {
        // minigun, then the rocket pod on a second flock
        if (t > 3.7) once('rockets', () => { P.equip(1); flock(9, ['fatcrow', 'crow', 'magpie'], 9, -26, 9, 8, 14); });
        if (!cur || !cur.alive || cur.state === 'dead' || cur.state === 'leave' || Math.random() < 0.02) cur = target();
        if (cur) {
          const lead = P.slot === 1 ? 0.25 : 0.06;
          const err = look(cur.pos.x + cur.vel.x * lead, cur.pos.y + cur.vel.y * lead, cur.pos.z + cur.vel.z * lead, P.slot === 1 ? 0.16 : 0.22);
          fire(err < (P.slot === 1 ? 0.06 : 0.12) && t > 0.25);
        } else look(0, 12, -30, 0.05);
      } else if (t < 10.6) {
        // harvest a row: walk along it holding E
        once('harvest', () => { P.pos.set(-6.6, 0, 10.2); P.vel.set(0, 0, 0); });
        P.yaw += wrap(0 - P.yaw) * 0.25; P.pitch += (-0.62 - P.pitch) * 0.25;
        key('KeyD', t > 7.6); key('KeyE', t > 7.6);
        if (t > 8.2) once('nuke', () => { G.strikes.request('popcornnuke'); nukeAt = G.strikes.nuking && G.strikes.nuking.gz.clone(); });
      } else if (t < 14.1) {
        key('KeyD', false); key('KeyE', false);
        once('tesla', () => { G.state.loadout[0] = 'teslagun'; P.equip(0); flock(14, ['crow', 'pigeon', 'magpie', 'crow'], 1, -24, 14, 7, 15); });
        if (!cur || !cur.alive || cur.state === 'dead' || cur.state === 'leave' || Math.random() < 0.03) cur = target();
        if (cur) { const err = look(cur.pos.x, cur.pos.y, cur.pos.z, 0.2); fire(err < 0.16); }
        else look(0, 10, -30, 0.06);
      } else {
        // the popcorn nuke goes off where the crows are
        const g = nukeAt || new T.Vector3(0, 0, -40);
        look(g.x, 14, g.z, 0.07);
      }
    },
  };
}

(async () => {
  const browser = await chromium.launch();
  const ctx = await browser.newContext({ viewport: { width: W, height: H }, deviceScaleFactor: 1 });
  await ctx.addInitScript((save) => { localStorage.setItem('kaboomacres_save_v1', JSON.stringify(save)); }, SAVE);
  const page = await ctx.newPage();
  page.on('pageerror', (e) => console.log('PAGEERR', e.message));
  await page.goto(URL);
  await page.waitForFunction(() => document.getElementById('clickToPlay').classList.contains('show'), null, { timeout: 90000 });
  // clean frame: gameplay HUD only (no text panels, banners or hints)
  await page.addStyleTag({ content: `.objectives,.toasts,.banner,.eventcard,#waypoint,.goal,.g-move,.levelup,.evtimer,.bubble,#clickToPlay{display:none!important} .clock .wave{visibility:hidden}` });
  await page.evaluate((src) => {
    window.__vid = eval('(' + src + ')')();
    __input.soft = true; __input.lock();
    __G.capture = true;
    __G.renderer.setPixelRatio(1); __G.renderer.setSize(innerWidth, innerHeight);
    __G.events.update = () => {};            // no random events in the clip
    __vid.setup();
  }, director.toString());
  // pre-roll so the first frame already has crows in the sky
  for (let i = 0; i < 24; i++) await page.evaluate((t) => { __vid.tick(t); __frame(1 / 30); }, -0.8 + i / 30);
  const t0 = Date.now();
  for (let i = 0; i < N; i++) {
    await page.evaluate((t) => { __vid.tick(t); __frame(1 / 30); }, i / FPS);
    if (i % STRIDE === 0) await page.screenshot({ path: path.join(frames, `f${String(i).padStart(5, '0')}.jpg`), type: 'jpeg', quality: 93 });
    if (i % 60 === 0) console.log(`frame ${i}/${N}  ${((Date.now() - t0) / 1000).toFixed(0)}s`);
  }
  await browser.close();
  if (STRIDE > 1) { console.log('storyboard frames in', frames); return; }
  execFileSync('ffmpeg', ['-y', '-loglevel', 'error', '-framerate', String(FPS), '-i', path.join(frames, 'f%05d.jpg'),
    '-c:v', 'libx264', '-profile:v', 'high', '-pix_fmt', 'yuv420p', '-preset', 'slow', '-crf', '18', '-an', '-movflags', '+faststart', OUT]);
  fs.copyFileSync(path.join(frames, 'f00000.jpg'), OUT.replace(/\.mp4$/, '-first-frame.jpg'));
  fs.rmSync(frames, { recursive: true, force: true });
  console.log('wrote', OUT, (fs.statSync(OUT).size / 1048576).toFixed(1) + ' MB');
})();
