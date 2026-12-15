// gen-fino-tile.mjs — 生成單一 MGF1 區塊（只換 A 段高度，B/C/D 沿用原塊）
// 用法：node tools/gen-fino-tile.mjs <ix> <iy>
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
const ROOT = path.resolve(import.meta.dirname, '..', '..');
const SITE = path.join(ROOT, 'site');
const DATA = `${SITE}/_data`;
const BUNDLE = `${SITE}/assets/jogo-comum-j7IBJ6-F.js`;
const DEM = 'D:/GliderXC/dem/N22E120.hgt';
const sha256 = b => crypto.createHash('sha256').update(b).digest('hex');
const H20 = h => h.slice(0, 20);
const B = 'regions/queimado';

const [IX, IY] = process.argv.slice(2).map(Number);
if (!Number.isInteger(IX) || !Number.isInteger(IY)) { console.error('用法: gen-fino-tile.mjs <ix> <iy>'); process.exit(1); }

const NX = 733, CELL = 10, HALO = 6;
const TILE = 7200;
const X0 = -12000 + IX * TILE - HALO * CELL;
const Y0 = -12000 + IY * TILE - HALO * CELL;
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
const fino = JSON.parse(fs.readFileSync(`${DATA}/${cat['world/fino/fino.json']}/${B}/world/fino/fino.json`, 'utf8'));

const entry = fino.tiles.find(t => t.ix === IX && t.iy === IY);
if (!entry) { console.error('fino.json 沒有這個 tile'); process.exit(1); }
const srcKey = `world/fino/${entry.raster.path}`;
const src = fs.readFileSync(`${DATA}/${cat[srcKey]}/${B}/${srcKey}`);

// 複製原塊，只換 A 段（733² int16，offset 88）
const out = Buffer.from(src);
let mn = 1e9, mx = -1e9;
for (let j = 0; j < NX; j++) {
  const lat = LAT + (Y0 + j * CELL) / 111320;
  const mPerLon = 111320 * Math.cos(lat * Math.PI / 180);
  for (let i = 0; i < NX; i++) {
    const lon = LON + (X0 + i * CELL) / mPerLon;
    const v = Math.round(demAt(lat, lon) * 10);
    if (v < mn) mn = v; if (v > mx) mx = v;
    out.writeInt16LE(Math.max(-32768, Math.min(32767, v)), 88 + (j * NX + i) * 2);
  }
}
const h = sha256(out);
const dir = `${DATA}/${H20(h)}/${B}/world/fino/blocos`;
fs.mkdirSync(dir, { recursive: true });
fs.writeFileSync(`${dir}/${entry.raster.path.split('/').pop()}`, out);
cat[srcKey] = H20(h);
console.log(`tile ${IX}_${IY}: A 段高度 ${(mn / 10).toFixed(0)}–${(mx / 10).toFixed(0)} m → ${H20(h)}`);

// 更新 fino.json 條目
entry.raster.sha256 = h;
entry.raster.bytes = out.length;
entry.raster.decodedBytes = out.length;
entry.minM = mn / 10; entry.maxM = mx / 10;
entry.ground = { minM: mn / 10, maxM: mx / 10 };
const finoBuf = Buffer.from(JSON.stringify(fino));
const fh = sha256(finoBuf);
const fdir = `${DATA}/${H20(fh)}/${B}/world/fino`;
fs.mkdirSync(fdir, { recursive: true });
fs.writeFileSync(`${fdir}/fino.json`, finoBuf);
cat['world/fino/fino.json'] = H20(fh);
console.log(`fino.json → ${H20(fh)}`);

const catBuf = Buffer.from(JSON.stringify({ format: 1, files: cat }));
const nh = sha256(catBuf);
const cdir = `${DATA}/${H20(nh)}/catalog/${B}`;
fs.mkdirSync(cdir, { recursive: true });
fs.writeFileSync(`${cdir}.json`, catBuf);
js = js.replace(new RegExp('([`"]' + B.replace(/\//g, '\\/') + '[`"]:\\s*[`"])[0-9a-f]{64}(`)'), `$1${nh}$2`);
fs.writeFileSync(BUNDLE, js, 'utf8');
console.log(`catalog → ${H20(nh)}`);
