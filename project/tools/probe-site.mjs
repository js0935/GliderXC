// probe-site.mjs — 單站取樣：原點高度、Vp 起飛點高度、宣告高度、2 km 起伏
import fs from 'node:fs';
import path from 'node:path';
const ROOT = path.resolve(import.meta.dirname, '..', '..');
const SITE = path.join(ROOT, 'site');
const DATA = `${SITE}/_data`;
const H20 = h => h.slice(0, 20);
const js = fs.readFileSync(`${SITE}/assets/jogo-comum-Z7LvalcD.js`, 'utf8');
const ab = fs.readFileSync(`${SITE}/assets/abertura-A0GX5AKb.js`, 'utf8');
const dt = {};
for (const p of js.match(/Dt=\{([^}]*)\}/)[1].split(',')) {
  const m = p.match(/^[`"]([^`"]+)[`"]:\s*[`"]([0-9a-f]{64})[`"]$/); if (m) dt[m[1]] = m[2];
}
const catOf = b => JSON.parse(fs.readFileSync(`${DATA}/${H20(dt[b])}/catalog/${b}.json`, 'utf8')).files;
const f = (b, l) => `${DATA}/${catOf(b)[l]}/${b}/${l}`;

for (const id of process.argv.slice(2)) {
  const entry = ab.match(new RegExp('"' + id + '\\.json":\\{([\\s\\S]*?)launches:\\[([\\s\\S]*?)\\]\\}'));
  if (!entry) { console.log(id + ': Vp 找不到'); continue; }
  const path = entry[1].match(/research:\{path:`([^`]+)`/)[1];
  const org = entry[1].match(/origin:\{lat:(-?[\d.]+),lon:(-?[\d.]+)\}/);
  const lch = entry[2].match(/position:\{lat:(-?[\d.]+),lon:(-?[\d.]+)\},altitudeM:(-?[\d.]+)/);
  const region = JSON.parse(fs.readFileSync(f(`${path}/regions/queimado`, 'region.json'), 'utf8'));
  const hm = fs.readFileSync(f(`${path}/regions/queimado`, 'height.bin'));
  const H = (i, j) => hm.readInt16LE((j * region.nx + i) * 2) / 10;
  const idx = (lat, lon) => [
    Math.round((lon - +org[2]) * 111320 * Math.cos(lat * Math.PI / 180) / region.cell) + Math.round((0 - region.x0) / region.cell),
    Math.round((lat - +org[1]) * 111320 / region.cell) + Math.round((0 - region.y0) / region.cell)
  ];
  const [oi, oj] = idx(+org[1], +org[2]);
  const [li, lj] = idx(+lch[1], +lch[2]);
  const R = Math.round(2000 / region.cell);
  let lo = 1e9, hi = -1e9;
  for (let j = lj - R; j <= lj + R; j++) for (let i = li - R; i <= li + R; i++) {
    if (i < 0 || j < 0 || i >= region.nx || j >= region.ny) continue;
    if ((i - li) ** 2 + (j - lj) ** 2 > R * R) continue;
    const v = H(i, j); if (v < lo) lo = v; if (v > hi) hi = v;
  }
  console.log(`${id.padEnd(12)} 原點(${org[1]},${org[2]})=${H(oi, oj).toFixed(0)} m  起飛(${lch[1]},${lch[2]})=${H(li, lj).toFixed(0)} m（宣告 ${lch[3]}）  2 km 內 ${lo.toFixed(0)}–${hi.toFixed(0)} m`);
}
