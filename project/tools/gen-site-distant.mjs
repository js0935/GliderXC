// gen-site-distant.mjs — 為台灣站點產生世界粗地形（world/distant.json）
//
// 站點只有 30 m 的 height.bin / landcover.bin，缺少引擎在世界尺度需要的
// 180 m 粗地形（distant）。本工具以站點自己的高度與覆蓋圖取樣，建立：
//   - world/overview.bin（41 x 31，720 m，uint16LE 高度 ×0.1 + surface byte）
//   - world/tiles/<ix>_<iy>.bin（4 x 3 塊，41 x 41，180 m，uint16LE 高度 + surface）
//   - world/distant.json（索引）
// 並更新區域 catalog（world/...）與 bundle 的 Dt。
//
// 用法：node tools/gen-site-distant.mjs dulan [更多站點...]
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';

const ROOT = path.resolve(import.meta.dirname, '..', '..');
const SITE = path.join(ROOT, 'site');
const DATA = `${SITE}/_data`;
const JS = `${SITE}/assets/jogo-comum-cjBvasPn.js`;

const sha256 = (b) => crypto.createHash('sha256').update(b).digest('hex');
const h20 = (h) => h.slice(0, 20);

const TILE = 7200;
const GRID_X0 = -12000;
const GRID_Y0 = -12000;
const CELL_D = 180;
const CELL_OV = 720;
const SIDE = 41;

const ONLY = process.argv.slice(2);
if (!ONLY.length) { console.error('請指定站點 id'); process.exit(1); }

let js = fs.readFileSync(JS, 'utf8');
const dtBody = () => js.match(/Dt=\{([^}]*)\}/)[1];
const dtOf = (k) => {
  const m = dtBody().match(new RegExp('[`"]' + k.replace(/\//g, '\\/') + '[`"]:`([0-9a-f]{64})`'));
  return m ? m[1] : null;
};
const setDt = (k, h) => {
  const re = new RegExp('([`"]' + k.replace(/\//g, '\\/') + '[`"]:\\s*[`"])[0-9a-f]{64}(`)');
  if (re.test(js)) js = js.replace(re, `$1${h}$2`);
  else js = js.replace(/Dt=\{([^}]*)\}/, () => `Dt={${dtBody()},${JSON.stringify(k)}:\`${h}\`}`);
};
const put = (bucket, logical, buf) => {
  const h = sha256(buf);
  const dir = `${DATA}/${h20(h)}/${bucket}`;
  fs.mkdirSync(path.dirname(`${dir}/${logical}`), { recursive: true });
  fs.writeFileSync(`${dir}/${logical}`, buf);
  return { h, bytes: buf.length };
};
const load = (bucket, desc) => fs.readFileSync(`${DATA}/${h20(desc.sha256)}/${bucket}/${desc.path.replace(`${bucket}/`, '')}`);

const classOf = (k) => (k === 3 ? 3 : k === 11 ? 4 : k === 12 ? 2 : k === 0 ? 0 : 1);
const clampRaw = (v) => Math.max(0, Math.min(65535, Math.round(v)));

for (const id of ONLY) {
  const TOP = `research/${id}`;
  const topHash = dtOf(TOP);
  if (!topHash) { console.log(`[SKIP] ${id}: 無 top catalog`); continue; }
  const topCat = JSON.parse(fs.readFileSync(`${DATA}/${h20(topHash)}/catalog/${TOP}.json`, 'utf8'));
  const game = JSON.parse(fs.readFileSync(`${DATA}/${topCat.files['game.json']}/${TOP}/game.json`, 'utf8'));
  const regionPath = game.map.assets.region;
  const regionHash = dtOf(regionPath);
  const regionCat = JSON.parse(fs.readFileSync(`${DATA}/${h20(regionHash)}/catalog/${regionPath}.json`, 'utf8'));

  const rj = JSON.parse(fs.readFileSync(`${DATA}/${h20(game.region.sha256)}/${regionPath}/region.json`, 'utf8'));
  const hb = load(regionPath, game.height);
  const lc = load(regionPath, game.landcover);
  const NX = rj.nx, NY = rj.ny, CELL = rj.cell, SX = rj.x0, SY = rj.y0, SCALE = rj.scale;

  const hAt = (i, j) => {
    const x = Math.max(0, Math.min(NX - 1, i)), y = Math.max(0, Math.min(NY - 1, j));
    return hb.readInt16LE((y * NX + x) * 2) * SCALE;
  };
  const hSample = (fx, fy) => {
    const x0 = Math.max(0, Math.min(NX - 1, Math.floor(fx)));
    const y0 = Math.max(0, Math.min(NY - 1, Math.floor(fy)));
    const x1 = Math.min(NX - 1, x0 + 1), y1 = Math.min(NY - 1, y0 + 1);
    const tx = Math.max(0, Math.min(1, fx - x0)), ty = Math.max(0, Math.min(1, fy - y0));
    const a = hAt(x0, y0) * (1 - tx) + hAt(x1, y0) * tx;
    const b = hAt(x0, y1) * (1 - tx) + hAt(x1, y1) * tx;
    return a * (1 - ty) + b * ty;
  };
  const lcAt = (i, j) => lc[Math.max(0, Math.min(NY - 1, j)) * NX + Math.max(0, Math.min(NX - 1, i))];
  const worldAt = (m) => {
    const fx = (m.x - SX) / CELL, fy = (m.y - SY) / CELL;
    return { fx, fy };
  };

  const WEST = GRID_X0, SOUTH = GRID_Y0;
  const EAST = WEST + 4 * TILE, NORTH = SOUTH + 3 * TILE;
  const OVNX = Math.round((EAST - WEST) / CELL_OV) + 1;
  const OVNY = Math.round((NORTH - SOUTH) / CELL_OV) + 1;

  // 1) 世界總覽：高度 + 地表
  const ov = Buffer.alloc(OVNX * OVNY * 3);
  for (let j = 0; j < OVNY; j++) {
    const y = SOUTH + j * CELL_OV;
    for (let i = 0; i < OVNX; i++) {
      const x = WEST + i * CELL_OV;
      const { fx, fy } = worldAt({ x, y });
      const m = Math.max(0, hSample(fx, fy));
      const k = j * OVNX + i;
      ov.writeUInt16LE(clampRaw(m / SCALE), k * 2);
      ov[OVNX * OVNY * 2 + k] = classOf(lcAt(Math.round(fx), Math.round(fy)));
    }
  }
  const ovPut = put(regionPath, 'world/overview.bin', ov);
  regionCat.files['world/overview.bin'] = h20(ovPut.h);

  // 2) 4 x 3 塊 180 m 粗地形
  const tiles = [];
  for (let iy = 0; iy < 3; iy++) {
    for (let ix = 0; ix < 4; ix++) {
      const buf = Buffer.alloc(SIDE * SIDE * 3);
      let mn = 1e9, mx = -1e9;
      for (let j = 0; j < SIDE; j++) {
        const y = GRID_Y0 + iy * TILE + j * CELL_D;
        for (let i = 0; i < SIDE; i++) {
          const x = GRID_X0 + ix * TILE + i * CELL_D;
          const { fx, fy } = worldAt({ x, y });
          const m = Math.max(0, hSample(fx, fy));
          const k = j * SIDE + i;
          buf.writeUInt16LE(clampRaw(m / SCALE), k * 2);
          buf[SIDE * SIDE * 2 + k] = classOf(lcAt(Math.round(fx), Math.round(fy)));
          if (m < mn) mn = m;
          if (m > mx) mx = m;
        }
      }
      const logical = `world/tiles/${ix}_${iy}.bin`;
      const f = put(regionPath, logical, buf);
      regionCat.files[logical] = h20(f.h);
      tiles.push({
        ix, iy,
        file: { path: `tiles/${ix}_${iy}.bin`, bytes: f.bytes, sha256: f.h },
        minM: +mn.toFixed(1), maxM: +mx.toFixed(1),
      });
    }
  }

  // 3) 索引
  const distant = {
    version: 1,
    mapId: rj.id,
    grid: { x0: GRID_X0, y0: GRID_Y0, tileM: TILE },
    extentM: { west: WEST, south: SOUTH, east: EAST, north: NORTH },
    cellM: CELL_D,
    heightScale: SCALE,
    overview: { path: 'overview.bin', bytes: ovPut.bytes, sha256: ovPut.h, cellM: CELL_OV, nx: OVNX, ny: OVNY },
    tiles,
    sources: [
      '台灣 SRTM 30 m 地形（離線站點包）',
      '地表覆蓋：站點 landcover.bin（海岸、林地、草地、岩石、雪地分類）',
    ],
  };
  const dBuf = Buffer.from(JSON.stringify(distant));
  const dPut = put(regionPath, 'world/distant.json', dBuf);
  regionCat.files['world/distant.json'] = h20(dPut.h);

  // 4) 重寫區域 catalog 與 Dt
  const rcBuf = Buffer.from(JSON.stringify({ format: 1, files: regionCat.files }));
  const rcHash = sha256(rcBuf);
  const rcDst = `${DATA}/${h20(rcHash)}/catalog/${regionPath}.json`;
  fs.mkdirSync(rcDst.slice(0, rcDst.lastIndexOf('/')), { recursive: true });
  fs.writeFileSync(rcDst, rcBuf);
  setDt(regionPath, rcHash);

  console.log(`${id}: distant=${h20(dPut.h)} ov=${OVNX}x${OVNY} tiles=${tiles.length} range=${Math.min(...tiles.map((t) => t.minM))}..${Math.max(...tiles.map((t) => t.maxM))} regionCat=${h20(rcHash)}`);
}

fs.writeFileSync(JS, js, 'utf8');
console.log('已寫回 Dt');
