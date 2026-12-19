// cat-filter.mjs — 列出 bucket 中符合前綴的條目（node tools/cat-filter.mjs <bucket> <prefix>）
import fs from 'node:fs';
import path from 'node:path';
const ROOT = path.resolve(import.meta.dirname, '..', '..');
const SITE = path.join(ROOT, 'site');
const js = fs.readFileSync(`${SITE}/assets/jogo-comum-_YuizaTG.js`, 'utf8');
const dt = js.match(/Dt=\{([^}]*)\}/)[1];
const [bucket, prefix = ''] = process.argv.slice(2);
const m = dt.match(new RegExp('[`"]' + bucket.replace(/\//g, '\\/') + '[`"]:`([0-9a-f]{64})`'));
if (!m) { console.log('Dt 無此 bucket'); process.exit(1); }
const cat = JSON.parse(fs.readFileSync(`${SITE}/_data/${m[1].slice(0, 20)}/catalog/${bucket}.json`, 'utf8'));
const keys = Object.keys(cat.files).filter(k => k.startsWith(prefix));
console.log(`符合 ${prefix} 的 ${keys.length} 檔:`);
console.log(keys.slice(0, 20).join('\n'));
