// mgvs.mjs — MGVS visual tile codec (decoded from jogo-comum's Nj() reader)
//
// Layout (little endian):
//   0  u32  magic 1398163277 ("MGVS")
//   4  u16  version = 1
//   6  u16  nx
//   8  u16  ny            (must equal nx)
//  10  u16  edgeNodes     (edge ring node count, l)
//  16  f64  x0
//  24  f64  y0
//  32  f64  cell
//  40  f64  groundCell    (10 or 30)
//  48  f64  heightScale
//  64  u16[d]  heights    (stored as round(height / heightScale))
//  64+2d   u8[d]  surface (material codes)
//  64+3d   f32[2d] gradients (finite)
//  total = 64 + d*11  where d = nx*ny + 4*edgeNodes
//
// Constraints checked by the reader:
//   nx = ny = i + 1                (i = tile nodes per side)
//   (edgeNodes - 1) * groundCell = i * cell
//   byteLength = 64 + d*11
import fs from 'node:fs';
import crypto from 'node:crypto';

export const MAGIC = 1398163277;
export const HEADER = 64;

export function decodeMGVS(buf) {
  const dv = new DataView(buf.buffer, buf.byteOffset, buf.byteLength);
  if (buf.byteLength < HEADER || dv.getUint32(0, true) !== MAGIC) throw new Error('not MGVS');
  if (dv.getUint16(4, true) !== 1) throw new Error('bad MGVS version');
  const nx = dv.getUint16(6, true);
  const ny = dv.getUint16(8, true);
  const edgeNodes = dv.getUint16(10, true);
  const x0 = dv.getFloat64(16, true);
  const y0 = dv.getFloat64(24, true);
  const cell = dv.getFloat64(32, true);
  const groundCell = dv.getFloat64(40, true);
  const heightScale = dv.getFloat64(48, true);
  const d = nx * ny + 4 * edgeNodes;
  if (buf.byteLength !== HEADER + d * 11) throw new Error('bad MGVS size');
  const heights = new Uint16Array(d);
  for (let i = 0; i < d; i++) heights[i] = dv.getUint16(HEADER + i * 2, true);
  const surface = new Uint8Array(buf.buffer, buf.byteOffset + HEADER + d * 2, d).slice();
  const gradients = new Float32Array(d * 2);
  for (let i = 0; i < d * 2; i++) gradients[i] = dv.getFloat32(HEADER + d * 3 + i * 4, true);
  return { nx, ny, edgeNodes, x0, y0, cell, groundCell, heightScale, heights, surface, gradients };
}

export function encodeMGVS(t) {
  const { nx, ny, edgeNodes, x0, y0, cell, groundCell, heightScale, heights, surface, gradients } = t;
  if (ny !== nx) throw new Error('MGVS requires ny === nx');
  const i = nx - 1;
  if ((edgeNodes - 1) * groundCell !== i * cell) throw new Error('MGVS edge/ground cell mismatch');
  const d = nx * ny + 4 * edgeNodes;
  if (heights.length !== d || surface.length !== d || gradients.length !== d * 2) throw new Error('MGVS array length mismatch');
  const buf = Buffer.alloc(HEADER + d * 11);
  const dv = new DataView(buf.buffer, buf.byteOffset, buf.byteLength);
  dv.setUint32(0, MAGIC, true);
  dv.setUint16(4, 1, true);
  dv.setUint16(6, nx, true);
  dv.setUint16(8, ny, true);
  dv.setUint16(10, edgeNodes, true);
  dv.setFloat64(16, x0, true);
  dv.setFloat64(24, y0, true);
  dv.setFloat64(32, cell, true);
  dv.setFloat64(40, groundCell, true);
  dv.setFloat64(48, heightScale, true);
  for (let k = 0; k < d; k++) dv.setUint16(HEADER + k * 2, heights[k], true);
  buf.set(surface, HEADER + d * 2);
  for (let k = 0; k < d * 2; k++) dv.setFloat32(HEADER + d * 3 + k * 4, gradients[k], true);
  return buf;
}

/** Build a tile from a sampler. sample(x, y) -> height in metres (world coords). */
export function buildTile({ x0, y0, tileM = 7200, nodes = 40, groundCell = 10, heightScale = 0.1, surfaceCode = 0, sample }) {
  const nx = nodes + 1;
  const cell = tileM / nodes;
  const edgeNodes = Math.round((nodes * cell) / groundCell) + 1;
  const d = nx * nx + 4 * edgeNodes;
  const heights = new Uint16Array(d);
  const surface = new Uint8Array(d).fill(surfaceCode);
  const gradients = new Float32Array(d * 2);
  let k = 0;
  for (let gy = 0; gy < nx; gy++) {
    for (let gx = 0; gx < nx; gx++) {
      const h = sample(x0 + gx * cell, y0 + gy * cell);
      heights[k++] = Number.isFinite(h) ? Math.max(0, Math.min(65534, Math.round(h / heightScale + 1e-9))) : 65535;
    }
  }
  const ring = edgeNodes - 1;
  const step = groundCell;
  for (let s = 0; s < 4; s++) {
    for (let n = 0; n < ring; n++) {
      const t = n * step;
      let x, y;
      if (s === 0) { x = x0 + t; y = y0; }
      else if (s === 1) { x = x0 + tileM; y = y0 + t; }
      else if (s === 2) { x = x0 + tileM - t; y = y0 + tileM; }
      else { x = x0; y = y0 + tileM - t; }
      const h = sample(x, y);
      heights[k++] = Number.isFinite(h) ? Math.max(0, Math.min(65534, Math.round(h / heightScale + 1e-9))) : 65535;
    }
  }
  return { nx, ny: nx, edgeNodes, x0, y0, cell, groundCell, heightScale, heights, surface, gradients };
}

export function sha256(buf) {
  return crypto.createHash('sha256').update(buf).digest('hex');
}

// --selftest <tile.mgvs>... : decode + re-encode and require byte equality
if (process.argv[1] && process.argv[1].endsWith('mgvs.mjs') && process.argv.includes('--selftest')) {
  const files = process.argv.slice(process.argv.indexOf('--selftest') + 1).filter((a) => a.endsWith('.mgvs'));
  if (!files.length) { console.error('usage: node mgvs.mjs --selftest <tile.mgvs>...'); process.exit(2); }
  let bad = 0;
  for (const f of files) {
    const buf = fs.readFileSync(f);
    const t = decodeMGVS(buf);
    const out = encodeMGVS(t);
    const ok = Buffer.compare(buf, out) === 0;
    if (!ok) bad++;
    console.log(`${ok ? 'OK  ' : 'FAIL'} ${f}  nx=${t.nx} edge=${t.edgeNodes} cell=${t.cell} ground=${t.groundCell} bytes=${buf.length}`);
  }
  process.exit(bad ? 1 : 0);
}
