// Scripted playtest: node tools/play.cjs <url> <steps.json> <outDir> [w] [h]
// steps: [{ "eval": "js" } | { "wait": ms } | { "shot": "name" } | { "key": "KeyE" } | { "fps": ms }]
const { chromium } = require('playwright');
const fs = require('fs');
(async () => {
  const [url, stepsFile, out, w = 1280, h = 720] = process.argv.slice(2);
  const steps = JSON.parse(fs.readFileSync(stepsFile, 'utf8'));
  const browser = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--autoplay-policy=no-user-gesture-required'] });
  const page = await browser.newPage(process.env.MOBILE ? { viewport: { width: +w, height: +h }, isMobile: true, hasTouch: true, deviceScaleFactor: 1 } : { viewport: { width: +w, height: +h } });
  const seen = new Set();
  page.on('console', m => { const t = m.type() + ' ' + m.text(); if (m.type() !== 'log' && m.type() !== 'info' && !seen.has(t)) { seen.add(t); console.log('[console]', t.slice(0, 600)); } });
  page.on('pageerror', e => { const t = e.message; if (!seen.has(t)) { seen.add(t); console.log('[pageerror]', t, (e.stack || '').split('\n').slice(0, 4).join(' | ')); } });
  await page.goto(url);
  await page.waitForFunction(() => window.__G && window.__G.menus && !document.getElementById('loading'), null, { timeout: 120000 }).catch(e => console.log('load wait failed', e.message));
  for (const s of steps) {
    if (s.eval) { try { const r = await page.evaluate(s.eval); if (r !== undefined) console.log('[eval]', JSON.stringify(r).slice(0, +(process.env.MAXOUT || 800))); } catch (e) { console.log('[evalerr]', e.message.slice(0, 400)); } }
    if (s.wait) await page.waitForTimeout(s.wait);
    if (s.key) await page.keyboard.press(s.key);
    if (s.shot) await page.screenshot({ path: `${out}/${s.shot}.png` });
    if (s.fps) { const f = await page.evaluate((ms) => new Promise(r => { let n = 0; const t0 = performance.now(); const f = () => { n++; if (performance.now() - t0 < ms) requestAnimationFrame(f); else r(n / ms * 1000); }; requestAnimationFrame(f); }), s.fps); console.log('[fps]', f.toFixed(1)); }
  }
  await browser.close();
})();
