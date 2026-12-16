// gen-hires.mjs — 用賽嘉 SRTM 重算 hires/height10.bin 與 canopy10.bin
// 規格（hires.json）：nx=3041 ny=2401 cell=10 x0=y0=-12000 scale=0.1；height int16、canopy uint8
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';

const ROOT = path.resolve(import.meta.dirname, '..', '..');
const SITE = path.join(ROOT, 'site');
const DATA = `${SITE}/_data`;
const BUNDLE = `${SITE}/assets/jogo-comum-Cd-_07wP.js`;
const DEM = 'D:/GliderXC/dem/N22E120.hgt';
const sha256 = b => crypto.createHash('sha256').update(b).digest('hex');
const H20 = h => h.slice(0, 20);
const LEG = 'regions/queimado';

const NX = 3041, NY = 2401, CELL = 10, X0 = -12000, Y0 = -12000;
const LAT = 22.78581, LON = 120.65705;   // 起飛點：山脊西向斜坡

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
const cat = JSON.parse(fs.readFileSync(`${DATA}/${H20(dtOf(LEG))}/catalog/${LEG}.json`, 'utf8')).files;
const put = (logical, buf) => {
  const h = sha256(buf);
  const dir = `${DATA}/${H20(h)}/${LEG}`;
  fs.mkdirSync(path.dirname(`${dir}/${logical}`), { recursive: true });
  fs.writeFileSync(`${dir}/${logical}`, buf);
  return { h, bytes: buf.length };
};

const hm = Buffer.alloc(NX * NY * 2);
const cp = Buffer.alloc(NX * NY);
let hmin = 1e9, hmax = -1e9;
for (let j = 0; j < NY; j++) {
  const lat = LAT + (Y0 + j * CELL) / 111320;
  const mPerLon = 111320 * Math.cos(lat * Math.PI / 180);
  for (let i = 0; i < NX; i++) {
    const lon = LON + (X0 + i * CELL) / mPerLon;
    const v = Math.round(demAt(lat, lon) * 10);
    if (v < hmin) hmin = v; if (v > hmax) hmax = v;
    hm.writeInt16LE(Math.max(-32768, Math.min(32767, v)), (j * NX + i) * 2);
    // 樹冠高度：低海拔森林 12 m、丘陵 8 m、高山 1 m、海面 0
    cp[j * NX + i] = 0;   // 樹冠接觸層歸零：否則起飛點會立刻「落到樹上」
  }
}
const hf = put('hires/height10.bin', hm);
const cf = put('hires/canopy10.bin', cp);
console.log(`height10.bin ${NX}×${NY} ${(hm.length / 1e6).toFixed(1)} MB，高度 ${(hmin / 10).toFixed(0)}–${(hmax / 10).toFixed(0)} m → ${H20(hf.h)}`);
console.log(`canopy10.bin ${(cp.length / 1e6).toFixed(1)} MB → ${H20(cf.h)}`);

const files = { ...cat, 'hires/height10.bin': H20(hf.h), 'hires/canopy10.bin': H20(cf.h) };
const buf = Buffer.from(JSON.stringify({ format: 1, files }));
const nh = sha256(buf);
const dir = `${DATA}/${H20(nh)}/catalog/${LEG}`;
fs.mkdirSync(dir, { recursive: true });
fs.writeFileSync(`${dir}.json`, buf);
js = js.replace(new RegExp('([`"]' + LEG.replace(/\//g, '\\/') + '[`"]:\\s*[`"])[0-9a-f]{64}(`)'), `$1${nh}$2`);
fs.writeFileSync(BUNDLE, js, 'utf8');
console.log(`catalog → ${H20(nh)}`);
