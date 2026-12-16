// shift-ar-time.mjs — 把 world/ar 的時間窗從 2022-09-24 平移到 2026-09-16
// index.json 的 date 與每個 .mga 的 triggers.hours 都是 2022-09-24；預設日改成 2026-09-16 後
// readyAir() 永遠不成立 → 「地形風還沒到」。
import fs from 'node:fs';
import path from 'node:path';
import zlib from 'node:zlib';
import crypto from 'node:crypto';

const ROOT = path.resolve(import.meta.dirname, '..', '..');
const SITE = path.join(ROOT, 'site');
const DATA = `${SITE}/_data`;
const BUNDLE = `${SITE}/assets/jogo-comum-4y-ItrbV.js`;
const sha256 = b => crypto.createHash('sha256').update(b).digest('hex');
const H20 = h => h.slice(0, 20);
const B = 'regions/queimado';

const OLD_START = 1664017200;          // 2022-09-24T03:00Z
const NEW_START = 1789527600;          // 2026-09-16T03:00Z
const DELTA = NEW_START - OLD_START;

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

const idxKey = 'world/ar/index.json';
const idx = JSON.parse(fs.readFileSync(`${DATA}/${cat[idxKey]}/${B}/${idxKey}`, 'utf8'));
console.log(`index.date ${idx.date} → 2026-09-16；blocos ${Object.keys(idx.blocos).length}，campo ${idx.campo?.path}`);
idx.date = '2026-09-16';

let shifted = 0, noHours = 0;
const shiftHours = (obj) => {
  const h = obj?.hours;
  if (!Array.isArray(h) || !h.length) return false;
  for (let i = 0; i < h.length; i++) h[i] += DELTA;
  return true;
};

// 1) 每個區塊
for (const [id, meta] of Object.entries(idx.blocos)) {
  const key = `world/ar/${meta.path}`;
  if (!cat[key]) { console.log(`  ⚠ catalog 缺 ${key}`); continue; }
  const j = JSON.parse(zlib.gunzipSync(fs.readFileSync(`${DATA}/${cat[key]}/${B}/${key}`)).toString('utf8'));
  const ok = shiftHours(j.value?.triggers);
  if (!ok) noHours++;
  else shifted++;
  const buf = zlib.gzipSync(Buffer.from(JSON.stringify(j)), { level: 9 });
  const f = put(key, buf);
  meta.sha256 = f.h;
  meta.bytes = f.bytes;
}

// 2) campo
if (idx.campo?.path) {
  const key = `world/ar/${idx.campo.path}`;
  if (cat[key]) {
    const j = JSON.parse(zlib.gunzipSync(fs.readFileSync(`${DATA}/${cat[key]}/${B}/${key}`)).toString('utf8'));
    const ok = shiftHours(j.value?.triggers) || shiftHours(j.value);
    if (ok) shifted++; else noHours++;
    const buf = zlib.gzipSync(Buffer.from(JSON.stringify(j)), { level: 9 });
    const f = put(key, buf);
    idx.campo.sha256 = f.h;
    idx.campo.bytes = f.bytes;
  }
}

const idxBuf = Buffer.from(JSON.stringify(idx));
put(idxKey, idxBuf);
console.log(`時間窗平移完成：${shifted} 個有 hours、${noHours} 個沒有`);

const catBuf = Buffer.from(JSON.stringify({ format: 1, files: cat }));
const nh = sha256(catBuf);
const dir = `${DATA}/${H20(nh)}/catalog/${B}`;
fs.mkdirSync(dir, { recursive: true });
fs.writeFileSync(`${dir}.json`, catBuf);
js = js.replace(new RegExp('([`"]' + B.replace(/\//g, '\\/') + '[`"]:\\s*[`"])[0-9a-f]{64}(`)'), `$1${nh}$2`);
fs.writeFileSync(BUNDLE, js, 'utf8');
console.log(`catalog → ${H20(nh)}`);
