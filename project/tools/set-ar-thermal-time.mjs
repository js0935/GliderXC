// set-ar-thermal-time.mjs — 把 .mga 內 thermal 的時間基準從 2022-09-24 移到 2026-09-16
// 就緒判斷用 bucket = floor((time - thermal.t0)/600)；t0 不搬，桶號永遠對不上。
import fs from 'node:fs';
import path from 'node:path';
import zlib from 'node:zlib';
import crypto from 'node:crypto';
const ROOT = path.resolve(import.meta.dirname, '..', '..');
const SITE = path.join(ROOT, 'site');
const DATA = `${SITE}/_data`;
const BUNDLE = `${SITE}/assets/jogo-comum-CwYuAyj0.js`;
const sha256 = b => crypto.createHash('sha256').update(b).digest('hex');
const H20 = h => h.slice(0, 20);
const B = 'regions/queimado';
const START = 1789527600;         // 2026-09-16T03:00Z
const STEP = 3600;
const LAT = 22.78581, LON = 120.65705, ELEV = 825;

let js = fs.readFileSync(BUNDLE, 'utf8');
const dtBody = () => js.match(/Dt=\{([^}]*)\}/)[1];
const dtOf = k => {
  const m = dtBody().match(new RegExp('[`"]' + k.replace(/\//g, '\\/') + '[`"]:`([0-9a-f]{64})`'));
  return m ? m[1] : null;
};
const cat = JSON.parse(fs.readFileSync(`${DATA}/${H20(dtOf(B))}/catalog/${B}.json`, 'utf8')).files;
const put = (logical, buf) => {
  const h = sha256(buf);
  const dir = `${DATA}/${H20(h)}/${B}`;
  fs.mkdirSync(path.dirname(`${dir}/${logical}`), { recursive: true });
  fs.writeFileSync(`${dir}/${logical}`, buf);
  cat[logical] = H20(h);
  return { h, bytes: buf.length };
};

const idx = JSON.parse(fs.readFileSync(`${DATA}/${cat['world/ar/index.json']}/${B}/world/ar/index.json`, 'utf8'));
idx.date = '2026-09-16';

let n = 0, noThermal = 0;
for (const [id, meta] of Object.entries(idx.blocos)) {
  const key = `world/ar/${meta.path}`;
  if (!cat[key]) continue;
  const j = JSON.parse(zlib.gunzipSync(fs.readFileSync(`${DATA}/${cat[key]}/${B}/${key}`)).toString('utf8'));
  const th = j.value?.thermal;
  if (!th) { noThermal++; continue; }
  // 時間基準
  th.t0 = START;
  if (Array.isArray(th.hours)) th.hours.forEach((h, i) => { if (h?.hour) h.hour.time = START + i * STEP; });
  if (th.day) {
    th.day.label = `2026-09-16 campo do dia em (${id})`;
    th.day.lat = LAT; th.day.lon = LON; th.day.modelElevation = ELEV; th.day.utcOffset = 28800;
    if (Array.isArray(th.day.hours)) th.day.hours.forEach((h, i) => { if (h) h.time = START + i * STEP; });
  }
  if (typeof th.key === 'string') th.key = th.key.split('2022-09-24').join('2026-09-16');
  if (th.cache && typeof th.cache === 'object') th.cache = { $: 'Map', entries: [] };
  const buf = zlib.gzipSync(Buffer.from(JSON.stringify(j)), { level: 9 });
  const f = put(key, buf);
  meta.sha256 = f.h; meta.bytes = f.bytes;
  n++;
}
if (idx.campo?.path) {
  const key = `world/ar/${idx.campo.path}`;
  if (cat[key]) {
    const j = JSON.parse(zlib.gunzipSync(fs.readFileSync(`${DATA}/${cat[key]}/${B}/${key}`)).toString('utf8'));
    const th = j.value?.thermal ?? j.value;
    if (th) {
      th.t0 = START;
      if (Array.isArray(th.hours)) th.hours.forEach((h, i) => { if (h?.hour) h.hour.time = START + i * STEP; });
      if (th.day) { th.day.lat = LAT; th.day.lon = LON; th.day.modelElevation = ELEV; th.day.utcOffset = 28800; }
      if (typeof th.key === 'string') th.key = th.key.split('2022-09-24').join('2026-09-16');
      if (th.cache && typeof th.cache === 'object') th.cache = { $: 'Map', entries: [] };
    }
    const buf = zlib.gzipSync(Buffer.from(JSON.stringify(j)), { level: 9 });
    const f = put(key, buf);
    idx.campo.sha256 = f.h; idx.campo.bytes = f.bytes;
    n++;
  }
}
put('world/ar/index.json', Buffer.from(JSON.stringify(idx)));
console.log(`thermal 時間基準已平移：${n} 個，無 thermal ${noThermal}`);

const catBuf = Buffer.from(JSON.stringify({ format: 1, files: cat }));
const nh = sha256(catBuf);
const cdir = `${DATA}/${H20(nh)}/catalog/${B}`;
fs.mkdirSync(cdir, { recursive: true });
fs.writeFileSync(`${cdir}.json`, catBuf);
js = js.replace(new RegExp('([`"]' + B.replace(/\//g, '\\/') + '[`"]:\\s*[`"])[0-9a-f]{64}(`)'), `$1${nh}$2`);
fs.writeFileSync(BUNDLE, js, 'utf8');
console.log(`catalog → ${H20(nh)}`);
