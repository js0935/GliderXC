// gen-site-fino.mjs — 為台灣站點產生 world/fino（12 個 MGF1 區塊）
//
// 站點只有 30 m 的 height.bin / landcover.bin，缺少引擎飛行所需的 10 m
// 「接觸地形」(contact.fine)。本工具以站點自己的高度與覆蓋圖雙線性取樣，
// 建立 12 塊 7200 m 的 MGF1，並更新：
//   - 區域 catalog（world/fino/...）
//   - game.json 的 contact.fine / contact.terrainSha256 / contact.acceptance
//   - accepted.json 的 terrainSha256
//   - 站點 top catalog 與 Dt
//
// 用法：node tools/gen-site-fino.mjs dulan [更多站點...]
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';

const ROOT = path.resolve(import.meta.dirname, '..', '..');
const SITE = path.join(ROOT, 'site');
const DATA = `${SITE}/_data`;
const JS = `${SITE}/assets/jogo-comum-N6X5D4u0.js`;

const sha256 = (b) => crypto.createHash('sha256').update(b).digest('hex');
const h20 = (h) => h.slice(0, 20);

const CELL = 10, HALO = 6, SIDE = 733;
const CN = 247, COVER_HALO = 3;
const RN = 361, RELIEF_STEP = 2;
const TILE = 7200, ORIGIN = -12000;
const HS = 0.1;
const RIDGE_SCALE = 0.4, VALLEY_SCALE = 2.0;
const FLAG_HEIGHT = 1, FLAG_FILLED = 2, FLAG_PREPARED = 64;
const FLAGS = FLAG_HEIGHT | FLAG_FILLED | FLAG_PREPARED;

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

// 共用賽嘉 air（校準雜湊才對得上共用的 sc day 套件）
const scTop = dtOf('research/sc');
const scGame = JSON.parse(fs.readFileSync(`${DATA}/${h20(scTop)}/catalog/research/sc.json`, 'utf8'));
const scGameJson = JSON.parse(fs.readFileSync(`${DATA}/${scGame.files['game.json']}/research/sc/game.json`, 'utf8'));
const sharedAir = JSON.parse(JSON.stringify(scGameJson.map.air));

for (const id of ONLY) {
  const TOP = `research/${id}`;
  const topHash = dtOf(TOP);
  if (!topHash) { console.log(`[SKIP] ${id}: 無 top catalog`); continue; }
  const topCat = JSON.parse(fs.readFileSync(`${DATA}/${h20(topHash)}/catalog/${TOP}.json`, 'utf8'));
  const gamePath = `${DATA}/${topCat.files['game.json']}/${TOP}/game.json`;
  const game = JSON.parse(fs.readFileSync(gamePath, 'utf8'));
  const regionPath = game.map.assets.region;
  const regionHash = dtOf(regionPath);
  const regionCatFile = `${DATA}/${h20(regionHash)}/catalog/${regionPath}.json`;
  const regionCat = JSON.parse(fs.readFileSync(regionCatFile, 'utf8'));

  // 來源地形
  const rj = JSON.parse(fs.readFileSync(`${DATA}/${h20(game.region.sha256)}/${regionPath}/region.json`, 'utf8'));
  const hb = load(regionPath, game.height);
  const lc = load(regionPath, game.landcover);
  const NX = rj.nx, NY = rj.ny;                       // 961 x 721，cell 30
  const hAt = (i, j) => {
    const x = Math.max(0, Math.min(NX - 1, i)), y = Math.max(0, Math.min(NY - 1, j));
    return hb.readInt16LE((y * NX + x) * 2) * rj.scale;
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
  const classOf = (k) => (k === 3 ? 3 : k === 11 ? 4 : k === 12 ? 2 : k === 0 ? 0 : 1);

  const tiles = [];
  for (let iy = 0; iy < 3; iy++) for (let ix = 0; ix < 4; ix++) {
    const buf = Buffer.alloc(88 + 4 * SIDE * SIDE + CN * CN + 2 * RN * RN);
    buf.write('MGF1', 0, 'ascii');
    buf.writeUInt16LE(1, 4);
    buf.writeInt32LE(ix, 8);
    buf.writeInt32LE(iy, 12);
    buf.writeDoubleLE(ORIGIN + ix * TILE - HALO * CELL, 16);
    buf.writeDoubleLE(ORIGIN + iy * TILE - HALO * CELL, 24);
    buf.writeDoubleLE(HS, 32);
    buf.writeDoubleLE(RIDGE_SCALE, 40);
    buf.writeDoubleLE(VALLEY_SCALE, 48);
    buf.writeDoubleLE(CELL, 56);
    buf.writeUInt32LE(SIDE, 64);
    buf.writeUInt32LE(HALO, 68);
    buf.writeUInt32LE(CN, 72);
    buf.writeUInt32LE(COVER_HALO, 76);
    buf.writeUInt32LE(RN, 80);
    buf.writeUInt16LE(RELIEF_STEP, 84);
    buf.writeUInt16LE(3, 86);

    const oH = 88, oCanopy = oH + 2 * SIDE * SIDE, oFlags = oCanopy + SIDE * SIDE;
    const oCover = oFlags + SIDE * SIDE, oRidge = oCover + CN * CN, oValley = oRidge + RN * RN;

    let mn = 1e9, mx = -1e9;
    const heights = new Float64Array(SIDE * SIDE);
    for (let j = 0; j < SIDE; j++) {
      const fy = iy * 240 + (j - HALO) / 3;
      for (let i = 0; i < SIDE; i++) {
        const fx = ix * 240 + (i - HALO) / 3;
        const m = Math.max(0, hSample(fx, fy));
        heights[j * SIDE + i] = m;
        const raw = Math.max(0, Math.min(65535, Math.round(m / HS)));
        buf.writeUInt16LE(raw, oH + (j * SIDE + i) * 2);
        buf[oCanopy + j * SIDE + i] = 0;
        buf[oFlags + j * SIDE + i] = FLAGS;
        if (m < mn) mn = m;
        if (m > mx) mx = m;
      }
    }
    for (let j = 0; j < CN; j++) {
      const sj = iy * 240 + j - COVER_HALO;
      for (let i = 0; i < CN; i++) {
        buf[oCover + j * CN + i] = classOf(lcAt(ix * 240 + i - COVER_HALO, sj));
      }
    }
    const span = Math.max(1, mx - mn);
    for (let j = 0; j < RN; j++) {
      const sj = HALO + j * RELIEF_STEP;
      for (let i = 0; i < RN; i++) {
        const si = HALO + i * RELIEF_STEP;
        const m = heights[sj * SIDE + si];
        const ridge = Math.max(0, Math.min(255, Math.round((m - mn) / span * 255)));
        buf[oRidge + j * RN + i] = ridge;
        buf[oValley + j * RN + i] = 255 - ridge;
      }
    }

    const logical = `world/fino/blocos/${ix}_${iy}.mgf`;
    const f = put(regionPath, logical, buf);
    regionCat.files[logical] = h20(f.h);
    tiles.push({
      ix, iy,
      raster: { path: `blocos/${ix}_${iy}.mgf`, sha256: f.h, bytes: f.bytes, decodedBytes: f.bytes },
      vectors: null,
      minM: +mn.toFixed(2), maxM: +mx.toFixed(2),
      ground: { minM: +mn.toFixed(2), maxM: +mx.toFixed(2) },
      coverage: { measured: 1, filled: 1, legacy: 0, sea: 0, missing: 0 },
    });
  }

  const fine = {
    version: 1,
    mapId: rj.id,
    kind: 'fino',
    contact: 'prepared-ground-v1',
    grid: { x0: ORIGIN, y0: ORIGIN, tileM: TILE },
    params: {
      cellM: CELL, haloNodes: HALO, coverCellM: 30, coverHaloNodes: COVER_HALO,
      reliefStep: RELIEF_STEP, vectorHaloM: 120, heightScale: HS,
    },
    identity: {
      code: sha256(Buffer.from(`site-fino:${id}:${game.height.sha256}:${game.landcover.sha256}`)),
      sources: sha256(Buffer.from(`${game.height.sha256}:${game.landcover.sha256}`)),
      built: new Date().toISOString(),
    },
    sources: [{
      name: '台灣 SRTM 30 m 地形（離線站點包）',
      license: '政府開放資料，僅供離線模擬使用',
      use: '各站點 10 m 接觸地形與地表覆蓋',
      date: '2026',
    }],
    tiles,
  };
  const fineBuf = Buffer.from(JSON.stringify(fine));
  const ff = put(regionPath, 'world/fino/fino.json', fineBuf);
  regionCat.files['world/fino/fino.json'] = h20(ff.h);

  // 重寫區域 catalog
  const rcBuf = Buffer.from(JSON.stringify({ format: 1, files: regionCat.files }));
  const rcHash = sha256(rcBuf);
  const rcDst = `${DATA}/${h20(rcHash)}/catalog/${regionPath}.json`;
  fs.mkdirSync(rcDst.slice(0, rcDst.lastIndexOf('/')), { recursive: true });
  fs.writeFileSync(rcDst, rcBuf);
  setDt(regionPath, rcHash);

  // accepted.json：terrainSha256 改為 fine 的雜湊
  const accPath = `${DATA}/${h20(game.contact.acceptance.sha256)}/${TOP}/accepted.json`;
  const acc = JSON.parse(fs.readFileSync(accPath, 'utf8'));
  acc.terrainSha256 = ff.h;
  acc.reliefSha256 = game.contact.relief.sha256;
  const accBuf = Buffer.from(JSON.stringify(acc));
  const accPut = put(TOP, 'accepted.json', accBuf);

  // game.json
  game.contact.terrainSha256 = ff.h;
  game.contact.fine = {
    path: `${regionPath}/world/fino/fino.json`, bytes: ff.bytes, sha256: ff.h,
  };
  game.contact.acceptance = {
    path: `${TOP}/accepted.json`, bytes: accPut.bytes, sha256: accPut.h,
  };
  game.map.air = JSON.parse(JSON.stringify(sharedAir));
  const gBuf = Buffer.from(JSON.stringify(game));
  const gPut = put(TOP, 'game.json', gBuf);

  // map-descriptors 的 deployment 指向新 game.json
  const mdOld = JSON.parse(fs.readFileSync(`${DATA}/${topCat.files['map-descriptors.json']}/${TOP}/map-descriptors.json`, 'utf8'));
  for (const d of mdOld) {
    if (d.regional?.deployment?.path === `${TOP}/game.json`) {
      d.regional.deployment.bytes = gPut.bytes;
      d.regional.deployment.sha256 = gPut.h;
    }
  }
  const mdBuf = Buffer.from(JSON.stringify(mdOld));
  const mdPut = put(TOP, 'map-descriptors.json', mdBuf);

  const topFiles = {
    'game.json': h20(gPut.h),
    'accepted.json': h20(accPut.h),
    'visual.json': topCat.files['visual.json'],
    'map-descriptors.json': h20(mdPut.h),
  };
  const newTop = sha256(Buffer.from(JSON.stringify({ format: 1, files: topFiles })));
  const tcDst = `${DATA}/${h20(newTop)}/catalog/${TOP}.json`;
  fs.mkdirSync(tcDst.slice(0, tcDst.lastIndexOf('/')), { recursive: true });
  fs.writeFileSync(tcDst, JSON.stringify({ format: 1, files: topFiles }));
  setDt(TOP, newTop);

  console.log(`${id}: fine=${h20(ff.h)} ${ff.bytes}B tiles=${tiles.length} top=${h20(newTop)} range=${tiles[0].minM}..${tiles[0].maxM}`);
}

fs.writeFileSync(JS, js, 'utf8');
console.log('已寫回 Dt');
