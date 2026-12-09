// Builds the CrazyGames upload: ONE self-contained index.html (game code, styles
// and fonts inlined, no other files) zipped on its own.
//   npm run build:cg   ->  crazygames-upload/kaboom-acres-crazygames.zip
import fs from 'fs';
import path from 'path';
import { execFileSync } from 'child_process';
import { fileURLToPath } from 'url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const dist = path.join(root, 'dist');
const outDir = path.join(root, 'crazygames-upload');
const stage = path.join(root, '.cg-build');
const SDK_TAG = '<script src="https://sdk.crazygames.com/crazygames-sdk-v3.js"></script>';

let html = fs.readFileSync(path.join(dist, 'index.html'), 'utf8');
const assets = path.join(dist, 'assets');

// --- styles, with the fonts turned into data URLs (woff2 only: every browser
// that runs WebGL2 reads woff2, so the bigger woff fallbacks are dropped)
html = html.replace(/<link rel="stylesheet"[^>]*href="\.\/assets\/([^"]+\.css)"[^>]*>/, (_, file) => {
  let css = fs.readFileSync(path.join(assets, file), 'utf8');
  css = css.replace(/,\s*url\(\.\/[^)]+\.woff\)\s*format\("woff"\)/g, '');
  css = css.replace(/url\(\.\/([^)]+\.woff2)\)/g, (m, font) => {
    const b64 = fs.readFileSync(path.join(assets, font)).toString('base64');
    return `url(data:font/woff2;base64,${b64})`;
  });
  if (/url\(\.\//.test(css)) throw new Error('CSS still references a file: ' + css.match(/url\(\.\/[^)]+\)/)[0]);
  return `<style>\n${css}\n</style>`;
});

// --- game code (the CrazyGames SDK is loaded first, as their docs recommend)
html = html.replace(/<script type="module"[^>]*src="\.\/assets\/([^"]+\.js)"[^>]*><\/script>/, (_, file) => {
  const js = fs.readFileSync(path.join(assets, file), 'utf8').replace(/<\/script/gi, '<\\/script');
  if (/["'(]\.\/assets\//.test(js)) throw new Error('JS still references a file in assets/');
  return `${SDK_TAG}\n<script type="module">\n${js}\n</script>`;
});

// this tag only matters for the claude.ai artifact build
html = html.replace(/\s*<meta name="claude:search"[^>]*>/, '');

if (/(src|href)="\.?\/?assets\//.test(html)) throw new Error('index.html still links to assets/');
if (!html.includes(SDK_TAG)) throw new Error('SDK tag missing');

fs.rmSync(stage, { recursive: true, force: true });
fs.mkdirSync(stage, { recursive: true });
fs.writeFileSync(path.join(stage, 'index.html'), html);
fs.mkdirSync(outDir, { recursive: true });
const zip = path.join(outDir, 'kaboom-acres-crazygames.zip');
fs.rmSync(zip, { force: true });
execFileSync('zip', ['-9', '-X', '-q', zip, 'index.html'], { cwd: stage });
const kb = (f) => (fs.statSync(f).size / 1024).toFixed(0) + ' KB';
console.log(`index.html ${kb(path.join(stage, 'index.html'))} -> ${path.relative(root, zip)} ${kb(zip)}`);
