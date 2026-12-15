// align-air-profile.mjs — 讓地圖的 air 選項與 world/ar/index.json 的 perfil 完全一致
// nN.provider() 用 JSON.stringify(e.thermals.options) === index.perfil 做嚴格比對。
import fs from 'node:fs';
import crypto from 'node:crypto';
import path from 'node:path';
const ROOT = path.resolve(import.meta.dirname, '..', '..');
const SITE = path.join(ROOT, 'site');
const DATA = `${SITE}/_data`;
const DIR = `${SITE}/assets`;
const BUNDLE = `${DIR}/jogo-comum-Z7LvalcD.js`;
const sha256 = b => crypto.createHash('sha256').update(b).digest('hex');
const H20 = h => h.slice(0, 20);
const B = 'regions/queimado';

const js = fs.readFileSync(BUNDLE, 'utf8');
const dt = js.match(/Dt=\{([^}]*)\}/)[1];
const dtOf = k => {
  const m = dt.match(new RegExp('[`"]' + k.replace(/\//g, '\\/') + '[`"]:`([0-9a-f]{64})`'));
  return m ? m[1] : null;
};
const cat = JSON.parse(fs.readFileSync(`${DATA}/${H20(dtOf(B))}/catalog/${B}.json`, 'utf8')).files;
const idx = JSON.parse(fs.readFileSync(`${DATA}/${cat['world/ar/index.json']}/${B}/world/ar/index.json`, 'utf8'));
const perfil = JSON.parse(idx.perfil);
console.log('perfil:', JSON.stringify(perfil).slice(0, 200));

const thermals = { ...perfil };
delete thermals.trigger;
const trigger = perfil.trigger ?? {};

// 產生 JS 物件字面值（鍵用反引號，數值保持原樣）
const lit = (o) => '{' + Object.entries(o).map(([k, v]) => {
  if (typeof v === 'string') return `${k}:\`${v}\``;
  if (typeof v === 'boolean') return `${k}:${v}`;
  if (typeof v === 'number') return `${k}:${v}`;
  return `${k}:${JSON.stringify(v)}`;
}).join(',') + '}';
const newAir = `air:{version:1,thermals:${lit(thermals)},trigger:${lit(trigger)}}`;
console.log('新 air:', newAir.slice(0, 220));

let n = 0;
for (const f of fs.readdirSync(DIR)) {
  if (!f.endsWith('.js')) continue;
  const p = `${DIR}/${f}`;
  let t = fs.readFileSync(p, 'utf8');
  const m = t.match(/air:\{version:1,thermals:\{[^}]*\},trigger:\{[^}]*\}\}/);
  if (!m) continue;
  t = t.replace(m[0], newAir);
  fs.writeFileSync(p, t, 'utf8');
  n++;
  console.log('已更新', f);
}
console.log(`共 ${n} 個檔`);
