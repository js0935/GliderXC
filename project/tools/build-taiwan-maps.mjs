// build-taiwan-maps.mjs — 一次生成全部台灣飛行場地圖
// 幾何：extent 28800×21600 m（4×3 瓦片 × 7200 m），cell 30 → nx=961, ny=721, x0=y0=-12000
// 地形：SRTM 30m（skadi）→ height.bin（int16LE, 0.1 m）
// 世界塊：MGR1（56B 標頭 + int16 高度 + uint8 覆蓋）
// 空氣：共用 research/sc/days/2026-09-16 套件（不重複打包 0.9 GB）
// 用法：node build-taiwan-maps.mjs [siteId ...]
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import zlib from 'node:zlib';
import { execFileSync } from 'node:child_process';

const ROOT = path.resolve(import.meta.dirname, '..', '..');
const SITE = path.join(ROOT, 'site');
const DEM_DIR = path.join(ROOT, 'dem');
const A = `${SITE}/assets`;
const BUNDLE = `${A}/jogo-comum-0JzNk2bE.js`;
const AB = `${A}/abertura-A0GX5AKb.js`;
const sha256 = b => crypto.createHash('sha256').update(b).digest('hex');
const H20 = h => h.slice(0, 20);

// ---------- 幾何 ----------
const CELL = 30, X0 = -12000, Y0 = -12000, NX = 961, NY = 721;
const TILE = 7200, HALO = 1800, N = 361, NTX = 4, NTY = 3;
const EXTENT = { west: X0, east: X0 + (NX - 1) * CELL, south: Y0, north: Y0 + (NY - 1) * CELL };
const DAY = '2026-09-16';
const AIR_BUCKET = (() => {
  const data = path.join(SITE, '_data');
  try {
    for (const h of fs.readdirSync(data)) {
      const base = path.join(data, h, 'research');
      if (!fs.existsSync(base)) continue;
      for (const site of fs.readdirSync(base)) {
        if (fs.existsSync(path.join(base, site, 'days', DAY, 'weather.json.gz'))) return `research/${site}/days/${DAY}`;
      }
    }
  } catch (e) {}
  return `research/sc/days/${DAY}`;
})();

const SITES = [
  { id: 'sintetico',   zh: '賽嘉飛行場',     lat: 22.7850, lon: 120.6550, launch: '賽嘉起飛場',   elev: 825,  land: [22.7750, 120.6480], landElev: 324 },
  { id: 'wanli',       zh: '萬里翡翠灣',     lat: 25.1833, lon: 121.6833, launch: '萬里起飛場',   elev: 180,  land: [25.1740, 121.6900], landElev: 10 },
  { id: 'waiao',       zh: '外澳飛行傘基地', lat: 24.8833, lon: 121.8500, launch: '外澳起飛場',   elev: 180,  land: [24.8760, 121.8420], landElev: 5 },
  { id: 'puli',        zh: '埔里虎頭山',     lat: 23.9986, lon: 120.9728, launch: '虎頭山起飛場', elev: 600,  land: [23.9900, 120.9650], landElev: 450 },
  { id: 'luye',        zh: '鹿野高台',       lat: 22.9133, lon: 121.1269, launch: '高台起飛場',   elev: 350,  land: [22.9050, 121.1200], landElev: 250 },
  { id: 'taimali',     zh: '太麻里金針山',   lat: 22.6167, lon: 120.9833, launch: '金針山起飛場', elev: 900,  land: [22.6080, 120.9760], landElev: 400 },
  { id: 'mingde',      zh: '明德水庫',       lat: 24.5667, lon: 120.8833, launch: '明德起飛場',   elev: 300,  land: [24.5580, 120.8760], landElev: 60 },
  { id: 'baguashan',   zh: '八卦山',         lat: 24.0667, lon: 120.5500, launch: '八卦山起飛場', elev: 200,  land: [24.0580, 120.5430], landElev: 50 },
  { id: 'dagangshan',  zh: '大崗山',         lat: 22.8333, lon: 120.3833, launch: '大崗山起飛場', elev: 300,  land: [22.8250, 120.3760], landElev: 60 },
  { id: 'longpan',     zh: '龍磐公園',       lat: 21.9333, lon: 120.8500, launch: '龍磐起飛場',   elev: 80,   land: [21.9250, 120.8430], landElev: 5 },
  { id: 'chikeshan',   zh: '赤科山',         lat: 23.3833, lon: 121.3500, launch: '赤科山起飛場', elev: 900,  land: [23.3750, 121.3430], landElev: 300 },
  { id: 'liushishan',  zh: '六十石山',       lat: 23.2167, lon: 121.3167, launch: '六十石山起飛場', elev: 800, land: [23.2080, 121.3090], landElev: 250 },
  { id: 'wuzhishan',   zh: '五指山',         lat: 25.1167, lon: 121.6333, launch: '五指山起飛場', elev: 400,  land: [25.1080, 121.6260], landElev: 150 },
  { id: 'lalashan',    zh: '拉拉山',         lat: 24.7167, lon: 121.4333, launch: '拉拉山起飛場', elev: 1500, land: [24.7080, 121.4260], landElev: 800 },
  { id: 'hehuanshan',  zh: '合歡山武嶺',     lat: 24.1333, lon: 121.2833, launch: '武嶺起飛場',   elev: 2900, land: [24.1250, 121.2760], landElev: 2200 },
  { id: 'taipei101',  zh: '台北101',     lat: 25.0339, lon: 121.5645, launch: '台北101起飛場', elev: 300,  land: [25.02, 121.55], landElev: 10 },
  { id: 'dulan',       zh: '都蘭山',         lat: 22.8667, lon: 121.1833, launch: '都蘭山起飛場', elev: 1000, land: [22.8580, 121.1760], landElev: 100 },
];

const only = process.argv.slice(2);
const todo = only.length ? SITES.filter(s => only.includes(s.id)) : SITES;

// ---------- DEM（多圖磚、big-endian int16、void→0）----------
const demCache = new Map();
function demTile(name) {
  if (demCache.has(name)) return demCache.get(name);
  const hgt = `${DEM_DIR}/${name}.hgt`;
  if (!fs.existsSync(hgt)) {
    const gz = `${hgt}.gz`;
    if (!fs.existsSync(gz)) {
      const url = `https://s3.amazonaws.com/elevation-tiles-prod/skadi/${name.slice(0, 3)}/${name}.hgt.gz`;
      console.log(`  下載 DEM ${name}`);
      execFileSync('curl.exe', ['-sS', '-L', '--max-time', '180', '-o', gz, url]);
    }
    fs.writeFileSync(hgt, zlib.gunzipSync(fs.readFileSync(gz)));
  }
  const buf = fs.readFileSync(hgt);
  demCache.set(name, buf);
  return buf;
}
function demAt(lat, lon) {
  const la0 = Math.floor(lat), lo0 = Math.floor(lon);
  const ns = la0 >= 0 ? 'N' : 'S', ew = lo0 >= 0 ? 'E' : 'W';
  const name = `${ns}${String(Math.abs(la0)).padStart(2, '0')}${ew}${String(Math.abs(lo0)).padStart(3, '0')}`;
  let dem;
  try { dem = demTile(name); } catch { return 0; }
  const S = 3601;
  const fy = (la0 + 1 - lat) * 3600, fx = (lon - lo0) * 3600;
  const y = Math.floor(fy), x = Math.floor(fx);
  if (y < 0 || y >= S - 1 || x < 0 || x >= S - 1) return 0;
  const ty = fy - y, tx = fx - x;
  const h = (yy, xx) => { const v = dem.readInt16BE((yy * S + xx) * 2); return (v < -20 || v === -32768) ? 0 : v; };
  const a = h(y, x) * (1 - tx) + h(y, x + 1) * tx;
  const b = h(y + 1, x) * (1 - tx) + h(y + 1, x + 1) * tx;
  return a * (1 - ty) + b * ty;
}

// ---------- 共用參考檔 ----------
let js = fs.readFileSync(BUNDLE, 'utf8');
let ab = fs.readFileSync(AB, 'utf8');
const dtBlock = () => js.match(/Dt=\{([^}]*)\}/)[1];
const dtOf = key => {
  const m = dtBlock().match(new RegExp('[`"]' + key.replace(/\//g, '\\/') + '[`"]:`([0-9a-f]{64})`'));
  return m ? m[1] : null;
};
const setDt = (key, hash) => {
  const re = new RegExp('([`"]' + key.replace(/\//g, '\\/') + '[`"]:\\s*[`"])[0-9a-f]{64}(`)');
  if (re.test(js)) js = js.replace(re, `$1${hash}$2`);
  else {
    const body = dtBlock();
    js = js.replace(/Dt=\{([^}]*)\}/, () => `Dt={${body},${JSON.stringify(key)}:\`${hash}\`}`);
  }
};

const refTop = JSON.parse(fs.readFileSync(`${SITE}/_data/${H20(dtOf('research/sc'))}/catalog/research/sc.json`, 'utf8')).files;
const AIR_PKG_HASH = dtOf(AIR_BUCKET);
const AIR_CAT = JSON.parse(fs.readFileSync(`${SITE}/_data/${H20(AIR_PKG_HASH)}/catalog/${AIR_BUCKET}.json`, 'utf8')).files;
const AIR_PKG_PATH = `${AIR_BUCKET}/package.json`;
const airPkgFile = `${SITE}/_data/${AIR_CAT['package.json']}/${AIR_PKG_PATH}`;
const AIR_PKG = { path: AIR_PKG_PATH, bytes: fs.statSync(airPkgFile).size, sha256: AIR_CAT['package.json'] };

for (const s of todo) {
  const TASK_ID = `${s.id}-livre`;
  const REGION = `research/${s.id}/regions/${s.id}`;
  const TOPB = `research/${s.id}`;
  console.log(`\n=== ${s.id} ${s.zh} ===`);

  // 1) height.bin
  const hm = Buffer.alloc(NX * NY * 2);
  let hmin = 1e9, hmax = -1e9;
  for (let j = 0; j < NY; j++) {
    const lat = s.lat + (Y0 + j * CELL) / 111320;
    const mPerLon = 111320 * Math.cos(lat * Math.PI / 180);
    for (let i = 0; i < NX; i++) {
      const lon = s.lon + (X0 + i * CELL) / mPerLon;
      const v = Math.round(demAt(lat, lon) * 10);
      if (v < hmin) hmin = v; if (v > hmax) hmax = v;
      hm.writeInt16LE(Math.max(-32768, Math.min(32767, v)), (j * NX + i) * 2);
    }
  }
  const hmHash = sha256(hm);
  const hmDir = `${SITE}/_data/${H20(hmHash)}/${REGION}`;
  fs.mkdirSync(hmDir, { recursive: true });
  fs.writeFileSync(`${hmDir}/height.bin`, hm);
  const midH = hm.readInt16LE((Math.round(NY / 2) * NX + Math.round(NX / 2)) * 2) / 10;
  console.log(`  height.bin ${(hm.length / 1e6).toFixed(2)} MB  高度 ${(hmin / 10).toFixed(0)}–${(hmax / 10).toFixed(0)} m  原點 ${(hm.readInt16LE(0) / 10).toFixed(0)} m  中心 ${midH.toFixed(0)} m → ${H20(hmHash)}`);

  // 起飛點＝原點 2 km 內最高點；降落點＝原點 4 km 內最低點（用真實 DEM 決定，不靠人工填高度）
  const R2 = Math.round(2000 / CELL), R4 = Math.round(4000 / CELL);
  const oi = Math.round((0 - X0) / CELL), oj = Math.round((0 - Y0) / CELL);
  let li = oi, lj = oj, lh = -1e9, di = oi, dj = oj, dh = 1e9;
  for (let j = Math.max(0, oj - R4); j <= Math.min(NY - 1, oj + R4); j++) {
    for (let i = Math.max(0, oi - R4); i <= Math.min(NX - 1, oi + R4); i++) {
      const h = hm.readInt16LE((j * NX + i) * 2);
      const d2 = (i - oi) ** 2 + (j - oj) ** 2;
      if (d2 <= R2 * R2 && h > lh) { lh = h; li = i; lj = j; }
      if (d2 <= R4 * R4 && h < dh) { dh = h; di = i; dj = j; }
    }
  }
  const toLatLon = (i, j) => {
    const lat = s.lat + (Y0 + j * CELL) / 111320;
    const lon = s.lon + (X0 + i * CELL) / (111320 * Math.cos(lat * Math.PI / 180));
    return [lat, lon];
  };
  const [launchLat, launchLon] = toLatLon(li, lj);
  const [landLat, landLon] = toLatLon(di, dj);
  s.elev = Math.round(lh / 10);
  s.landElev = Math.round(dh / 10);
  s.launchLat = +launchLat.toFixed(5); s.launchLon = +launchLon.toFixed(5);
  s.landLat = +landLat.toFixed(5); s.landLon = +landLon.toFixed(5);
  console.log(`  起飛 ${s.launchLat},${s.launchLon} ${s.elev} m ／ 降落 ${s.landLat},${s.landLon} ${s.landElev} m`);

  // 2) landcover.bin（依高度推測：0 海面以下/未知、3 森林、12 草原）
  const lc = Buffer.alloc(NX * NY);
  for (let k = 0; k < NX * NY; k++) {
    const h = hm.readInt16LE(k * 2) / 10;
    lc[k] = h <= 5 ? 11 : (h > 300 ? 3 : 12);
  }
  const lcHash = sha256(lc);
  const lcDir = `${SITE}/_data/${H20(lcHash)}/${REGION}`;
  fs.mkdirSync(lcDir, { recursive: true });
  fs.writeFileSync(`${lcDir}/landcover.bin`, lc);

  // 3) region.json
  const region = {
    id: s.id, name: s.zh, origin: { lat: s.lat, lon: s.lon },
    nx: NX, ny: NY, cell: CELL, x0: X0, y0: Y0, scale: 0.1,
    air: { x0: -12000, y0: -12000, nx: 801, ny: 801 },
    landcover: { file: 'landcover.bin', source: 'synthetic', year: 2026 },
    researchOnly: true
  };
  const rBuf = Buffer.from(JSON.stringify(region));
  const rHash = sha256(rBuf);
  const rDir = `${SITE}/_data/${H20(rHash)}/${REGION}`;
  fs.mkdirSync(rDir, { recursive: true });
  fs.writeFileSync(`${rDir}/region.json`, rBuf);

  // 4) MGR1 世界塊
  const heightAt = (xm, ym) => {
    const gx = Math.max(0, Math.min(NX - 1, Math.round((xm - X0) / CELL)));
    const gy = Math.max(0, Math.min(NY - 1, Math.round((ym - Y0) / CELL)));
    return hm.readInt16LE((gy * NX + gx) * 2);
  };
  const blocos = [];
  for (let ty = 0; ty < NTY; ty++) for (let tx = 0; tx < NTX; tx++) blocos.push(`${tx}_${ty}`);
  const regionFiles = { 'region.json': H20(rHash), 'height.bin': H20(hmHash), 'landcover.bin': H20(lcHash) };
  for (const b of blocos) {
    const [tx, ty] = b.split('_').map(Number);
    const bx = X0 + tx * TILE - HALO, by = Y0 + ty * TILE - HALO;
    const buf = Buffer.alloc(56 + N * N * 3);
    buf.write('MGR1', 0, 'ascii');
    buf.writeUInt32LE(1, 4); buf.writeUInt32LE(N, 8); buf.writeUInt32LE(N, 12);
    buf.writeDoubleLE(CELL, 16); buf.writeDoubleLE(bx, 24); buf.writeDoubleLE(by, 32);
    buf.writeDoubleLE(HALO, 40); buf.writeDoubleLE(0.1, 48);
    for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) {
      buf.writeInt16LE(heightAt(bx + i * CELL, by + j * CELL), 56 + (j * N + i) * 2);
    }
    // 覆蓋平面：0 未知、1 陸地、2 水
    for (let k = 0; k < N * N; k++) {
      const h = buf.readInt16LE(56 + k * 2) / 10;
      buf[56 + N * N * 2 + k] = h <= 0 ? 2 : 1;
    }
    const h = sha256(buf);
    const dir = `${SITE}/_data/${H20(h)}/${REGION}/world/fisico/relevo`;
    fs.mkdirSync(dir, { recursive: true });
    fs.writeFileSync(`${dir}/${b}.bin`, buf);
    regionFiles[`world/fisico/relevo/${b}.bin`] = H20(h);
  }
  const idx = {
    formato: 1,
    identidade: {
      mapId: s.id, formato: 'MGR1',
      codigo: sha256(Buffer.from(blocos.join(','))),
      grade: { x0: X0, y0: Y0, tileM: TILE },
      celula: CELL, haloM: HALO,
      fonte: { height: hmHash, landcover: lcHash },
      blocos, contato: blocos.slice()
    },
    arquivos: {}
  };
  for (const b of blocos) idx.arquivos[`${b}.bin`] = { bytes: 56 + N * N * 3, sha256: regionFiles[`world/fisico/relevo/${b}.bin`] };
  const idxBuf = Buffer.from(JSON.stringify(idx));
  const idxHash = sha256(idxBuf);
  const idxDir = `${SITE}/_data/${H20(idxHash)}/${REGION}/world/fisico/relevo`;
  fs.mkdirSync(idxDir, { recursive: true });
  fs.writeFileSync(`${idxDir}/index.json`, idxBuf);
  regionFiles['world/fisico/relevo/index.json'] = H20(idxHash);

  // 5) game.json（地形指向自己、空氣共用 sc 的 day 套件）
  const game = {
    version: 1, status: 'research', regionId: s.id,
    map: {
      version: 1, id: s.id, name: s.zh,
      origin: { lat: s.lat, lon: s.lon },
      halfSizeM: 12000, cellM: CELL,
      extentM: EXTENT,
      timezone: 'Asia/Taipei',
      assets: { region: REGION, models: 'models' },
      landing: { lat: s.landLat, lon: s.landLon },
      defaults: {
        day: DAY, weather: 'gfs_seamless', taskId: TASK_ID,
        missions: [{ id: 'livre', taskId: TASK_ID }],
        offeredDistances: ['livre']
      },
      labels: { club: 'TW', shortSteps: { [s.launch]: '起飛', [s.zh]: '降落' } },
      air: {
        version: 1,
        thermals: { density: 1, strengthSpread: 0.4, gain: 0.9, ringFraction: 0.5, boundaryFollow: 0.5, heatFraction: 0.3, width: 1 },
        trigger: { cell: 90, windTilt: 0.03, carry: 0.98, flatBase: 0.1, waterAbsorption: 0.05, topo: 4, topoEscalaM: 2000 }
      }
    },
    contact: {
      terrainSha256: hmHash,
      relief: { path: `${REGION}/world/fisico/relevo/index.json`, bytes: idxBuf.length, sha256: idxHash },
      acceptance: null
    },
    region: { path: `${REGION}/region.json`, bytes: rBuf.length, sha256: rHash },
    height: { path: `${REGION}/height.bin`, bytes: hm.length, sha256: hmHash },
    landcover: { path: `${REGION}/landcover.bin`, bytes: lc.length, sha256: lcHash },
    packages: [{ date: DAY, file: AIR_PKG }]
  };
  // accepted.json：沿用 sc 的內容（共用、極小）
  const accHash = refTop['accepted.json'];
  const accFile = `${SITE}/_data/${accHash}/research/sc/accepted.json`;
  if (fs.existsSync(accFile)) {
    const b = fs.readFileSync(accFile);
    game.contact.acceptance = { path: `${TOPB}/accepted.json`, bytes: b.length, sha256: accHash };
  }
  const gBuf = Buffer.from(JSON.stringify(game));
  const gHash = sha256(gBuf);
  const gDir = `${SITE}/_data/${H20(gHash)}/${TOPB}`;
  fs.mkdirSync(gDir, { recursive: true });
  fs.writeFileSync(`${gDir}/game.json`, gBuf);

  // 6) 頂層 bucket 檔案（accepted/visual/map-descriptors 共用 sc 的內容）
  const topFiles = { 'game.json': H20(gHash) };
  for (const name of ['accepted.json', 'visual.json', 'map-descriptors.json']) {
    const h = refTop[name];
    if (!h) continue;
    const src = `${SITE}/_data/${h}/research/sc/${name}`;
    const dst = `${SITE}/_data/${h}/${TOPB}/${name}`;
    if (fs.existsSync(src)) {
      fs.mkdirSync(path.dirname(dst), { recursive: true });
      if (!fs.existsSync(dst)) { try { fs.linkSync(src, dst); } catch { fs.copyFileSync(src, dst); } }
      topFiles[name] = h;
    }
  }

  // 7) catalog + Dt
  const mkCat = (bucket, files) => {
    const buf = Buffer.from(JSON.stringify({ format: 1, files }));
    const h = sha256(buf);
    const d = `${SITE}/_data/${H20(h)}/catalog/${bucket}`;
    fs.mkdirSync(d, { recursive: true });
    fs.writeFileSync(`${d}.json`, buf);
    setDt(bucket, h);
    return h;
  };
  const topHash = mkCat(TOPB, topFiles);
  mkCat(REGION, regionFiles);
  console.log(`  catalog: ${H20(topHash)} / ${H20(dtOf(REGION))}`);

  // 8) oq 任務（先移除舊條目，再插入最新座標）
  {
    const marker = `{id:\`${TASK_ID}\``;
    let at = js.indexOf(marker);
    while (at >= 0) {
      let depth = 0, end = at;
      for (let i = at; i < js.length; i++) {
        if (js[i] === '{') depth++;
        else if (js[i] === '}') { depth--; if (depth === 0) { end = i + 1; break; } }
      }
      let cut = end;
      if (js[cut] === ',') cut++;
      js = js.slice(0, at) + js.slice(cut);
      at = js.indexOf(marker);
    }
  }
  if (true) {
    const task = `{id:\`${TASK_ID}\`,name:\`${s.zh}\`,region:\`${s.id}\`,description:\`\`,steps:[` +
      `{kind:\`launch\`,id:\`${s.id}-rampa\`,name:\`${s.launch}\`,lat:${s.launchLat},lon:${s.launchLon},source:\`\`,action:\`Decolar\`,elevation:${s.elev}},` +
      `{kind:\`landing\`,id:\`${s.id}-campo\`,name:\`${s.zh}降落場\`,lat:${s.landLat},lon:${s.landLon},source:\`\`,action:\`Pousar\`,elevation:${s.landElev}}]}`;
    js = js.replace('var oq=[', 'var oq=[' + task + ',');
  }

  // 9) Vp 條目
  const vpEntry =
    `"${s.id}.json":{...Fp,origin:{lat:${s.lat},lon:${s.lon}},extentM:{west:${EXTENT.west},east:${EXTENT.east},south:${EXTENT.south},north:${EXTENT.north}},` +
    `id:\`${s.id}\`,name:\`${s.zh}\`,calibrationAreas:[...Fp.calibrationAreas,\`${s.id}-rampa\`],` +
    `research:{path:\`${TOPB}\`,legacyParam:\`pesquisa-${s.id}\`,catalogSHA256:\`${topHash}\`,filesSHA256:\`${topHash}\`,files:${Object.keys(topFiles).length}},` +
    `launches:[{id:\`${s.id}-rampa\`,name:\`${s.launch}\`,position:{lat:${s.launchLat},lon:${s.launchLon}},altitudeM:${s.elev},positionStatus:\`existing\`,day:\`${DAY}\`,dayStatus:\`existing\`,source:\`config/map.json\`,tag:\`TW\`}]}`;
  const vpRe = new RegExp('"?' + s.id + '\\.json"?:\\{[\\s\\S]*?launches:\\[[^\\]]*\\]\\}');
  if (vpRe.test(ab)) ab = ab.replace(vpRe, vpEntry);
  else ab = ab.replace(/Vp=\{/, 'Vp={' + vpEntry + ',');

  // 10) mapas + i18n
  const mapas = `${A}/${s.id}-mapas.js`;
  fs.writeFileSync(mapas,
    `var e={versao:1,regiao:\`${s.id}\`,mapas:[{id:\`${s.id}\`,nome:\`mapas.${s.id}.nome\`,sub:\`mapas.${s.id}.sub\`,` +
    `rampas:[\`${s.id}-rampa\`],dias:[\`${DAY}\`],padrao:\`${DAY}\`,padraoPorRampa:{"${s.id}-rampa":\`${DAY}\`}}]};export{e as default};\n`);

  const i18n = {
    'abertura-A0GX5AKb.js': [`"mapas.${s.id}.nome":\`${s.zh}\`,"mapas.${s.id}.sub":\`台灣\`,`],
    'en--xPoCD1P.js':       [`"mapas.${s.id}.nome":\`${s.zh}\`,"mapas.${s.id}.sub":\`Taiwan\`,`],
    'es-hPSkxafO.js':       [`"mapas.${s.id}.nome":\`${s.zh}\`,"mapas.${s.id}.sub":\`Taiwán\`,`],
    'ja-kS38eUKL.js':       [`"mapas.${s.id}.nome":\`${s.zh}\`,"mapas.${s.id}.sub":\`台湾\`,`],
    'zh-Hant-DZj_nn5s.js':           [`"mapas.${s.id}.nome":"${s.zh}","mapas.${s.id}.sub":"台灣",`]
  };
  for (const [f, arr] of Object.entries(i18n)) {
    const p = `${A}/${f}`;
    if (!fs.existsSync(p)) continue;
    let t = f === 'abertura-A0GX5AKb.js' ? ab : fs.readFileSync(p, 'utf8');
    if (t.includes(`mapas.${s.id}.nome`)) continue;
    const anchor = '"mapas.florianopolis.nome"';
    const i = t.indexOf(anchor);
    if (i < 0) { console.log(`  i18n 錨點缺失 ${f}`); continue; }
    t = t.slice(0, i) + arr[0] + t.slice(i);
    if (f === 'abertura-A0GX5AKb.js') ab = t; else fs.writeFileSync(p, t, 'utf8');
  }
  console.log(`  完成 ${s.id}`);
}

fs.writeFileSync(BUNDLE, js, 'utf8');
fs.writeFileSync(AB, ab, 'utf8');
console.log('\n已寫回 jogo-comum / abertura');
