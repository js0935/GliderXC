// gen-fino-all.mjs — 依實際 MGF1 規格生成賽嘉的 world/fino（20 個區塊）
// 88 B 標頭 | height Uint16(nx²) | canopy Uint8(nx²) | flags Uint8(nx²) | cover Uint8(cn²) | ridge Uint8(rn²) | valley Uint8(rn²)
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';

const ROOT = path.resolve(import.meta.dirname, '..', '..');
const SITE = path.join(ROOT, 'site');
const DATA = `${SITE}/_data`;
const BUNDLE = `${SITE}/assets/jogo-comum-Gy6qNQcZ.js`;
const DEM = 'D:/GliderXC/dem/N22E120.hgt';
const sha256 = b => crypto.createHash('sha256').update(b).digest('hex');
const H20 = h => h.slice(0, 20);
const B = 'regions/queimado';

const CELL = 10, HALO = 6, SIDE = 733, CN = 247, COVER_HALO = 3, RN = 361, RELIEF_STEP = 2;
const TILE = 7200, ORIGIN = -12000;
const HS = 0.1;                 // heightScale
const RIDGE_SCALE = 0.4, VALLEY_SCALE = 2.0;
const FLAG_HEIGHT = 1, FLAG_FILLED = 2, FLAG_PREPARED = 64;
const LAT = 22.78581, LON = 120.65705;

const dem = fs.readFileSync(DEM);
const S = 3601, la0 = 22, lo0 = 120;
const demAt = (lat, lon) => {
  const fy = (la0 + 1 - lat) * 3600, fx = (lon - lo0) * 3600;
  const y = Math.floor(fy), x = Math.floor(fx);
  if (y < 0 || y >= S - 1 || x < 0 || x >= S - 1) return 0;
  const ty = fy - y, tx = fx - x;
  const h = (yy, xx) => { const v = dem.readInt16BE((yy * S + xx) * 2); return (v < -20 || v === -32768) ? 0 : v; };
  const a = h(y, x) * (1 - tx) + h(y, x + 1) * tx;
  const b = h(y + 1, x) * (1 - tx) + h(y + 1, x + 1) * tx;
  return a * (1 - ty) + b * ty;
};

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

const finoPath = `${DATA}/${cat['world/fino/fino.json']}/${B}/world/fino/fino.json`;
const fino = JSON.parse(fs.readFileSync(finoPath, 'utf8'));
console.log(`fino tiles ${fino.tiles.length}`);

let done = 0;
for (const t of fino.tiles) {
  const x0 = ORIGIN + t.ix * TILE - HALO * CELL;
  const y0 = ORIGIN + t.iy * TILE - HALO * CELL;
  const buf = Buffer.alloc(88 + 4 * SIDE * SIDE + CN * CN + 2 * RN * RN);
  buf.write('MGF1', 0, 'ascii');
  buf.writeUInt16LE(1, 4);
  buf.writeInt32LE(t.ix, 8);
  buf.writeInt32LE(t.iy, 12);
  buf.writeDoubleLE(x0, 16);
  buf.writeDoubleLE(y0, 24);
  buf.writeDoubleLE(HS, 32);
  buf.writeDoubleLE(RIDGE_SCALE, 40);
  buf.writeDoubleLE(VALLEY_SCALE, 48);
  buf.writeDoubleLE(CELL, 56);
  buf.writeUInt32LE(SIDE, 64);
  buf.writeUInt32LE(HALO, 68);
  buf.writeUInt32LE(CN, 72);
  buf.writeUInt32LE(COVER_HALO, 76);
  buf.writeUInt32LE(RN, 80);
  buf.writeUInt16LE(RELIEF_STEP, 84);
  buf.writeUInt16LE(3, 86);          // coverCellM / cellM

  const oH = 88, oCanopy = oH + 2 * SIDE * SIDE, oFlags = oCanopy + SIDE * SIDE;
  const oCover = oFlags + SIDE * SIDE, oRidge = oCover + CN * CN, oValley = oRidge + RN * RN;

  let mn = 1e9, mx = -1e9;
  const hAt = (i, j) => buf.readUInt16LE(oH + (j * SIDE + i) * 2);
  for (let j = 0; j < SIDE; j++) {
    const lat = LAT + (y0 + j * CELL) / 111320;
    const mPerLon = 111320 * Math.cos(lat * Math.PI / 180);
    for (let i = 0; i < SIDE; i++) {
      const lon = LON + (x0 + i * CELL) / mPerLon;
      const raw = Math.max(0, Math.min(65535, Math.round(demAt(lat, lon) / HS)));
      buf.writeUInt16LE(raw, oH + (j * SIDE + i) * 2);
      buf[oCanopy + j * SIDE + i] = 0;                       // 樹冠歸零，避免起飛即碰撞
      buf[oFlags + j * SIDE + i] = FLAG_HEIGHT | FLAG_FILLED | FLAG_PREPARED;
      const m = raw * HS;
      if (m < mn) mn = m; if (m > mx) mx = m;
    }
  }
  // cover：0 水、1 裸地、2 草、3 林、4 建成（依高度粗分）
  for (let j = 0; j < CN; j++) for (let i = 0; i < CN; i++) {
    const si = Math.min(SIDE - 1, Math.round((i - COVER_HALO) * (30 / CELL)) + HALO);
    const sj = Math.min(SIDE - 1, Math.round((j - COVER_HALO) * (30 / CELL)) + HALO);
    const m = hAt(Math.max(0, si), Math.max(0, sj)) * HS;
    buf[oCover + j * CN + i] = m <= 2 ? 0 : (m < 200 ? 2 : (m < 900 ? 3 : 1));
  }
  // ridge / valley：粗解析度（step 2）的地形起伏，0..255 量化
  for (let j = 0; j < RN; j++) for (let i = 0; i < RN; i++) {
    const si = Math.min(SIDE - 1, HALO + i * RELIEF_STEP);
    const sj = Math.min(SIDE - 1, HALO + j * RELIEF_STEP);
    const m = hAt(si, sj) * HS;
    const ridge = Math.max(0, Math.min(255, Math.round((m - mn) / Math.max(1, (mx - mn)) * 255)));
    buf[oRidge + j * RN + i] = ridge;
    buf[oValley + j * RN + i] = 255 - ridge;
  }

  const f = put(`world/fino/blocos/${t.ix}_${t.iy}.mgf`, buf);
  t.raster.sha256 = f.h;
  t.raster.bytes = f.bytes;
  t.raster.decodedBytes = f.bytes;
  t.minM = +mn.toFixed(2); t.maxM = +mx.toFixed(2);
  t.ground = { minM: +mn.toFixed(2), maxM: +mx.toFixed(2) };
  t.coverage = { measured: 1, filled: 1, legacy: 0, sea: 0, missing: 0 };
  done++;
}
console.log(`生成 ${done} 個 MGF1 區塊`);

const finoBuf = Buffer.from(JSON.stringify(fino));
put('world/fino/fino.json', finoBuf);

const catBuf = Buffer.from(JSON.stringify({ format: 1, files: cat }));
const nh = sha256(catBuf);
const cdir = `${DATA}/${H20(nh)}/catalog/${B}`;
fs.mkdirSync(cdir, { recursive: true });
fs.writeFileSync(`${cdir}.json`, catBuf);
js = js.replace(new RegExp('([`"]' + B.replace(/\//g, '\\/') + '[`"]:\\s*[`"])[0-9a-f]{64}(`)'), `$1${nh}$2`);
fs.writeFileSync(BUNDLE, js, 'utf8');
console.log(`catalog → ${H20(nh)}`);
