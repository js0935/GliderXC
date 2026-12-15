// gen-mgr1-saijia.mjs — 賽嘉地圖：生成 4×3 個 MGR1 瓦片（0..3 × 0..2）並更新索引/目錄
import fs from 'node:fs';
import crypto from 'node:crypto';
import path from 'node:path';

const ROOT = path.resolve(import.meta.dirname, '..', '..');
const SITE = path.join(ROOT, 'site');
const BUNDLE = `${SITE}/assets/jogo-comum-Gy6qNQcZ.js`;
const AB = `${SITE}/assets/abertura-A0GX5AKb.js`;
const BUCKET = 'research/sintetico/regions/queimado';
const sha256 = b => crypto.createHash('sha256').update(b).digest('hex');
const H20 = h => h.slice(0, 20);

// 合成高度圖
const hm = fs.readFileSync(`${SITE}/_data/1484296a978175f500cc/${BUCKET}/height.bin`);
const NX = 1015, NY = 801, CELL = 30, X0 = -12000, Y0 = -12000;
const heightAt = (xm, ym) => {
  const gx = Math.max(0, Math.min(NX - 1, Math.round((xm - X0) / CELL)));
  const gy = Math.max(0, Math.min(NY - 1, Math.round((ym - Y0) / CELL)));
  return hm.readInt16LE((gy * NX + gx) * 2);
};

// 4×3 瓦片（extent -12000..19200 × -12000..9600）
const N = 361, HALO = 1800, TILE = 7200;
const blocos = [];
for (let ty = 0; ty <= 2; ty++) for (let tx = 0; tx <= 3; tx++) blocos.push(`${tx}_${ty}`);
const newFiles = {};
for (const b of blocos) {
  const [tx, ty] = b.split('_').map(Number);
  const x0 = X0 + tx * TILE - HALO, y0 = Y0 + ty * TILE - HALO;
  const buf = Buffer.alloc(56 + N * N * 3);
  buf.write('MGR1', 0, 'ascii');
  buf.writeUInt32LE(1, 4); buf.writeUInt32LE(N, 8); buf.writeUInt32LE(N, 12);
  buf.writeDoubleLE(CELL, 16); buf.writeDoubleLE(x0, 24); buf.writeDoubleLE(y0, 32);
  buf.writeDoubleLE(HALO, 40); buf.writeDoubleLE(0.1, 48);
  for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) {
    buf.writeInt16LE(heightAt(x0 + i * CELL, y0 + j * CELL), 56 + (j * N + i) * 2);
  }
  buf.fill(1, 56 + N * N * 2, 56 + N * N * 3);
  const h = sha256(buf);
  const dir = `${SITE}/_data/${H20(h)}/${BUCKET}/world/fisico/relevo`;
  fs.mkdirSync(dir, { recursive: true });
  fs.writeFileSync(`${dir}/${b}.bin`, buf);
  newFiles[`world/fisico/relevo/${b}.bin`] = H20(h);
}
console.log(`已生成 ${blocos.length} 個瓦片`);

// 新 index
const idx = {
  formato: 1,
  identidade: {
    mapId: 'sintetico', formato: 'MGR1',
    codigo: sha256(Buffer.from(blocos.join(','))),
    grade: { x0: X0, y0: Y0, tileM: TILE },
    celula: 30, haloM: HALO,
    fonte: { height: sha256(hm), landcover: sha256(Buffer.from('synthetic')) },
    blocos, contato: blocos.slice()
  },
  arquivos: {}
};
for (const [k, v] of Object.entries(newFiles)) {
  idx.arquivos[k.replace('world/fisico/relevo/', '')] = { bytes: 391019, sha256: v };
}
const idxBuf = Buffer.from(JSON.stringify(idx));
const idxHash = sha256(idxBuf);
const idxDir = `${SITE}/_data/${H20(idxHash)}/${BUCKET}/world/fisico/relevo`;
fs.mkdirSync(idxDir, { recursive: true });
fs.writeFileSync(`${idxDir}/index.json`, idxBuf);
newFiles['world/fisico/relevo/index.json'] = H20(idxHash);
console.log(`index → ${H20(idxHash)}`);

// catalog + Dt
let js = fs.readFileSync(BUNDLE, 'utf8');
const m = js.match(new RegExp('(?:`|")' + BUCKET.replace(/\//g, '\\/') + '(?:`|"):`([0-9a-f]{64})`'));
const cat = JSON.parse(fs.readFileSync(`${SITE}/_data/${H20(m[1])}/catalog/${BUCKET}.json`, 'utf8'));
for (const [k, v] of Object.entries(newFiles)) cat.files[k] = v;
const catBuf = Buffer.from(JSON.stringify(cat));
const catHash = sha256(catBuf);
const catDir = `${SITE}/_data/${H20(catHash)}/catalog/${BUCKET}`;
fs.mkdirSync(catDir, { recursive: true });
fs.writeFileSync(`${catDir}.json`, catBuf);
js = js.replace(new RegExp('((?:`|")' + BUCKET.replace(/\//g, '\\/') + '(?:`|"):`)[0-9a-f]{64}(`)'), `$1${catHash}$2`);
fs.writeFileSync(BUNDLE, js, 'utf8');

// Vp extent 4×3
let ab = fs.readFileSync(AB, 'utf8');
ab = ab.replace(
  /,"sintetico\.json":\{\.\.\.Fp,origin:\{lat:22\.785,lon:120\.655\},extentM:\{[^}]*\}/,
  ',"sintetico.json":{...Fp,origin:{lat:22.785,lon:120.655},extentM:{west:-12000,east:16800,south:-12000,north:9600}'
);
fs.writeFileSync(AB, ab, 'utf8');
console.log('catalog/Dt/Vp 已更新（4×3 範圍）');
