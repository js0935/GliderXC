// peek-days.mjs — 檢查 base 的 days/models 與當日模型內容（observed.thermals）
import fs from 'node:fs';
import path from 'node:path';
const ROOT = path.resolve(import.meta.dirname, '..', '..');
const SITE = path.join(ROOT, 'site');
const DATA = `${SITE}/_data`;
const js = fs.readFileSync(`${SITE}/assets/jogo-comum-CwYuAyj0.js`, 'utf8');
const dtBody = js.match(/Dt=\{([^}]*)\}/)[1];
const H20 = h => h.slice(0, 20);
function dtOf(k) {
  const m = dtBody.match(new RegExp('[`"]' + k.replace(/\//g, '\\/') + '[`"]:`([0-9a-f]{64})`'));
  return m ? m[1] : null;
}
const keys = [...dtBody.matchAll(/[`"]([a-z0-9/_\-]+)[`"]:`([0-9a-f]{64})`/g)].map(m => m[1]);
console.log('Dt keys:', keys.filter(k => k.startsWith('base') || k.includes('days')).join(' | '));

for (const k of ['base', 'regions/queimado']) {
  const h = dtOf(k);
  if (!h) { console.log(k, '→ 無 Dt'); continue; }
  const catPath = `${DATA}/${H20(h)}/catalog/${k}.json`;
  if (!fs.existsSync(catPath)) { console.log(k, '→ catalog 缺', catPath); continue; }
  const cat = JSON.parse(fs.readFileSync(catPath, 'utf8'));
  const files = Object.keys(cat.files || {});
  console.log(`\n=== ${k} catalog ${H20(h)}（${files.length} 檔）===`);
  console.log(files.slice(0, 30).join('\n'));
}
