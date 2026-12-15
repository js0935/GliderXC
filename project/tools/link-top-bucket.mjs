// link-top-bucket.mjs — 連結 research/sintetico 頂層 bucket 的檔案（catalog 是檔案不是目錄）
import fs from 'node:fs';
import path from 'node:path';

const ROOT = path.resolve(import.meta.dirname, '..', '..');
const SITE = path.join(ROOT, 'site');
const js = fs.readFileSync(`${SITE}/assets/jogo-comum-0JzNk2bE.js`, 'utf8');
const m = js.match(/(?:`|")research\/sintetico(?:`|"):`([0-9a-f]{64})`/);
if (!m) { console.log('找不到 top bucket'); process.exit(1); }
const catPath = `${SITE}/_data/${m[1].slice(0, 20)}/catalog/research/sintetico.json`;
const cat = JSON.parse(fs.readFileSync(catPath, 'utf8'));
let n = 0;
for (const [logical, h] of Object.entries(cat.files || {})) {
  const src = `${SITE}/_data/${h}/research/sc/${logical}`;
  const dst = `${SITE}/_data/${h}/research/sintetico/${logical}`;
  if (fs.existsSync(src) && !fs.existsSync(dst)) {
    fs.mkdirSync(path.dirname(dst), { recursive: true });
    try { fs.linkSync(src, dst); } catch { fs.copyFileSync(src, dst); }
    n++;
  }
}
console.log(`top bucket 連結: ${n}`);
