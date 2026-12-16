// legacy-terrain-1015x801.mjs — 用「legacy 原始網格尺寸」重建賽嘉地形
// 關鍵：不要改網格尺寸。legacy 是 1015×801 / cell 30 / x0=y0=-12000（extent 30400×24000），
// 所有預烘焙衍生檔（fino/hires/overview/ar/tiles）都是這個尺寸；只換高度值就不會破壞它們。
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';

const ROOT = path.resolve(import.meta.dirname, '..', '..');
const SITE = path.join(ROOT, 'site');
const DATA = `${SITE}/_data`;
const BUNDLE = `${SITE}/assets/jogo-comum-Cd-_07wP.js`;
const AB = `${SITE}/assets/abertura-4gjVubLe.js`;
const DEM = 'D:/GliderXC/dem/N22E120.hgt';
const sha256 = b => crypto.createHash('sha256').update(b).digest('hex');
const H20 = h => h.slice(0, 20);
const LEG = 'regions/queimado';
const OLD = '20d835eb7c214d38ab70';

const CELL = 30, X0 = -12000, Y0 = -12000;
const EAST = 18400, NORTH = 12000;              // legacy extent
const NX = Math.ceil((EAST - X0) / CELL) + 1;   // 1015
const NY = Math.ceil((NORTH - Y0) / CELL) + 1;  // 801
const LAT = 22.785, LON = 120.655;
const TILE = 7200, HALO = 1800, N = 361;
const NTX = Math.ceil((EAST - X0) / TILE), NTY = Math.ceil((NORTH - Y0) / TILE);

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
const put = (logical, buf) => {
  const h = sha256(buf);
  const dir = `${DATA}/${H20(h)}/${LEG}`;
  fs.mkdirSync(path.dirname(`${dir}/${logical}`), { recursive: true });
  fs.writeFileSync(`${dir}/${logical}`, buf);
  return { h, bytes: buf.length };
};

// 1) height
const hm = Buffer.alloc(NX * NY * 2);
let hmin = 1e9, hmax = -1e9;
for (let j = 0; j < NY; j++) {
  const lat = LAT + (Y0 + j * CELL) / 111320;
  const mPerLon = 111320 * Math.cos(lat * Math.PI / 180);
  for (let i = 0; i < NX; i++) {
    const lon = LON + (X0 + i * CELL) / mPerLon;
    const v = Math.round(demAt(lat, lon) * 10);
    if (v < hmin) hmin = v; if (v > hmax) hmax = v;
    hm.writeInt16LE(Math.max(-32768, Math.min(32767, v)), (j * NX + i) * 2);
  }
}
const hf = put('height.bin', hm);
console.log(`height.bin ${NX}×${NY} = ${(hm.length / 1e6).toFixed(2)} MB，高度 ${(hmin / 10).toFixed(0)}–${(hmax / 10).toFixed(0)} m → ${H20(hf.h)}`);

// 2) landcover
const lc = Buffer.alloc(NX * NY);
for (let k = 0; k < NX * NY; k++) {
  const h = hm.readInt16LE(k * 2) / 10;
  lc[k] = h <= 5 ? 11 : (h > 300 ? 3 : 12);
}
const lf = put('landcover.bin', lc);
console.log(`landcover.bin ${(lc.length / 1e6).toFixed(2)} MB → ${H20(lf.h)}`);

// 3) region.json（尺寸與 legacy 完全相同）
const region = {
  id: 'queimado', name: '賽嘉飛行場',
  origin: { lat: LAT, lon: LON },
  nx: NX, ny: NY, cell: CELL, x0: X0, y0: Y0, scale: 0.1,
  air: { x0: X0, y0: Y0, nx: 801, ny: 801 },
  landcover: { file: 'landcover.bin', source: 'synthetic SRTM-derived', year: 2026 }
};
const rf = put('region.json', Buffer.from(JSON.stringify(region)));
console.log(`region.json ${NX}×${NY} air 801×801 → ${H20(rf.h)}`);

// 4) MGR1 世界塊（5×4 = 20）
const heightAt = (xm, ym) => {
  const gx = Math.max(0, Math.min(NX - 1, Math.round((xm - X0) / CELL)));
  const gy = Math.max(0, Math.min(NY - 1, Math.round((ym - Y0) / CELL)));
  return hm.readInt16LE((gy * NX + gx) * 2);
};
const old = JSON.parse(fs.readFileSync(`${DATA}/${OLD}/catalog/${LEG}.json`, 'utf8')).files;
const files = {};
for (const [k, h] of Object.entries(old)) {
  if (k.startsWith('world/fisico/relevo/')) continue;
  if (!fs.existsSync(`${DATA}/${h}/${LEG}/${k}`)) continue;
  files[k] = h;
}
files['height.bin'] = H20(hf.h);
files['landcover.bin'] = H20(lf.h);
files['region.json'] = H20(rf.h);

const blocos = [];
for (let ty = 0; ty < NTY; ty++) for (let tx = 0; tx < NTX; tx++) blocos.push(`${tx}_${ty}`);
for (const b of blocos) {
  const [tx, ty] = b.split('_').map(Number);
  const bx = X0 + tx * TILE - HALO, by = Y0 + ty * TILE - HALO;
  const buf = Buffer.alloc(56 + N * N * 3);
  buf.write('MGR1', 0, 'ascii');
  buf.writeUInt32LE(1, 4); buf.writeUInt32LE(N, 8); buf.writeUInt32LE(N, 12);
  buf.writeDoubleLE(CELL, 16); buf.writeDoubleLE(bx, 24); buf.writeDoubleLE(by, 32);
  buf.writeDoubleLE(HALO, 40); buf.writeDoubleLE(0.1, 48);
  for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) buf.writeInt16LE(heightAt(bx + i * CELL, by + j * CELL), 56 + (j * N + i) * 2);
  for (let k = 0; k < N * N; k++) buf[56 + N * N * 2 + k] = buf.readInt16LE(56 + k * 2) <= 0 ? 2 : 1;
  const f = put(`world/fisico/relevo/${b}.bin`, buf);
  files[`world/fisico/relevo/${b}.bin`] = H20(f.h);
}
const idx = {
  formato: 1,
  identidade: {
    mapId: 'queimado', formato: 'MGR1',
    codigo: sha256(Buffer.from(blocos.join(','))),
    grade: { x0: X0, y0: Y0, tileM: TILE },
    celula: CELL, haloM: HALO,
    fonte: { height: hf.h, landcover: lf.h },
    blocos, contato: blocos.slice()
  },
  arquivos: {}
};
for (const b of blocos) idx.arquivos[`${b}.bin`] = { bytes: 56 + N * N * 3, sha256: files[`world/fisico/relevo/${b}.bin`] };
const ifx = put('world/fisico/relevo/index.json', Buffer.from(JSON.stringify(idx)));
files['world/fisico/relevo/index.json'] = H20(ifx.h);
console.log(`MGR1 ${blocos.length} 塊（${NTX}×${NTY}）→ index ${H20(ifx.h)}`);

// 5) map.json：只改 origin（extent 保持 legacy 值，避免衍生檔尺寸不符）
const mapOld = JSON.parse(fs.readFileSync(`${DATA}/${old['map/map.json']}/${LEG}/map/map.json`, 'utf8'));
mapOld.origin = { lat: LAT, lon: LON };
mapOld.region = 'queimado';
delete mapOld.attribution;
delete mapOld.sources;
const mf = put('map/map.json', Buffer.from(JSON.stringify(mapOld)));
files['map/map.json'] = H20(mf.h);
console.log(`map/map.json extent 保持 ${JSON.stringify(mapOld.extent)}，origin → ${LAT},${LON}`);

// 6) catalog + Dt + wl
const catBuf = Buffer.from(JSON.stringify({ format: 1, files }));
const nh = sha256(catBuf);
const dir = `${DATA}/${H20(nh)}/catalog/${LEG}`;
fs.mkdirSync(dir, { recursive: true });
fs.writeFileSync(`${dir}.json`, catBuf);
js = js.replace(new RegExp('([`"]' + LEG.replace(/\//g, '\\/') + '[`"]:\\s*[`"])[0-9a-f]{64}(`)'), `$1${nh}$2`);
fs.writeFileSync(BUNDLE, js, 'utf8');
console.log(`catalog → ${H20(nh)}（${Object.keys(files).length} 檔）`);

// wl 的 extent 改回 legacy 值
let ab = fs.readFileSync(AB, 'utf8');
ab = ab.replace('extentM:{west:-12e3,south:-12e3,east:16800,north:12e3}', 'extentM:{west:-12e3,south:-12e3,east:18400,north:12e3}');
fs.writeFileSync(AB, ab, 'utf8');
console.log('wl.extentM → -12000..18400 × -12000..12000');
