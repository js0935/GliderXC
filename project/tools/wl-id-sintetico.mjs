// wl-id-sintetico.mjs — 讓內建地圖的 id 與 research/sintetico 的地區資料一致
// Ml() 會檢查 region.json 的 id 必須等於地圖定義的 id；research/sintetico 的 region.json 是 `sintetico`。
import fs from 'node:fs';
const DIR = 'D:/GliderXC/site/assets';
const DATA = 'D:/GliderXC/site/_data';

// 1) 所有 chunk 內的 legacy 定義：id → sintetico，任務 → sintetico-livre
let touched = 0;
for (const f of fs.readdirSync(DIR)) {
  if (!f.endsWith('.js')) continue;
  const p = `${DIR}/${f}`;
  let t = fs.readFileSync(p, 'utf8');
  const before = t;
  t = t.split('id:`queimado`,name:`賽嘉飛行場`').join('id:`sintetico`,name:`賽嘉飛行場`');
  t = t.split('taskId:`queimado-saijia`,missions:[{id:`livre`,taskId:`queimado-saijia`}]')
       .join('taskId:`sintetico-livre`,missions:[{id:`livre`,taskId:`sintetico-livre`}]');
  if (t !== before) { fs.writeFileSync(p, t, 'utf8'); touched++; console.log(f); }
}
console.log(`chunk 修改 ${touched} 個`);

// 2) manifest（base bucket 與資料根目錄）
const js = fs.readFileSync(`${DIR}/jogo-comum-Gy6qNQcZ.js`, 'utf8');
const dt = js.match(/Dt=\{([^}]*)\}/)[1];
const dtOf = k => {
  const m = dt.match(new RegExp('[`"]' + k.replace(/\//g, '\\/') + '[`"]:`([0-9a-f]{64})`'));
  return m ? m[1] : null;
};
const crypto = await import('node:crypto');
const sha256 = b => crypto.createHash('sha256').update(b).digest('hex');
const H20 = h => h.slice(0, 20);

const baseCatPath = `${DATA}/${H20(dtOf('base'))}/catalog/base.json`;
const baseCat = JSON.parse(fs.readFileSync(baseCatPath, 'utf8')).files;
const manPath = `${DATA}/${baseCat['manifest.json']}/manifest.json`;
const man = JSON.parse(fs.readFileSync(manPath, 'utf8'));
man.region = { id: 'sintetico', name: '賽嘉飛行場', path: 'research/sintetico/regions/queimado' };
if (Array.isArray(man.regions)) {
  const hit = man.regions.find(r => r.id === 'queimado' || r.id === 'sintetico');
  if (hit) { hit.id = 'sintetico'; hit.path = 'research/sintetico/regions/queimado'; hit.name = '賽嘉飛行場'; }
}
const buf = Buffer.from(JSON.stringify(man));
const h = sha256(buf);
const dir = `${DATA}/${H20(h)}`;
fs.mkdirSync(dir, { recursive: true });
fs.writeFileSync(`${dir}/manifest.json`, buf);
const files = { ...baseCat, 'manifest.json': H20(h) };
const catBuf = Buffer.from(JSON.stringify({ format: 1, files }));
const nh = sha256(catBuf);
const cdir = `${DATA}/${H20(nh)}/catalog/base`;
fs.mkdirSync(cdir, { recursive: true });
fs.writeFileSync(`${cdir}.json`, catBuf);
let js2 = js.replace(/([`"]base[`"]:\s*[`"])[0-9a-f]{64}(`)/, `$1${nh}$2`);
fs.writeFileSync(`${DIR}/jogo-comum-Gy6qNQcZ.js`, js2, 'utf8');
console.log('base manifest →', H20(h), '；base catalog →', H20(nh));
console.log('manifest.region =', JSON.stringify(man.region));
