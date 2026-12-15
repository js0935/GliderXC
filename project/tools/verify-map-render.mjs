// verify-map-render.mjs — 照引擎載入順序驗證每個台灣站點的地形資料真的能畫出正確山形
// 檢查：catalog → game.json → region.json 幾何一致 → height.bin 尺寸/高度 → MGR1 標頭與內容一致 → landcover 尺寸
import fs from 'node:fs';
import crypto from 'node:crypto';
import path from 'node:path';

const ROOT = path.resolve(import.meta.dirname, '..', '..');
const SITE = path.join(ROOT, 'site');
const DATA = `${SITE}/_data`;
const sha256 = b => crypto.createHash('sha256').update(b).digest('hex');
const H20 = h => h.slice(0, 20);

const js = fs.readFileSync(`${SITE}/assets/jogo-comum-Z7LvalcD.js`, 'utf8');
const ab = fs.readFileSync(`${SITE}/assets/abertura-A0GX5AKb.js`, 'utf8');
const dt = {};
for (const pair of js.match(/Dt=\{([^}]*)\}/)[1].split(',')) {
  const m = pair.match(/^[`"]([^`"]+)[`"]:\s*[`"]([0-9a-f]{64})[`"]$/);
  if (m) dt[m[1]] = m[2];
}
const catOf = bucket => {
  const p = `${DATA}/${H20(dt[bucket])}/catalog/${bucket}.json`;
  return JSON.parse(fs.readFileSync(p, 'utf8')).files;
};
const fileOf = (bucket, logical) => `${DATA}/${catOf(bucket)[logical]}/${bucket}/${logical}`;

const maps = [];
for (const m of ab.matchAll(/"([a-z0-9-]+)\.json":\{\.\.\.Fp([\s\S]*?)launches:\[([\s\S]*?)\]\}/g)) {
  const p = (m[2].match(/research:\{path:`([^`]+)`/) || [])[1];
  const name = (m[2].match(/name:`([^`]+)`/) || [])[1];
  const ext = (m[2].match(/extentM:\{west:(-?\d+),east:(-?\d+),south:(-?\d+),north:(-?\d+)\}/) || []);
  if (!p || p === 'research/sc' || !ext.length) continue;
  const org = (m[2].match(/origin:\{lat:(-?[\d.]+),lon:(-?[\d.]+)\}/) || []);
  const lch = (m[3].match(/position:\{lat:(-?[\d.]+),lon:(-?[\d.]+)\},altitudeM:(-?[\d.]+)/) || []);
  maps.push({
    id: m[1], name, path: p, ext: ext.slice(1).map(Number),
    originLat: org[1] ? +org[1] : null, originLon: org[2] ? +org[2] : null,
    launch: lch[1] ? { lat: +lch[1], lon: +lch[2], altitudeM: +lch[3] } : {}
  });
}

let bad = 0;
console.log('站點          起飛m  地形範圍(m)        瓦片  檢查');
console.log('─'.repeat(96));
for (const mp of maps) {
  const REGION = `${mp.path}/regions/queimado`;
  const errs = [];
  const game = JSON.parse(fs.readFileSync(fileOf(mp.path, 'game.json'), 'utf8'));
  const region = JSON.parse(fs.readFileSync(fileOf(REGION, 'region.json'), 'utf8'));
  const hm = fs.readFileSync(fileOf(REGION, 'height.bin'));
  const lc = fs.readFileSync(fileOf(REGION, 'landcover.bin'));
  const idx = JSON.parse(fs.readFileSync(fileOf(REGION, 'world/fisico/relevo/index.json'), 'utf8'));

  // 幾何一致性
  if (hm.length !== region.nx * region.ny * 2) errs.push(`height 尺寸 ${hm.length} ≠ ${region.nx}×${region.ny}×2`);
  if (lc.length !== region.nx * region.ny) errs.push(`landcover 尺寸 ${lc.length} ≠ ${region.nx * region.ny}`);
  const [w, e, s, n] = mp.ext;
  if (region.x0 !== w || region.y0 !== s) errs.push(`原點 ${region.x0},${region.y0} ≠ extent ${w},${s}`);
  if (region.x0 + (region.nx - 1) * region.cell !== e) errs.push(`東界 ${region.x0 + (region.nx - 1) * region.cell} ≠ ${e}`);
  if (region.y0 + (region.ny - 1) * region.cell !== n) errs.push(`北界 ${region.y0 + (region.ny - 1) * region.cell} ≠ ${n}`);
  if (game.map.extentM.west !== w || game.map.extentM.east !== e) errs.push('game.json extentM 與 Vp 不一致');
  if (idx.identidade.grade.x0 !== w || idx.identidade.grade.y0 !== s) errs.push('relevo 網格原點不一致');
  if (idx.identidade.grade.tileM !== 7200) errs.push('tileM ≠ 7200');

  // 高度取樣
  const H = (i, j) => hm.readInt16LE((j * region.nx + i) * 2) / 10;
  let hmin = 1e9, hmax = -1e9;
  for (let k = 0; k < hm.length / 2; k++) { const v = hm.readInt16LE(k * 2) / 10; if (v < hmin) hmin = v; if (v > hmax) hmax = v; }
  // 起飛點（原點＝地圖中心）
  const oi = Math.round((0 - region.x0) / region.cell), oj = Math.round((0 - region.y0) / region.cell);
  const launchH = H(oi, oj);

  // MGR1 每塊標頭 + 與 height.bin 對位
  let tileOK = 0, tileBad = [];
  for (const b of idx.identidade.blocos) {
    const f = fileOf(REGION, `world/fisico/relevo/${b}.bin`);
    const buf = fs.readFileSync(f);
    const magic = buf.toString('ascii', 0, 4);
    const nX = buf.readUInt32LE(8), nY = buf.readUInt32LE(12);
    const cell = buf.readDoubleLE(16), bx = buf.readDoubleLE(24), by = buf.readDoubleLE(32);
    const halo = buf.readDoubleLE(40);
    if (magic !== 'MGR1' || nX !== 361 || nY !== 361 || cell !== 30 || halo !== 1800) { tileBad.push(b + ' 標頭'); continue; }
    if (buf.length !== 56 + 361 * 361 * 3) { tileBad.push(b + ' 長度'); continue; }
    // 取瓦片中心像素與 height.bin 對照
    const ci = 180, cj = 180;
    const th = buf.readInt16LE(56 + (cj * 361 + ci) * 2);
    const wx = bx + ci * cell, wy = by + cj * cell;
    const gi = Math.round((wx - region.x0) / region.cell), gj = Math.round((wy - region.y0) / region.cell);
    if (gi < 0 || gi >= region.nx || gj < 0 || gj >= region.ny) { tileBad.push(b + ' 超出高度圖'); continue; }
    const bh = hm.readInt16LE((gj * region.nx + gi) * 2);
    if (Math.abs(th - bh) > 1) { tileBad.push(`${b} 高度差 ${th - bh}`); continue; }
    tileOK++;
  }
  if (tileBad.length) errs.push('瓦片: ' + tileBad.slice(0, 2).join('; '));
  // 起飛點驗證：用 Vp 宣告的座標反查 height.bin，並算 2 km 半徑內的地形起伏
  const la = (mp.launch || {});
  let launchElev = null, relief = 0;
  if (la.lat != null) {
    const li = Math.round((la.lon - (mp.originLon)) * 111320 * Math.cos(la.lat * Math.PI / 180) / region.cell + Math.round((0 - region.x0) / region.cell));
    const lj = Math.round((la.lat - (mp.originLat)) * 111320 / region.cell + Math.round((0 - region.y0) / region.cell));
    launchElev = H(Math.max(0, Math.min(region.nx - 1, li)), Math.max(0, Math.min(region.ny - 1, lj)));
    if (Math.abs(launchElev - la.altitudeM) > 25) errs.push(`起飛高度 ${launchElev.toFixed(0)} m 與宣告 ${la.altitudeM} m 不符`);
    const R = Math.round(2000 / region.cell);
    let lo = 1e9, hi = -1e9;
    for (let j = Math.max(0, lj - R); j <= Math.min(region.ny - 1, lj + R); j++)
      for (let i = Math.max(0, li - R); i <= Math.min(region.nx - 1, li + R); i++) {
        if ((i - li) ** 2 + (j - lj) ** 2 > R * R) continue;
        const v = H(i, j); if (v < lo) lo = v; if (v > hi) hi = v;
      }
    relief = hi - lo;
  }
  const flat = relief < 50 ? `（地形起伏 ${relief.toFixed(0)} m，海岸台地型）` : `，2 km 內起伏 ${relief.toFixed(0)} m`;

  console.log(
    `${(mp.name || mp.id).padEnd(12)} ${String(Math.round(launchH)).padStart(5)}  ` +
    `${String(w).padStart(6)}..${String(e).padStart(6)} × ${String(s).padStart(6)}..${String(n).padStart(6)}  ` +
    `${String(tileOK).padStart(2)}/12  ` +
    (errs.length ? '✗ ' + errs.join(' | ') : `✓ ${hmin.toFixed(0)}–${hmax.toFixed(0)} m，東向落差 ${relief} m`)
  );
  if (errs.length) bad++;

}
console.log('─'.repeat(96));
console.log(bad === 0 ? `全部 ${maps.length} 站通過` : `${bad} 站有問題`);
process.exit(bad ? 1 : 0);
