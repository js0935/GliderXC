// gen-site-visual-manifest.mjs — build world/visual/manifest.json (regional-visual-support)
// for one site region, plus the MGVS distant tiles and the overview copy.
//
// Usage:
//   node gen-site-visual-manifest.mjs <regionDir> <outDir> <mapId> [--check]
//
// <regionDir> must contain: region.json, height.bin, world/fino/fino.json,
//   world/distant.json, world/tiles/<ix>_<iy>.bin, accepted.json (relief sha)
// <outDir> receives: manifest.json, overview.bin, tiles/<sha>.mgvs
//
// The manifest mirrors what Lj() in jogo-comum requires:
//   version 1, kind regional-visual-support, mapId, groundDigest, source{ground:'V5',…},
//   fine (prepared-ground-v1), distant{cellM:180, heightScale, tiles[file.bytes = 64+d*11]},
//   roles keyed by every fine tile id.
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { decodeMGVS, encodeMGVS, buildTile, sha256 } from './mgvs.mjs';

const args = process.argv.slice(2).filter((a) => !a.startsWith('--'));
const CHECK = process.argv.includes('--check');
const [regionDir, outDir, mapId] = args;
if (!regionDir || !outDir || !mapId) {
  console.error('usage: node gen-site-visual-manifest.mjs <regionDir> <outDir> <mapId> [--check]');
  process.exit(2);
}

const readJSON = (p) => JSON.parse(fs.readFileSync(p, 'utf8'));
const hex64 = (s) => typeof s === 'string' && /^[0-9a-f]{64}$/.test(s);

const region = readJSON(path.join(regionDir, 'region.json'));
const finePath = path.join(regionDir, 'world', 'fino', 'fino.json');
const fineBytes = fs.readFileSync(finePath);
const fine = JSON.parse(fineBytes.toString('utf8'));
const distant = readJSON(path.join(regionDir, 'world', 'distant.json'));
const accepted = readJSON(path.join(regionDir, 'accepted.json'));
const heightBuf = fs.readFileSync(path.join(regionDir, 'height.bin'));
const height = new Uint16Array(heightBuf.buffer, heightBuf.byteOffset, heightBuf.byteLength / 2);

const { nx: rnx, ny: rny, cell: rcell, x0: rx0, y0: ry0, scale } = region;
const maxX = rx0 + (rnx - 1) * rcell;
const maxY = ry0 + (rny - 1) * rcell;
const sampleH = (x, y) => {
  if (x < rx0 - 1e-6 || y < ry0 - 1e-6 || x > maxX + 1e-6 || y > maxY + 1e-6) return 0;
  const gx = Math.min(rnx - 1, Math.max(0, Math.round((x - rx0) / rcell)));
  const gy = Math.min(rny - 1, Math.max(0, Math.round((y - ry0) / rcell)));
  const raw = height[gy * rnx + gx];
  const m = raw * scale;
  return raw === 65535 || m > 5000 ? 0 : m;
};

const G = 41;
const tileM = distant.grid.tileM;
const cell = tileM / (G - 1);
const groundCell = 10;
const heightScale = fine.params.heightScale;
const expectedBytes = 64 + ((G * G) + 4 * (Math.round((tileM / cell) * (cell / groundCell)) + 1)) * 11;

fs.mkdirSync(path.join(outDir, 'tiles'), { recursive: true });

// 1) distant visual tiles
const tiles = [];
for (const t of distant.tiles) {
  const binPath = path.join(regionDir, 'world', t.file.path);
  let surfaceCodes = null;
  if (fs.existsSync(binPath)) {
    const b = fs.readFileSync(binPath);
    if (b.length >= G * G * 3) surfaceCodes = new Uint8Array(b.buffer, b.byteOffset + G * G * 2, G * G);
  }
  const tx0 = distant.grid.x0 + t.ix * tileM;
  const ty0 = distant.grid.y0 + t.iy * tileM;
  const surfaceAt = (x, y) => {
    if (!surfaceCodes) return 2;
    const gx = Math.min(G - 1, Math.max(0, Math.round((x - tx0) / cell)));
    const gy = Math.min(G - 1, Math.max(0, Math.round((y - ty0) / cell)));
    return surfaceCodes[gy * G + gx];
  };
  const tile = buildTile({ x0: tx0, y0: ty0, tileM, nodes: G - 1, groundCell, heightScale, sample: sampleH });
  let k = 0;
  for (let gy = 0; gy < G; gy++) for (let gx = 0; gx < G; gx++) tile.surface[k++] = surfaceAt(tx0 + gx * cell, ty0 + gy * cell);
  const ring = Math.round(tileM / groundCell);
  for (let s = 0; s < 4; s++) {
    for (let n = 0; n < ring; n++) {
      const d = n * groundCell;
      let x, y;
      if (s === 0) { x = tx0 + d; y = ty0; }
      else if (s === 1) { x = tx0 + tileM; y = ty0 + d; }
      else if (s === 2) { x = tx0 + tileM - d; y = ty0 + tileM; }
      else { x = tx0; y = ty0 + tileM - d; }
      tile.surface[k++] = surfaceAt(x, y);
    }
  }
  const buf = encodeMGVS(tile);
  const sha = sha256(buf);
  fs.writeFileSync(path.join(outDir, 'tiles', `${sha}.mgvs`), buf);
  tiles.push({ ix: t.ix, iy: t.iy, file: { path: `tiles/${sha}.mgvs`, bytes: buf.length, sha256: sha }, minM: t.minM, maxM: t.maxM });
}

// 2) overview copy (same nx*ny*3 layout as world/overview.bin)
const ovPath = path.join(regionDir, 'world', distant.overview.path);
if (!fs.existsSync(ovPath)) throw new Error(`missing overview ${ovPath}`);
const ovBytes = fs.readFileSync(ovPath);
if (ovBytes.length !== distant.overview.nx * distant.overview.ny * 3) throw new Error('overview size mismatch');
fs.writeFileSync(path.join(outDir, 'overview.bin'), ovBytes);

// 3) support manifest
const roles = {};
for (const t of fine.tiles) roles[`${t.ix}_${t.iy}`] = 'useful';

const manifest = {
  version: 1,
  kind: 'regional-visual-support',
  mapId,
  groundDigest: fine.identity.sources,
  source: {
    fineSHA256: sha256(fineBytes),
    physicalSHA256: accepted.reliefSha256,
    codeSHA256: fine.identity.code,
    ground: 'V5',
  },
  roles,
  fine,
  distant: {
    version: distant.version,
    mapId: distant.mapId,
    grid: distant.grid,
    extentM: distant.extentM,
    cellM: 180,
    heightScale,
    overview: distant.overview,
    tiles,
    sources: distant.sources,
  },
  sources: ['V5 prepared ground; VISUAL only; generated offline for replay'],
};
fs.writeFileSync(path.join(outDir, 'manifest.json'), JSON.stringify(manifest));

// 4) structural verification (mirrors Lj())
if (CHECK) {
  const m = JSON.parse(fs.readFileSync(path.join(outDir, 'manifest.json'), 'utf8'));
  const fail = [];
  if (m.version !== 1) fail.push('version');
  if (m.kind !== 'regional-visual-support') fail.push('kind');
  if (m.mapId !== mapId) fail.push('mapId');
  if (!hex64(m.groundDigest)) fail.push('groundDigest');
  if (!m.source || m.source.ground !== 'V5') fail.push('source.ground');
  for (const k of ['fineSHA256', 'physicalSHA256', 'codeSHA256']) if (!hex64(m.source[k])) fail.push('source.' + k);
  if (![10, 30].includes(m.fine?.params?.cellM)) fail.push('fine.params.cellM');
  if (m.fine?.contact !== 'prepared-ground-v1') fail.push('fine.contact');
  const i = m.distant.grid.tileM / m.distant.cellM;
  const a = m.distant.grid.tileM / m.fine.params.cellM + 1;
  if (m.distant.cellM !== 180) fail.push('distant.cellM');
  if (m.distant.heightScale !== m.fine.params.heightScale) fail.push('distant.heightScale');
  for (const t of m.distant.tiles) {
    if ('ocean' in t) fail.push('ocean key ' + t.ix + '_' + t.iy);
    if (t.file.bytes !== 64 + ((i + 1) ** 2 + 4 * a) * 11) fail.push('tile size ' + t.ix + '_' + t.iy);
    const p = path.join(outDir, t.file.path);
    if (!fs.existsSync(p)) { fail.push('missing ' + t.file.path); continue; }
    const buf = fs.readFileSync(p);
    if (buf.length !== t.file.bytes) fail.push('bytes mismatch ' + t.ix + '_' + t.iy);
    if (sha256(buf) !== t.file.sha256) fail.push('sha mismatch ' + t.ix + '_' + t.iy);
    const dec = decodeMGVS(buf);
    if (dec.nx !== i + 1 || dec.cell !== m.distant.cellM) fail.push('header ' + t.ix + '_' + t.iy);
  }
  if (JSON.stringify(m.fine.grid) !== JSON.stringify(m.distant.grid)) fail.push('grid differs');
  const ids = new Set(m.fine.tiles.map((t) => `${t.ix}_${t.iy}`));
  if (ids.size !== m.distant.tiles.length) fail.push('tile count');
  if (Object.keys(m.roles).length !== ids.size) fail.push('roles count');
  for (const t of m.distant.tiles) {
    const k = `${t.ix}_${t.iy}`;
    if (!ids.has(k)) fail.push('role id ' + k);
    if (!['useful', 'support-only'].includes(m.roles[k])) fail.push('role value ' + k);
  }
  console.log(fail.length ? `FAIL ${fail.length}: ${fail.slice(0, 8).join(', ')}` : `OK   manifest ${m.distant.tiles.length} tiles, ${Object.keys(m.roles).length} roles, tile bytes ${expectedBytes}`);
  process.exit(fail.length ? 1 : 0);
}
console.log(`wrote ${tiles.length} tiles + manifest -> ${outDir}`);
