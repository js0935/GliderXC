// legacy-minimal.mjs — 把 legacy 套件精簡成「只有地形」：region/height/landcover/map + 物理世界塊
// 原因：換了尺寸（1015×801 → 961×721）後，overview.bin / world/distant.json / hires/* / relief-wind.bin
// 仍是舊網格，引擎在建裁切時報 `Recorte fora da cobertura do solo`。
import fs from 'node:fs';
import crypto from 'node:crypto';
import path from 'node:path';

const ROOT = path.resolve(import.meta.dirname, '..', '..');
const SITE = path.join(ROOT, 'site');
const DATA = `${SITE}/_data`;
const BUNDLE = `${SITE}/assets/jogo-comum-0JzNk2bE.js`;
const sha256 = b => crypto.createHash('sha256').update(b).digest('hex');
const H20 = h => h.slice(0, 20);
const LEG = 'regions/queimado';
const KEEP = /^(region\.json|height\.bin|landcover\.bin|map\/map\.json|world\/fisico\/relevo\/.+)$/;

let js = fs.readFileSync(BUNDLE, 'utf8');
const dtBody = () => js.match(/Dt=\{([^}]*)\}/)[1];
const dtOf = k => {
  const m = dtBody().match(new RegExp('[`"]' + k.replace(/\//g, '\\/') + '[`"]:`([0-9a-f]{64})`'));
  return m ? m[1] : null;
};
const cat = JSON.parse(fs.readFileSync(`${DATA}/${H20(dtOf(LEG))}/catalog/${LEG}.json`, 'utf8')).files;
const files = {};
let dropped = 0, bytes = 0;
for (const [k, h] of Object.entries(cat)) {
  if (KEEP.test(k)) { files[k] = h; continue; }
  const f = `${DATA}/${h}/${LEG}/${k}`;
  if (fs.existsSync(f)) bytes += fs.statSync(f).size;
  dropped++;
}
console.log(`保留 ${Object.keys(files).length} 檔，移除 ${dropped} 檔（${(bytes / 1e6).toFixed(1)} MB）`);
console.log('保留清單:', Object.keys(files).filter(k => !k.startsWith('world/')).join(', '),
  '+ relevo', Object.keys(files).filter(k => k.startsWith('world/')).length, '塊');

const buf = Buffer.from(JSON.stringify({ format: 1, files }));
const nh = sha256(buf);
const dir = `${DATA}/${H20(nh)}/catalog/${LEG}`;
fs.mkdirSync(dir, { recursive: true });
fs.writeFileSync(`${dir}.json`, buf);
const re = new RegExp('([`"]' + LEG.replace(/\//g, '\\/') + '[`"]:\\s*[`"])[0-9a-f]{64}(`)');
js = js.replace(re, `$1${nh}$2`);
fs.writeFileSync(BUNDLE, js, 'utf8');
console.log(`catalog → ${H20(nh)}`);
