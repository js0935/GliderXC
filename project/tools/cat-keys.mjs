// cat-keys.mjs — 列出某 bucket 的 catalog 條目（node tools/cat-keys.mjs <bucket>）
import fs from 'node:fs';
import path from 'node:path';
const ROOT = path.resolve(import.meta.dirname, '..', '..');
const SITE = path.join(ROOT, 'site');
const js = fs.readFileSync(`${SITE}/assets/jogo-comum-CwYuAyj0.js`, 'utf8');
const dt = js.match(/Dt=\{([^}]*)\}/)[1];
const bucket = process.argv[2];
const m = dt.match(new RegExp('[`"]' + bucket.replace(/\//g, '\\/') + '[`"]:`([0-9a-f]{64})`'));
if (!m) { console.log('Dt 無此 bucket: ' + bucket); process.exit(1); }
const p = `${SITE}/_data/${m[1].slice(0, 20)}/catalog/${bucket}.json`;
const cat = JSON.parse(fs.readFileSync(p, 'utf8'));
const keys = Object.keys(cat.files);
const top = {};
for (const k of keys) { const q = k.split('/')[0]; top[q] = (top[q] || 0) + 1; }
console.log('總檔數', keys.length, JSON.stringify(top));
console.log('根目錄檔:', keys.filter(k => !k.includes('/')).join(', '));
