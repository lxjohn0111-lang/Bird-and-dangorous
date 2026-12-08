const { chromium } = require('playwright');
(async () => {
const url = process.argv[2]; const out = process.argv[3]; const w = +(process.argv[4] || 1280), h = +(process.argv[5] || 720); const wait = +(process.argv[6] || 2500);
const browser = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
const page = await browser.newPage({ viewport: { width: w, height: h } });
page.on('console', m => console.log('[console]', m.type(), m.text()));
page.on('pageerror', e => console.log('[pageerror]', e.message));
await page.goto(url);
await page.waitForTimeout(wait);
await page.screenshot({ path: out });
await browser.close();
})();
