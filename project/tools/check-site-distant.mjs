// check-site-distant.mjs — 驗證站點的 world/distant.json、overview 與 12 塊粗地形
// 用法：node project/tools/check-site-distant.mjs [站點...]
import fs from 'node:fs';
import crypto from 'node:crypto';
import path from 'node:path';

const ROOT = path.resolve(import.meta.dirname, '..', '..');
const SITE = path.join(ROOT, 'site');
const DATA = `${SITE}/_data`;
const JS = `${SITE}/assets/jogo-comum-j7IBJ6-F.js`;
const sha256 = (b) => crypto.createHash('sha256').update(b).digest('hex');
const h20 = (h) => h.slice(0, 20);

const js = fs.readFileSync(JS, 'utf8');
const dt = js.match(/Dt=\{([^}]*)\}/)[1];
const dtOf = (k) => {
  const m = dt.match(new RegExp('[`"]' + k.replace(/\//g, '\\/') + '[`"]:`([0-9a-f]{64})`'));
  return m ? m[1] : null;
};

const ONLY = process.argv.slice(2);
const out = [];
let fail = 0;

for (const m of dt.matchAll(/[`"](research\/[a-z0-9-]+)[`"]:`([0-9a-f]{64})`/g)) {
  const id = m[1].slice('research/'.length);
  if (id === 'sc' || id === 'sintetico') continue;
  if (ONLY.length && !ONLY.includes(id)) continue;
  const TOP = m[1], topHash = m[2];
  const topCat = JSON.parse(fs.readFileSync(`${DATA}/${h20(topHash)}/catalog/${TOP}.json`, 'utf8'));
  const game = JSON.parse(fs.readFileSync(`${DATA}/${topCat.files['game.json']}/${TOP}/game.json`, 'utf8'));
  const regionPath = game.map.assets.region;
  const regionHash = dtOf(regionPath);
  if (!regionHash) { out.push(`${id}: 無 region catalog Dt`); fail++; continue; }
  const rc = JSON.parse(fs.readFileSync(`${DATA}/${h20(regionHash)}/catalog/${regionPath}.json`, 'utf8'));
  const dkey = 'world/distant.json';
  if (!rc.files[dkey]) { out.push(`${id}: 缺 ${dkey}`); fail++; continue; }
  const dpath = `${DATA}/${rc.files[dkey]}/${regionPath}/${dkey}`;
  if (!fs.existsSync(dpath)) { out.push(`${id}: distant 檔不存在 ${rc.files[dkey]}`); fail++; continue; }
  const d = JSON.parse(fs.readFileSync(dpath, 'utf8'));
  const checks = [];
  const check = (ok, msg) => { if (!ok) checks.push(msg); };

  check(d.version === 1, 'version');
  check(d.mapId === game.map.id, `mapId ${d.mapId} != ${game.map.id}`);
  check(d.cellM === 180, 'cellM');
  check(d.heightScale === 0.1, 'heightScale');
  check((d.extentM.east - d.extentM.west) / d.grid.tileM === 4, 'extent x');
  check((d.extentM.north - d.extentM.south) / d.grid.tileM === 3, 'extent y');
  check(d.grid.x0 === d.extentM.west && d.grid.y0 === d.extentM.south, 'grid origin');
  check(Number.isInteger(d.grid.tileM / d.overview.cellM), 'tileM/overview');

  const ovPath = `${DATA}/${d.overview.sha256.slice(0, 20)}/${regionPath}/world/${d.overview.path}`;
  if (!fs.existsSync(ovPath)) { checks.push('overview 檔不存在'); }
  else {
    const ov = fs.readFileSync(ovPath);
    check(ov.length === d.overview.bytes, `overview bytes ${ov.length} != ${d.overview.bytes}`);
    check(sha256(ov) === d.overview.sha256, 'overview sha');
    check(ov.length === d.overview.nx * d.overview.ny * 3, 'overview 大小');
    let badSurf = 0;
    for (let i = 0; i < d.overview.nx * d.overview.ny; i++) if (ov[d.overview.nx * d.overview.ny * 2 + i] > 4) badSurf++;
    check(badSurf === 0, `overview surface >4 x${badSurf}`);
  }

  check(Array.isArray(d.tiles) && d.tiles.length === 12, `tiles ${d.tiles?.length}`);
  let mn = 1e9, mx = -1e9;
  for (const t of d.tiles ?? []) {
    const p = `${DATA}/${t.file.sha256.slice(0, 20)}/${regionPath}/world/${t.file.path}`;
    if (!fs.existsSync(p)) { checks.push(`tile ${t.ix}_${t.iy} 不存在`); continue; }
    const b = fs.readFileSync(p);
    check(b.length === 5043, `tile ${t.ix}_${t.iy} bytes ${b.length}`);
    check(t.file.bytes === b.length, `tile ${t.ix}_${t.iy} 宣告 bytes`);
    check(sha256(b) === t.file.sha256, `tile ${t.ix}_${t.iy} sha`);
    let tmn = 1e9, tmx = -1e9;
    for (let k = 0; k < 1681; k++) {
      const v = b.readUInt16LE(k * 2) * d.heightScale;
      if (v < tmn) tmn = v;
      if (v > tmx) tmx = v;
    }
    check(Math.abs(tmn - t.minM) <= 0.11, `tile ${t.ix}_${t.iy} min ${tmn} != ${t.minM}`);
    check(Math.abs(tmx - t.maxM) <= 0.11, `tile ${t.ix}_${t.iy} max ${tmx} != ${t.maxM}`);
    mn = Math.min(mn, tmn); mx = Math.max(mx, tmx);
  }

  if (checks.length) { out.push(`${id}: FAIL ${checks.join('; ')}`); fail++; }
  else out.push(`${id}: OK tiles=12 range=${mn.toFixed(1)}..${mx.toFixed(1)} ov=${d.overview.nx}x${d.overview.ny}`);
}

console.log(out.join('\n'));
console.log(fail ? `\n${fail} 個站點失敗` : '\n全部站點 distant 驗證通過');
process.exit(fail ? 1 : 0);
