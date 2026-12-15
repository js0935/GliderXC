// gen-mgr1.mjs — 從合成高度圖生成 MGR1 地形瓦片，並更新 sintetico 套件
// MGR1: magic + u32 ver + u32 nx + u32 ny + f64 cell + f64 x0 + f64 y0 + f64 halo + f64 scale
//       + int16 heights[nx*ny] (公寸) + uint8 covers[nx*ny]
import fs from 'node:fs';
import crypto from 'node:crypto';
import path from 'node:path';

const ROOT = path.resolve(import.meta.dirname, '..', '..');
const SITE = path.join(ROOT, 'site');
const BUNDLE = `${SITE}/assets/jogo-comum-jEr9RU_W.js`;
const PKG = 'research/sintetico';
const BUCKET = `${PKG}/regions/queimado`;
const sha256 = b => crypto.createHash('sha256').update(b).digest('hex');
const H20 = h => h.slice(0, 20);

// ---------- 讀合成高度圖 ----------
const HM_HASH = '1484296a978175f500cc'; // 合成 height.bin 的前 20 碼
const hmPath = `${SITE}/_data/${HM_HASH}/${BUCKET}/height.bin`;
const hm = fs.readFileSync(hmPath);
const NX = 1015, NY = 801, CELL = 30, X0 = -12000, Y0 = -12000;

// 原 relief index（取 blocos 清單）
const origCat = JSON.parse(fs.readFileSync(`${SITE}/_data/47cbb8a26588414fc18d/catalog/research/sc/regions/queimado.json`, 'utf8'));
const idxHash20 = origCat.files['world/fisico/relevo/index.json'];
const idxPath = `${SITE}/_data/${idxHash20}/research/sc/regions/queimado/world/fisico/relevo/index.json`;
const origIdx = JSON.parse(fs.readFileSync(idxPath, 'utf8'));
const blocos = origIdx.identidade.blocos;
console.log(`blocos: ${blocos.length}`);

// ---------- 取樣函式 ----------
function heightAt(xm, ym) {
  const gx = Math.round((xm - X0) / CELL);
  const gy = Math.round((ym - Y0) / CELL);
  const cx = Math.max(0, Math.min(NX - 1, gx));
  const cy = Math.max(0, Math.min(NY - 1, gy));
  return hm.readInt16LE((cy * NX + cx) * 2);   // 公寸
}

// ---------- 生成瓦片 ----------
const N = 361, HALO = 1800, TILE = 7200;
const newFiles = {};   // logical → hash20
for (const b of blocos) {
  const [tx, ty] = b.split('_').map(Number);
  const x0 = X0 + tx * TILE - HALO;
  const y0 = Y0 + ty * TILE - HALO;
  const buf = Buffer.alloc(56 + N * N * 2 + N * N);
  buf.write('MGR1', 0, 'ascii');
  buf.writeUInt32LE(1, 4);
  buf.writeUInt32LE(N, 8);
  buf.writeUInt32LE(N, 12);
  buf.writeDoubleLE(CELL, 16);
  buf.writeDoubleLE(x0, 24);
  buf.writeDoubleLE(y0, 32);
  buf.writeDoubleLE(HALO, 40);
  buf.writeDoubleLE(0.1, 48);
  for (let j = 0; j < N; j++) {
    for (let i = 0; i < N; i++) {
      const h = heightAt(x0 + i * CELL, y0 + j * CELL);
      buf.writeInt16LE(h, 56 + (j * N + i) * 2);
    }
  }
  const coverOff = 56 + N * N * 2;
  buf.fill(1, coverOff, coverOff + N * N);      // 覆蓋類別 1（草地）
  const h = sha256(buf);
  const dir = `${SITE}/_data/${H20(h)}/${BUCKET}/world/fisico/relevo`;
  fs.mkdirSync(dir, { recursive: true });
  fs.writeFileSync(`${dir}/${b}.bin`, buf);
  newFiles[`world/fisico/relevo/${b}.bin`] = H20(h);
}
console.log(`已生成 ${blocos.length} 個 MGR1 瓦片`);

// ---------- 新 index.json ----------
const newIdx = JSON.parse(JSON.stringify(origIdx));
newIdx.identidade.fonte.height = sha256(hm);
const idxBuf = Buffer.from(JSON.stringify(newIdx));
const idxHash = sha256(idxBuf);
const idxDir = `${SITE}/_data/${H20(idxHash)}/${BUCKET}/world/fisico/relevo`;
fs.mkdirSync(idxDir, { recursive: true });
fs.writeFileSync(`${idxDir}/index.json`, idxBuf);
newFiles['world/fisico/relevo/index.json'] = H20(idxHash);
console.log(`新 index.json → ${H20(idxHash)}`);

// ---------- 更新 sintetico regions catalog（目前 Dt 指向的版本）----------
let js = fs.readFileSync(BUNDLE, 'utf8');
const m = js.match(new RegExp('(?:`|")' + BUCKET.replace(/\//g, '\\/') + '(?:`|"):`([0-9a-f]{64})`'));
if (!m) throw new Error('找不到 sintetico bucket');
const curCatHash = m[1];
const curCat = JSON.parse(fs.readFileSync(`${SITE}/_data/${H20(curCatHash)}/catalog/${BUCKET}.json`, 'utf8'));
for (const [k, v] of Object.entries(newFiles)) curCat.files[k] = v;
const catBuf = Buffer.from(JSON.stringify(curCat));
const newCatHash = sha256(catBuf);
const catDir = `${SITE}/_data/${H20(newCatHash)}/catalog/${BUCKET}`;
fs.mkdirSync(catDir, { recursive: true });
fs.writeFileSync(`${catDir}.json`, catBuf);
js = js.replace(new RegExp('((?:`|")' + BUCKET.replace(/\//g, '\\/') + '(?:`|"):`)[0-9a-f]{64}(`)'), `$1${newCatHash}$2`);
fs.writeFileSync(BUNDLE, js, 'utf8');
console.log(`catalog 更新 → ${H20(newCatHash)}，Dt 已同步`);
