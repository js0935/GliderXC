// make-taiwan-map.mjs — 從 SRTM DEM 生成賽嘉飛行場的 height.bin（Int16 公寸）
// 區域：origin = 賽嘉起飛場 (22.7850N, 120.6550E)，30m 網格，1015×801
import fs from 'node:fs';
import crypto from 'node:crypto';
import path from 'node:path';

const ROOT = path.resolve(import.meta.dirname, '..', '..');
const SITE = path.join(ROOT, 'site');
const DEM = 'D:/GliderXC/dem/N22E120.hgt';
const OUT_DIR = `${SITE}/_data/1484296a978175f500cc/research/sintetico/regions/queimado`;
const BUCKET = 'research/sintetico/regions/queimado';
const BUNDLE = `${SITE}/assets/jogo-comum-HB_RT7uI.js`;
const sha256 = b => crypto.createHash('sha256').update(b).digest('hex');

// 遊戲網格（與 queimado 相同）
const NX = 1015, NY = 801, CELL = 30, X0 = -12000, Y0 = -12000;
// 賽嘉原點（起飛場附近）
const LAT0 = 22.7850, LON0 = 120.6550;

// SRTM N22E120: 3601×3601，第 0 列 = 23°N，第 3600 列 = 22°N；第 0 行 = 120°E
const dem = fs.readFileSync(DEM);
const S = 3601;
function demAt(lat, lon) {
  const fy = (23 - lat) * 3600;          // 列
  const fx = (lon - 120) * 3600;         // 行
  const y0 = Math.floor(fy), x0 = Math.floor(fx);
  if (y0 < 0 || y0 >= S - 1 || x0 < 0 || x0 >= S - 1) return 0;
  const ty = fy - y0, tx = fx - x0;
  const h = (yy, xx) => { const v = dem.readInt16BE((yy * S + xx) * 2); return v < -1000 ? 0 : v; };
  const a = h(y0, x0) * (1 - tx) + h(y0, x0 + 1) * tx;
  const b = h(y0 + 1, x0) * (1 - tx) + h(y0 + 1, x0 + 1) * tx;
  return a * (1 - ty) + b * ty;
}

const buf = Buffer.alloc(NX * NY * 2);
let min = 1e9, max = -1e9;
for (let j = 0; j < NY; j++) {
  for (let i = 0; i < NX; i++) {
    const xm = X0 + i * CELL, ym = Y0 + j * CELL;
    const lat = LAT0 + ym / 111320;
    const lon = LON0 + xm / (111320 * Math.cos(lat * Math.PI / 180));
    const elev = demAt(lat, lon);
    if (elev < min) min = elev;
    if (elev > max) max = elev;
    const dm = Math.max(-32768, Math.min(32767, Math.round(elev * 10)));
    buf.writeInt16LE(dm, (j * NX + i) * 2);
  }
}
fs.writeFileSync(`${OUT_DIR}/height.bin`, buf);
console.log(`height.bin 已生成（賽嘉）：高度 ${min.toFixed(0)}–${max.toFixed(0)} m`);

// 更新 catalog（height 條目）＋Dt
const hHash = sha256(buf), h20 = hHash.slice(0, 20);
const newDir = `${SITE}/_data/${h20}/${BUCKET}`;
fs.mkdirSync(newDir, { recursive: true });
fs.writeFileSync(`${newDir}/height.bin`, buf);

let js = fs.readFileSync(BUNDLE, 'utf8');
const m = js.match(new RegExp('(?:`|")' + BUCKET.replace(/\//g, '\\/') + '(?:`|"):`([0-9a-f]{64})`'));
if (!m) throw new Error('找不到 bucket');
const curCat = JSON.parse(fs.readFileSync(`${SITE}/_data/${m[1].slice(0, 20)}/catalog/${BUCKET}.json`, 'utf8'));
curCat.files['height.bin'] = h20;
const catBuf = Buffer.from(JSON.stringify(curCat));
const catHash = sha256(catBuf);
const catDir = `${SITE}/_data/${catHash.slice(0, 20)}/catalog/${BUCKET}`;
fs.mkdirSync(catDir, { recursive: true });
fs.writeFileSync(`${catDir}.json`, catBuf);
js = js.replace(new RegExp('((?:`|")' + BUCKET.replace(/\//g, '\\/') + '(?:`|"):`)[0-9a-f]{64}(`)'), `$1${catHash}$2`);
fs.writeFileSync(BUNDLE, js, 'utf8');
console.log(`catalog 更新 → ${catHash.slice(0, 20)}…，Dt 同步`);
