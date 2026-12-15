// peek-model.mjs — 印出 base/models/<date>/model.json 的摘要（observed.thermals 等）
import fs from 'node:fs';
import path from 'node:path';
const ROOT = path.resolve(import.meta.dirname, '..', '..');
const SITE = path.join(ROOT, 'site');
const DATA = `${SITE}/_data`;
const js = fs.readFileSync(`${SITE}/assets/jogo-comum-0JzNk2bE.js`, 'utf8');
const dtBody = js.match(/Dt=\{([^}]*)\}/)[1];
const H20 = h => h.slice(0, 20);
const dtOf = k => {
  const m = dtBody.match(new RegExp('[`"]' + k.replace(/\//g, '\\/') + '[`"]:`([0-9a-f]{64})`'));
  return m ? m[1] : null;
};
const cat = JSON.parse(fs.readFileSync(`${DATA}/${H20(dtOf('base'))}/catalog/base.json`, 'utf8')).files;
function pathOf(k) {
  const cands = [`${DATA}/${cat[k]}/base/${k}`, `${DATA}/${cat[k]}/${k}`, `${DATA}/${H20(cat[k])}/base/${k}`];
  for (const c of cands) if (fs.existsSync(c)) return c;
  return null;
}
const read = k => {
  const p = pathOf(k);
  if (!p) throw new Error(`找不到 ${k}（catalog=${cat[k]}）`);
  return JSON.parse(fs.readFileSync(p, 'utf8'));
};

const idx = read('models/index.json');
console.log('models/index.json:', JSON.stringify(idx).slice(0, 500));

for (const d of ['2026-09-16', '2022-09-24']) {
  const key = `models/${d}/model.json`;
  if (!cat[key]) { console.log(key, '→ 不在 catalog'); continue; }
  const m = read(key);
  const ob = m.observed || {};
  console.log(`\n=== ${key} ===`);
  console.log('version:', m.version, 'date:', m.date, 'day:', m.day);
  console.log('top keys:', Object.keys(m).join(','));
  console.log('calibration:', JSON.stringify(m.calibration).slice(0, 200));
  console.log('observed keys:', Object.keys(ob).join(','));
  console.log('observed.thermals:', Array.isArray(ob.thermals) ? ob.thermals.length : typeof ob.thermals);
  if (Array.isArray(ob.thermals) && ob.thermals.length) console.log('thermal[0]:', JSON.stringify(ob.thermals[0]).slice(0, 300));
  console.log('pilots:', Array.isArray(m.pilots) ? m.pilots.length : typeof m.pilots);
  console.log('air keys:', m.air ? Object.keys(m.air).join(',') : '-');
}
