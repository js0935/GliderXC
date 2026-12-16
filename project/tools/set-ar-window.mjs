// set-ar-window.mjs — 決定性地把 world/ar 的時間窗設成 2026-09-16（可重複執行）
import fs from 'node:fs';
import path from 'node:path';
import zlib from 'node:zlib';
import crypto from 'node:crypto';
const ROOT = path.resolve(import.meta.dirname, '..', '..');
const SITE = path.join(ROOT, 'site');
const DATA = `${SITE}/_data`;
const BUNDLE = `${SITE}/assets/jogo-comum-Cd-_07wP.js`;
const sha256 = b => crypto.createHash('sha256').update(b).digest('hex');
const H20 = h => h.slice(0, 20);
const B = 'regions/queimado';
const START = 1789527600;   // 2026-09-16T03:00Z
const STEP = 3600;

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

let n = 0, noHours = 0;
const setHours = (obj) => {
  const h = obj?.hours;
  if (!Array.isArray(h) || !h.length) return false;
  for (let i = 0; i < h.length; i++) h[i] = START + i * STEP;
  return true;
};

for (const [id, meta] of Object.entries(idx.blocos)) {
  const key = `world/ar/${meta.path}`;
  if (!cat[key]) continue;
  const j = JSON.parse(zlib.gunzipSync(fs.readFileSync(`${DATA}/${cat[key]}/${B}/${key}`)).toString('utf8'));
  if (setHours(j.value?.triggers)) n++; else noHours++;
  const buf = zlib.gzipSync(Buffer.from(JSON.stringify(j)), { level: 9 });
  const f = put(key, buf);
  meta.sha256 = f.h; meta.bytes = f.bytes;
}
if (idx.campo?.path) {
  const key = `world/ar/${idx.campo.path}`;
  if (cat[key]) {
    const j = JSON.parse(zlib.gunzipSync(fs.readFileSync(`${DATA}/${cat[key]}/${B}/${key}`)).toString('utf8'));
    if (setHours(j.value?.triggers) || setHours(j.value)) n++; else noHours++;
    const buf = zlib.gzipSync(Buffer.from(JSON.stringify(j)), { level: 9 });
    const f = put(key, buf);
    idx.campo.sha256 = f.h; idx.campo.bytes = f.bytes;
  }
}
put('world/ar/index.json', Buffer.from(JSON.stringify(idx)));
console.log(`時間窗設為 ${START} + i*3600：${n} 個，無 hours ${noHours}`);

const catBuf = Buffer.from(JSON.stringify({ format: 1, files: cat }));
const nh = sha256(catBuf);
const cdir = `${DATA}/${H20(nh)}/catalog/${B}`;
fs.mkdirSync(cdir, { recursive: true });
fs.writeFileSync(`${cdir}.json`, catBuf);
js = js.replace(new RegExp('([`"]' + B.replace(/\//g, '\\/') + '[`"]:\\s*[`"])[0-9a-f]{64}(`)'), `$1${nh}$2`);
fs.writeFileSync(BUNDLE, js, 'utf8');
console.log(`catalog → ${H20(nh)}`);
