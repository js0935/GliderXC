// fix-day-elevation.mjs — day 檔的 latitude/longitude/elevation 要跟賽嘉地形一致
// 出生高度取自 days/<day>.json 的 response.elevation（巴西 556 m），地形卻是 825 m → 起飛即「重降落」。
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
const ROOT = path.resolve(import.meta.dirname, '..', '..');
const SITE = path.join(ROOT, 'site');
const DATA = `${SITE}/_data`;
const BUNDLE = `${SITE}/assets/jogo-comum-CwYuAyj0.js`;
const sha256 = b => crypto.createHash('sha256').update(b).digest('hex');
const H20 = h => h.slice(0, 20);
const LAT = 22.785, LON = 120.655, ELEV = 825;   // 地圖原點 (0,0) 的地形高度

let js = fs.readFileSync(BUNDLE, 'utf8');
const dtBody = () => js.match(/Dt=\{([^}]*)\}/)[1];
const dtOf = k => {
  const m = dtBody().match(new RegExp('[`"]' + k.replace(/\//g, '\\/') + '[`"]:`([0-9a-f]{64})`'));
  return m ? m[1] : null;
};
const cat = JSON.parse(fs.readFileSync(`${DATA}/${H20(dtOf('base'))}/catalog/base.json`, 'utf8')).files;

const files = { ...cat };
for (const key of Object.keys(cat)) {
  if (!/^days\/[0-9]{4}-[0-9]{2}-[0-9]{2}\.json$/.test(key)) continue;
  const src = `${DATA}/${cat[key]}/${key}`;
  if (!fs.existsSync(src)) continue;
  const j = JSON.parse(fs.readFileSync(src, 'utf8'));
  if (!j.response) continue;
  j.response.latitude = LAT;
  j.response.longitude = LON;
  j.response.elevation = ELEV;
  j.response.timezone = 'Asia/Taipei';
  j.response.utc_offset_seconds = 28800;
  const buf = Buffer.from(JSON.stringify(j));
  const h = sha256(buf);
  const dir = `${DATA}/${H20(h)}`;
  fs.mkdirSync(path.dirname(`${dir}/${key}`), { recursive: true });
  fs.writeFileSync(`${dir}/${key}`, buf);
  files[key] = H20(h);
  console.log(`${key}: elev 556 → ${ELEV}，lat/lon → 賽嘉 → ${H20(h)}`);
}

const catBuf = Buffer.from(JSON.stringify({ format: 1, files }));
const nh = sha256(catBuf);
const dir = `${DATA}/${H20(nh)}/catalog/base`;
fs.mkdirSync(dir, { recursive: true });
fs.writeFileSync(`${dir}.json`, catBuf);
js = js.replace(/([`"]base[`"]:\s*[`"])[0-9a-f]{64}(`)/, `$1${nh}$2`);
fs.writeFileSync(BUNDLE, js, 'utf8');
console.log(`base catalog → ${H20(nh)}`);
