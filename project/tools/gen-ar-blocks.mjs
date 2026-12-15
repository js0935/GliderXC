// gen-ar-blocks.mjs — 補齊 world/ar 缺少的區塊（0..4 × 0..3），以現有區塊為模板改寫 tile/useful
import fs from 'node:fs';
import path from 'node:path';
import zlib from 'node:zlib';
import crypto from 'node:crypto';
const ROOT = path.resolve(import.meta.dirname, '..', '..');
const SITE = path.join(ROOT, 'site');
const DATA = `${SITE}/_data`;
const BUNDLE = `${SITE}/assets/jogo-comum-jEr9RU_W.js`;
const sha256 = b => crypto.createHash('sha256').update(b).digest('hex');
const H20 = h => h.slice(0, 20);
const B = 'regions/queimado';
const TILE = 7200, ORIGIN = -12000;
const NEED = [];
for (let iy = -2; iy <= 6; iy++) for (let ix = -2; ix <= 7; ix++) NEED.push(`${ix}_${iy}`);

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

const idxPath = `${DATA}/${cat['world/ar/index.json']}/${B}/world/ar/index.json`;
const idx = JSON.parse(fs.readFileSync(idxPath, 'utf8'));

// 取一個模板（優先 1_1）
const templateId = idx.blocos['1_1'] ? '1_1' : Object.keys(idx.blocos)[0];
const tplRaw = JSON.parse(zlib.gunzipSync(fs.readFileSync(`${DATA}/${cat[`world/ar/${idx.blocos[templateId].path}`]}/${B}/world/ar/${idx.blocos[templateId].path}`)).toString('utf8'));
console.log(`模板 ${templateId}，現有 ${Object.keys(idx.blocos).length} 塊`);

let added = 0;
for (const id of NEED) {
  if (idx.blocos[id]) continue;
  const [ix, iy] = id.split('_').map(Number);
  const j = JSON.parse(JSON.stringify(tplRaw));
  const useful = { west: ORIGIN + ix * TILE, south: ORIGIN + iy * TILE, east: ORIGIN + (ix + 1) * TILE, north: ORIGIN + (iy + 1) * TILE };
  if (j.value?.tile) { j.value.tile.id = id; j.value.tile.useful = useful; }
  if (j.value?.triggers) { j.value.triggers.id = id; j.value.triggers.useful = useful; }
  const buf = zlib.gzipSync(Buffer.from(JSON.stringify(j)), { level: 9 });
  const f = put(`world/ar/${id}.mga`, buf);
  idx.blocos[id] = { path: `${id}.mga`, bytes: f.bytes, sha256: f.h, min: idx.blocos[templateId].min, max: idx.blocos[templateId].max, voavel: true };
  added++;
}
console.log(`新增 ${added} 塊，總計 ${Object.keys(idx.blocos).length}`);
put('world/ar/index.json', Buffer.from(JSON.stringify(idx)));

const catBuf = Buffer.from(JSON.stringify({ format: 1, files: cat }));
const nh = sha256(catBuf);
const cdir = `${DATA}/${H20(nh)}/catalog/${B}`;
fs.mkdirSync(cdir, { recursive: true });
fs.writeFileSync(`${cdir}.json`, catBuf);
js = js.replace(new RegExp('([`"]' + B.replace(/\//g, '\\/') + '[`"]:\\s*[`"])[0-9a-f]{64}(`)'), `$1${nh}$2`);
fs.writeFileSync(BUNDLE, js, 'utf8');
console.log(`catalog → ${H20(nh)}`);
