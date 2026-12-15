// legacy-map-origin-only.mjs — 只改 map/map.json 的 origin，其餘欄位（points/named/lcvl/binary）全部保留
// 教訓：把 points/named 等陣列刪掉會讓引擎在 HA() 內對 undefined 呼叫 .find()
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
const ROOT = path.resolve(import.meta.dirname, '..', '..');
const SITE = path.join(ROOT, 'site');
const DATA = `${SITE}/_data`;
const BUNDLE = `${SITE}/assets/jogo-comum-HB_RT7uI.js`;
const sha256 = b => crypto.createHash('sha256').update(b).digest('hex');
const H20 = h => h.slice(0, 20);
const LEG = 'regions/queimado';
const ORIG = '20d835eb7c214d38ab70';

let js = fs.readFileSync(BUNDLE, 'utf8');
const dtBody = () => js.match(/Dt=\{([^}]*)\}/)[1];
const dtOf = k => {
  const m = dtBody().match(new RegExp('[`"]' + k.replace(/\//g, '\\/') + '[`"]:`([0-9a-f]{64})`'));
  return m ? m[1] : null;
};
const cur = JSON.parse(fs.readFileSync(`${DATA}/${H20(dtOf(LEG))}/catalog/${LEG}.json`, 'utf8')).files;
const origCat = JSON.parse(fs.readFileSync(`${DATA}/${ORIG}/catalog/${LEG}.json`, 'utf8')).files;
const map = JSON.parse(fs.readFileSync(`${DATA}/${origCat['map/map.json']}/${LEG}/map/map.json`, 'utf8'));
map.origin = { lat: 22.785, lon: 120.655 };
map.region = 'queimado';
// sources 必須保留：HA() 用它組版權字串，缺了會 undefined.find
const buf = Buffer.from(JSON.stringify(map));
const h = sha256(buf);
const dir = `${DATA}/${H20(h)}/${LEG}`;
fs.mkdirSync(path.dirname(`${dir}/map/map.json`), { recursive: true });
fs.writeFileSync(`${dir}/map/map.json`, buf);
const files = { ...cur, 'map/map.json': H20(h) };
const catBuf = Buffer.from(JSON.stringify({ format: 1, files }));
const nh = sha256(catBuf);
const cdir = `${DATA}/${H20(nh)}/catalog/${LEG}`;
fs.mkdirSync(cdir, { recursive: true });
fs.writeFileSync(`${cdir}.json`, catBuf);
js = js.replace(new RegExp('([`"]' + LEG.replace(/\//g, '\\/') + '[`"]:\\s*[`"])[0-9a-f]{64}(`)'), `$1${nh}$2`);
fs.writeFileSync(BUNDLE, js, 'utf8');
console.log(`map/map.json 完整欄位 + origin 台灣（${buf.length} B）→ ${H20(h)}；catalog ${H20(nh)}`);
console.log('保留鍵:', Object.keys(map).join(', '));
