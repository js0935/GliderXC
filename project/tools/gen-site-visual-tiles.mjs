// gen-site-visual-tiles.mjs — build MGVS distant-visual tiles for a site region.
//
// Input : <regionDir>/{region.json,height.bin,world/distant.json,world/tiles/<ix>_<iy>.bin}
// Output: <outDir>/<ix>_<iy>.mgvs   (50,279 bytes each for 7200 m tiles)
//
// Geometry matches the reader in jogo-comum (Nj):
//   nx = ny = 41, cell = tileM/40 = 180 m, groundCell = 10 m, edgeNodes = 721
//   heights are quantised with heightScale (0.1), surface codes are copied from the
//   existing coarse distant tile (41x41) and extended to the edge ring by nearest node.
//
// Usage: node gen-site-visual-tiles.mjs <regionDir> <outDir> [--check]
import fs from 'node:fs';
import path from 'node:path';
import { buildTile, encodeMGVS, decodeMGVS, sha256 } from './mgvs.mjs';

const args = process.argv.slice(2).filter((a) => !a.startsWith('--'));
const CHECK = process.argv.includes('--check');
const [regionDir, outDir] = args;
if (!regionDir || !outDir) {
  console.error('usage: node gen-site-visual-tiles.mjs <regionDir> <outDir> [--check]');
  process.exit(2);
}

const readJSON = (p) => JSON.parse(fs.readFileSync(p, 'utf8'));
const region = readJSON(path.join(regionDir, 'region.json'));
const distant = readJSON(path.join(regionDir, 'world', 'distant.json'));
const heightBuf = fs.readFileSync(path.join(regionDir, 'height.bin'));
const height = new Uint16Array(heightBuf.buffer, heightBuf.byteOffset, heightBuf.byteLength / 2);

const { nx: rnx, ny: rny, cell: rcell, x0: rx0, y0: ry0, scale } = region;
if (height.length !== rnx * rny) throw new Error(`height.bin ${height.length} != ${rnx}x${rny}`);

const maxX = rx0 + (rnx - 1) * rcell;
const maxY = ry0 + (rny - 1) * rcell;
// nodata (65535 in height.bin) and anything outside the region read as 0 m, matching
// the published coarse distant tiles.
const sampleH = (x, y) => {
  if (x < rx0 - 1e-6 || y < ry0 - 1e-6 || x > maxX + 1e-6 || y > maxY + 1e-6) return 0;
  const gx = Math.min(rnx - 1, Math.max(0, Math.round((x - rx0) / rcell)));
  const gy = Math.min(rny - 1, Math.max(0, Math.round((y - ry0) / rcell)));
  const raw = height[gy * rnx + gx];
  const m = raw * scale;
  // height.bin carries nodata artefacts near 65535 (≈6.5 km); the published coarse
  // tiles render those as 0 m. Taiwan's ceiling is 3952 m, so 5000 m is a safe cut.
  return raw === 65535 || m > 5000 ? 0 : m;
};

const G = 41;                 // distant tile nodes per side
const tileM = 7200;           // distant.json grid.tileM
const cell = tileM / (G - 1); // 180
const groundCell = 10;
const heightScale = distant.heightScale ?? 0.1;

fs.mkdirSync(outDir, { recursive: true });

const report = [];
for (const t of distant.tiles) {
  const binKey = `world/${t.file.path}`;
  const binPath = path.join(regionDir, binKey);
  let surfaceCodes = null;
  if (fs.existsSync(binPath)) {
    const b = fs.readFileSync(binPath);
    const need = G * G * 3;
    if (b.length >= need) surfaceCodes = new Uint8Array(b.buffer, b.byteOffset + G * G * 2, G * G);
  }
  const surfaceAt = (x, y) => {
    if (!surfaceCodes) return 2;
    const gx = Math.min(G - 1, Math.max(0, Math.round((x - (distant.grid.x0 + t.ix * tileM)) / cell)));
    const gy = Math.min(G - 1, Math.max(0, Math.round((y - (distant.grid.y0 + t.iy * tileM)) / cell)));
    return surfaceCodes[gy * G + gx];
  };

  const tx0 = distant.grid.x0 + t.ix * tileM;
  const ty0 = distant.grid.y0 + t.iy * tileM;
  const tile = buildTile({
    x0: tx0, y0: ty0, tileM, nodes: G - 1, groundCell, heightScale,
    sample: (x, y) => sampleH(x, y),
  });
  // surface codes: 41x41 grid first, then the 4x720 edge ring (same order as buildTile)
  let k = 0;
  for (let gy = 0; gy < G; gy++) for (let gx = 0; gx < G; gx++) tile.surface[k++] = surfaceAt(tx0 + gx * cell, ty0 + gy * cell);
  const ring = 720;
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
  const outPath = path.join(outDir, `${t.ix}_${t.iy}.mgvs`);
  fs.writeFileSync(outPath, buf);

  let ok = true;
  if (CHECK) {
    const back = decodeMGVS(fs.readFileSync(outPath));
    ok = back.nx === G && back.edgeNodes === 721 && buf.length === 64 + back.heights.length * 11;
    // heights must agree with the existing coarse distant tile on the 41x41 grid
    if (ok && surfaceCodes) {
      const b = fs.readFileSync(binPath);
      const dv = new DataView(b.buffer, b.byteOffset, b.byteLength);
      for (let i = 0; i < G * G; i++) {
        const stored = Math.round(dv.getUint16(i * 2, true) * heightScale / heightScale);
        if (Math.abs(back.heights[i] - stored) > 1) { ok = false; break; }
      }
    }
  }
  report.push({ tile: `${t.ix}_${t.iy}`, bytes: buf.length, sha: sha256(buf).slice(0, 12), ok });
}

const bad = report.filter((r) => !r.ok).length;
for (const r of report) console.log(`${r.ok ? 'OK  ' : 'FAIL'} ${r.tile.padEnd(8)} ${r.bytes} bytes  ${r.sha}`);
console.log(`${report.length} tiles, ${bad} failed -> ${outDir}`);
process.exit(bad ? 1 : 0);
