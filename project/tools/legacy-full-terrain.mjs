// legacy-full-terrain.mjs — 用「完整舊資產」+「賽嘉地形」組 legacy 套件
// 地形載入器需要 overview/fino/hires/tiles/ar 等衍生檔；這些沿用舊的（內容是巴西的），
// 只把 height/landcover/region/map/fisico-relevo 換成賽嘉。
import fs from 'node:fs';
import crypto from 'node:crypto';
import path from 'node:path';
const ROOT = path.resolve(import.meta.dirname, '..', '..');
const SITE = path.join(ROOT, 'site');
const DATA = `${SITE}/_data`;
const BUNDLE = `${SITE}/assets/jogo-comum-Cd-_07wP.js`;
const sha256 = b => crypto.createHash('sha256').update(b).digest('hex');
const H20 = h => h.slice(0, 20);
const LEG = 'regions/queimado';
const OLD = '20d835eb7c214d38ab70';
const NEWTER = /^(region\.json|height\.bin|landcover\.bin|map\/map\.json|world\/fisico\/relevo\/.+)$/;

let js = fs.readFileSync(BUNDLE, 'utf8');
const dtBody = () => js.match(/Dt=\{([^}]*)\}/)[1];
const dtOf = k => {
  const m = dtBody().match(new RegExp('[`"]' + k.replace(/\//g, '\\/') + '[`"]:`([0-9a-f]{64})`'));
  return m ? m[1] : null;
};
const cur = JSON.parse(fs.readFileSync(`${DATA}/${H20(dtOf(LEG))}/catalog/${LEG}.json`, 'utf8')).files;
const old = JSON.parse(fs.readFileSync(`${DATA}/${OLD}/catalog/${LEG}.json`, 'utf8')).files;

const files = {};
let fromOld = 0, fromNew = 0;
for (const [k, h] of Object.entries(old)) {
  if (NEWTER.test(k)) continue;
  if (!fs.existsSync(`${DATA}/${h}/${LEG}/${k}`)) continue;
  files[k] = h; fromOld++;
}
for (const [k, h] of Object.entries(cur)) {
  if (!NEWTER.test(k)) continue;
  files[k] = h; fromNew++;
}
console.log(`舊資產 ${fromOld} 檔 + 賽嘉地形 ${fromNew} 檔 = ${Object.keys(files).length} 檔`);

const buf = Buffer.from(JSON.stringify({ format: 1, files }));
const nh = sha256(buf);
const dir = `${DATA}/${H20(nh)}/catalog/${LEG}`;
fs.mkdirSync(dir, { recursive: true });
fs.writeFileSync(`${dir}.json`, buf);
js = js.replace(new RegExp('([`"]' + LEG.replace(/\//g, '\\/') + '[`"]:\\s*[`"])[0-9a-f]{64}(`)'), `$1${nh}$2`);
fs.writeFileSync(BUNDLE, js, 'utf8');
console.log(`catalog → ${H20(nh)}`);
