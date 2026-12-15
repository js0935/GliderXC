// legacy-map-def.mjs — 把 legacy 地圖定義（map/map.json）改成賽嘉，並移除巴西的建築/道路資料
// 驗證式：region.json 的 x0/y0/nx/ny 必須等於 map.json 的 extent + cellM 推出的值
//   nx = ceil((east - west)/30) + 1、ny = ceil((north - south)/30) + 1
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';

const ROOT = path.resolve(import.meta.dirname, '..', '..');
const SITE = path.join(ROOT, 'site');
const DATA = `${SITE}/_data`;
const BUNDLE = `${SITE}/assets/jogo-comum-j7IBJ6-F.js`;
const sha256 = b => crypto.createHash('sha256').update(b).digest('hex');
const H20 = h => h.slice(0, 20);
const LEG = 'regions/queimado';

let js = fs.readFileSync(BUNDLE, 'utf8');
const dtBody = () => js.match(/Dt=\{([^}]*)\}/)[1];
const dtOf = k => {
  const m = dtBody().match(new RegExp('[`"]' + k.replace(/\//g, '\\/') + '[`"]:`([0-9a-f]{64})`'));
  return m ? m[1] : null;
};
const setDt = (k, h) => {
  const re = new RegExp('([`"]' + k.replace(/\//g, '\\/') + '[`"]:\\s*[`"])[0-9a-f]{64}(`)');
  if (re.test(js)) js = js.replace(re, `$1${h}$2`);
};
const put = (bucket, logical, buf) => {
  const h = sha256(buf);
  const dir = `${DATA}/${H20(h)}/${bucket}`;
  fs.mkdirSync(path.dirname(`${dir}/${logical}`), { recursive: true });
  fs.writeFileSync(`${dir}/${logical}`, buf);
  return { h, bytes: buf.length };
};

const cat = JSON.parse(fs.readFileSync(`${DATA}/${H20(dtOf(LEG))}/catalog/${LEG}.json`, 'utf8')).files;
const map = JSON.parse(fs.readFileSync(`${DATA}/${cat['map/map.json']}/${LEG}/map/map.json`, 'utf8'));

// 只保留地圖定義需要的欄位（建築/道路/電力線/俱樂部全部移除 → 也不再有 OSM 版權字串）
const slim = {
  region: 'queimado',
  origin: { lat: 22.785, lon: 120.655 },
  extent: { west: -12000, south: -12000, east: 16800, north: 9600 },
  indexCell: map.indexCell ?? 800,
  enums: map.enums ?? {}
};
const f = put(LEG, 'map/map.json', Buffer.from(JSON.stringify(slim)));
const files = { ...cat, 'map/map.json': H20(f.h) };
console.log(`map/map.json → ${f.bytes} B（移除建築/道路/版權，extent 改為 28800×21600）`);

// 追蹤圖層（traced）是巴西的向量疊圖，直接移除
let dropped = 0;
for (const k of Object.keys(files)) {
  if (k.startsWith('map/traced')) { delete files[k]; dropped++; }
}
console.log(`移除 traced 圖層 ${dropped} 檔`);

const catBuf = Buffer.from(JSON.stringify({ format: 1, files }));
const nh = sha256(catBuf);
const dir = `${DATA}/${H20(nh)}/catalog/${LEG}`;
fs.mkdirSync(dir, { recursive: true });
fs.writeFileSync(`${dir}.json`, catBuf);
setDt(LEG, nh);
fs.writeFileSync(BUNDLE, js, 'utf8');
console.log(`catalog → ${H20(nh)}（${Object.keys(files).length} 檔）`);
