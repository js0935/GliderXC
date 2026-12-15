// shift-ar-events.mjs — 把每個 .mga 的熱氣流事件時間搬到 2026-09-16，並重建時間桶索引
// 事件結構：{x,y,ground,base,birth,life,strength,radiusScale,shape}
// bucketStart/bucketItems 是「600 秒一桶」的 CSR 索引，必須隨 birth 一起重建。
import fs from 'node:fs';
import path from 'node:path';
import zlib from 'node:zlib';
import crypto from 'node:crypto';

const ROOT = path.resolve(import.meta.dirname, '..', '..');
const SITE = path.join(ROOT, 'site');
const DATA = `${SITE}/_data`;
const BUNDLE = `${SITE}/assets/jogo-comum-N6X5D4u0.js`;
const sha256 = b => crypto.createHash('sha256').update(b).digest('hex');
const H20 = h => h.slice(0, 20);
const B = 'regions/queimado';
const OLD_T0 = 1663988400, NEW_T0 = 1789527600;
const DELTA = NEW_T0 - OLD_T0;
const BUCKET = 600, NB = 140;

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
const decodeI32 = o => o && o.data ? Buffer.from(o.data, 'base64') : null;
const encodeI32 = arr => ({ $: 'Int32Array', length: arr.length, data: Buffer.from(new Int32Array(arr).buffer).toString('base64') });

const idx = JSON.parse(fs.readFileSync(`${DATA}/${cat['world/ar/index.json']}/${B}/world/ar/index.json`, 'utf8'));
const ids = Object.keys(idx.blocos);

// 1) 讀全部，統計事件數
const blocks = new Map();
for (const id of ids) {
  const key = `world/ar/${idx.blocos[id].path}`;
  if (!cat[key]) continue;
  const j = JSON.parse(zlib.gunzipSync(fs.readFileSync(`${DATA}/${cat[key]}/${B}/${key}`)).toString('utf8'));
  blocks.set(id, j);
}
let withEv = 0, shifted = 0;
for (const [id, j] of blocks) {
  const th = j.value?.thermal;
  const ev = th?.events;
  if (!Array.isArray(ev) || !ev.length) continue;
  withEv++;
  for (const e of ev) e.birth += DELTA;
  shifted += ev.length;
  // 重建桶索引
  const counts = new Int32Array(NB);
  const buckets = new Int32Array(ev.length);
  for (let i = 0; i < ev.length; i++) {
    let b = Math.floor((ev[i].birth - NEW_T0) / BUCKET);
    if (b < 0) b = 0; if (b >= NB) b = NB - 1;
    buckets[i] = b;
    counts[b]++;
  }
  const start = new Int32Array(NB + 1);
  for (let i = 0; i < NB; i++) start[i + 1] = start[i] + counts[i];
  const cursor = Int32Array.from(start.subarray(0, NB));
  const items = new Int32Array(ev.length);
  for (let i = 0; i < ev.length; i++) items[cursor[buckets[i]]++] = i;
  th.bucketStart = encodeI32(start);
  th.bucketItems = encodeI32(items);
  th.t0 = NEW_T0;
}
console.log(`有事件的區塊 ${withEv}，平移事件 ${shifted} 個`);

// 2) 空區塊：從最近的有事件區塊借（位移 x/y 到自己的 tile）
const donorId = ids.find(id => {
  const th = blocks.get(id)?.value?.thermal;
  return Array.isArray(th?.events) && th.events.length > 1000;
});
console.log('捐贈區塊:', donorId);
let borrowed = 0;
if (donorId) {
  const donor = blocks.get(donorId);
  const dUseful = donor.value.tile.useful;
  const dEv = donor.value.thermal.events;
  for (const [id, j] of blocks) {
    const th = j.value?.thermal;
    if (Array.isArray(th?.events) && th.events.length) continue;
    const u = j.value?.tile?.useful;
    if (!u) continue;
    const dx = (u.west + u.east) / 2 - (dUseful.west + dUseful.east) / 2;
    const dy = (u.south + u.north) / 2 - (dUseful.south + dUseful.north) / 2;
    const ev = dEv
      .filter(e => {
        const x = e.x + dx, y = e.y + dy;
        return x >= u.west - 1000 && x <= u.east + 1000 && y >= u.south - 1000 && y <= u.north + 1000;
      })
      .map(e => ({ ...e, x: e.x + dx, y: e.y + dy }));
    if (!ev.length) continue;
    th.events = ev;
    const counts = new Int32Array(NB);
    const buckets = new Int32Array(ev.length);
    for (let i = 0; i < ev.length; i++) {
      let b = Math.floor((ev[i].birth - NEW_T0) / BUCKET);
      if (b < 0) b = 0; if (b >= NB) b = NB - 1;
      buckets[i] = b; counts[b]++;
    }
    const start = new Int32Array(NB + 1);
    for (let i = 0; i < NB; i++) start[i + 1] = start[i] + counts[i];
    const cursor = Int32Array.from(start.subarray(0, NB));
    const items = new Int32Array(ev.length);
    for (let i = 0; i < ev.length; i++) items[cursor[buckets[i]]++] = i;
    th.bucketStart = encodeI32(start);
    th.bucketItems = encodeI32(items);
    th.t0 = NEW_T0;
    borrowed++;
  }
}
console.log(`借到熱氣流的空區塊 ${borrowed} 個`);

// 3) 寫回
let written = 0;
for (const [id, j] of blocks) {
  const key = `world/ar/${idx.blocos[id].path}`;
  const buf = zlib.gzipSync(Buffer.from(JSON.stringify(j)), { level: 9 });
  const f = put(key, buf);
  idx.blocos[id].sha256 = f.h;
  idx.blocos[id].bytes = f.bytes;
  written++;
}
put('world/ar/index.json', Buffer.from(JSON.stringify(idx)));
console.log(`寫回 ${written} 個區塊`);

const catBuf = Buffer.from(JSON.stringify({ format: 1, files: cat }));
const nh = sha256(catBuf);
const cdir = `${DATA}/${H20(nh)}/catalog/${B}`;
fs.mkdirSync(cdir, { recursive: true });
fs.writeFileSync(`${cdir}.json`, catBuf);
js = js.replace(new RegExp('([`"]' + B.replace(/\//g, '\\/') + '[`"]:\\s*[`"])[0-9a-f]{64}(`)'), `$1${nh}$2`);
fs.writeFileSync(BUNDLE, js, 'utf8');
console.log(`catalog → ${H20(nh)}`);
