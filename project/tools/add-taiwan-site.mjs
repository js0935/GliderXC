// add-taiwan-site.mjs — 通用化：新增一個台灣飛行場地圖（SRTM→地形→瓦片→套件→Vp/mapas/i18n/oq）
// 用法：node add-taiwan-site.mjs <id> <zhName> <lat> <lon> <rampaName> <elevM>
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';

const ROOT = path.resolve(import.meta.dirname, '..', '..');
const SITE = path.join(ROOT, 'site');
const DEM_DIR = path.join(ROOT, 'dem');
const A = `${SITE}/assets`;
const BUNDLE = `${A}/jogo-comum-j7IBJ6-F.js`;
const AB = `${A}/abertura-A0GX5AKb.js`;
const sha256 = b => crypto.createHash('sha256').update(b).digest('hex');
const H20 = h => h.slice(0, 20);

const [id, zhName, latS, lonS, rampaName, elevS] = process.argv.slice(2);
if (!id || !zhName || !latS || !lonS) { console.error('參數不足'); process.exit(1); }
const LAT = parseFloat(latS), LON = parseFloat(lonS), ELEV = parseInt(elevS || '300', 10);
const TASK_ID = `${id}-livre`;

// ---------- 1) DEM ----------
function demTile(lat, lon) {
  const ns = lat >= 0 ? 'N' : 'S', ew = lon >= 0 ? 'E' : 'W';
  const la = String(Math.floor(Math.abs(lat))).padStart(2, '0');
  const lo = String(Math.floor(Math.abs(lon))).padStart(3, '0');
  return `${ns}${la}${ew}${lo}`;
}
const tile = demTile(LAT, LON);
const hgt = `${DEM_DIR}/${tile}.hgt`;
if (!fs.existsSync(hgt)) {
  const gz = `${hgt}.gz`;
  if (!fs.existsSync(gz)) {
    const url = `https://s3.amazonaws.com/elevation-tiles-prod/skadi/${tile.slice(0, 3)}/${tile}.hgt.gz`;
    console.log('下載 DEM: ' + url);
    const { execSync } = await import('node:child_process');
    execSync(`curl.exe -sS -L -o "${gz}" "${url}"`);
  }
  const zlib = await import('node:zlib');
  fs.writeFileSync(hgt, zlib.gunzipSync(fs.readFileSync(gz)));
  console.log('解壓: ' + tile);
}
const dem = fs.readFileSync(hgt);
const S = 3601;
const lat0 = Math.floor(LAT), lon0 = Math.floor(LON);
function demAt(lat, lon) {
  const fy = (lat0 + 1 - lat) * 3600, fx = (lon - lon0) * 3600;
  const y = Math.floor(fy), x = Math.floor(fx);
  if (y < 0 || y >= S - 1 || x < 0 || x >= S - 1) return 0;
  const ty = fy - y, tx = fx - x;
  const h = (yy, xx) => { const v = dem.readInt16BE((yy * S + xx) * 2); return v < -1000 ? 0 : v; };
  const a = h(y, x) * (1 - tx) + h(y, x + 1) * tx;
  const b = h(y + 1, x) * (1 - tx) + h(y + 1, x + 1) * tx;
  return a * (1 - ty) + b * ty;
}

// ---------- 2) height.bin ----------
const NX = 1015, NY = 801, CELL = 30, X0 = -12000, Y0 = -12000;
const hm = Buffer.alloc(NX * NY * 2);
for (let j = 0; j < NY; j++) for (let i = 0; i < NX; i++) {
  const lat = LAT + (Y0 + j * CELL) / 111320;
  const lon = LON + (X0 + i * CELL) / (111320 * Math.cos(lat * Math.PI / 180));
  hm.writeInt16LE(Math.max(-32768, Math.min(32767, Math.round(demAt(lat, lon) * 10))), (j * NX + i) * 2);
}
const hmHash = sha256(hm), hmDir = `${SITE}/_data/${H20(hmHash)}/research/${id}/regions/queimado`;
fs.mkdirSync(hmDir, { recursive: true });
fs.writeFileSync(`${hmDir}/height.bin`, hm);
console.log(`height.bin: ${H20(hmHash)}`);

// ---------- 3) region.json ----------
const rSrc = `${SITE}/_data/639b5bd65aac25c13d94/research/sintetico/regions/queimado/region.json`;
const region = JSON.parse(fs.readFileSync(rSrc, 'utf8'));
region.origin = { lat: LAT, lon: LON };
region.id = id;
region.name = zhName;
const rBuf = Buffer.from(JSON.stringify(region));
const rHash = sha256(rBuf);
const rDir = `${SITE}/_data/${H20(rHash)}/research/${id}/regions/queimado`;
fs.mkdirSync(rDir, { recursive: true });
fs.writeFileSync(`${rDir}/region.json`, rBuf);

// ---------- 4) MGR1 瓦片 ----------
const N = 361, HALO = 1800, TILE = 7200;
const heightAt = (xm, ym) => {
  const gx = Math.max(0, Math.min(NX - 1, Math.round((xm - X0) / CELL)));
  const gy = Math.max(0, Math.min(NY - 1, Math.round((ym - Y0) / CELL)));
  return hm.readInt16LE((gy * NX + gx) * 2);
};
const blocos = [];
for (let ty = 0; ty <= 2; ty++) for (let tx = 0; tx <= 3; tx++) blocos.push(`${tx}_${ty}`);
const files = {};
for (const b of blocos) {
  const [tx, ty] = b.split('_').map(Number);
  const x0 = X0 + tx * TILE - HALO, y0 = Y0 + ty * TILE - HALO;
  const buf = Buffer.alloc(56 + N * N * 3);
  buf.write('MGR1', 0, 'ascii');
  buf.writeUInt32LE(1, 4); buf.writeUInt32LE(N, 8); buf.writeUInt32LE(N, 12);
  buf.writeDoubleLE(CELL, 16); buf.writeDoubleLE(x0, 24); buf.writeDoubleLE(y0, 32);
  buf.writeDoubleLE(HALO, 40); buf.writeDoubleLE(0.1, 48);
  for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) {
    buf.writeInt16LE(heightAt(x0 + i * CELL, y0 + j * CELL), 56 + (j * N + i) * 2);
  }
  buf.fill(1, 56 + N * N * 2, 56 + N * N * 3);
  const h = sha256(buf);
  const dir = `${SITE}/_data/${H20(h)}/research/${id}/regions/queimado/world/fisico/relevo`;
  fs.mkdirSync(dir, { recursive: true });
  fs.writeFileSync(`${dir}/${b}.bin`, buf);
  files[`world/fisico/relevo/${b}.bin`] = H20(h);
}
const idx = {
  formato: 1,
  identidade: {
    mapId: id, formato: 'MGR1', codigo: sha256(Buffer.from(blocos.join(','))),
    grade: { x0: X0, y0: Y0, tileM: TILE }, celula: 30, haloM: HALO,
    fonte: { height: hmHash, landcover: sha256(Buffer.from('synthetic')) },
    blocos, contato: blocos.slice()
  },
  arquivos: {}
};
for (const [k, v] of Object.entries(files)) idx.arquivos[k.replace('world/fisico/relevo/', '')] = { bytes: 391019, sha256: v };
const idxBuf = Buffer.from(JSON.stringify(idx));
const idxHash = sha256(idxBuf);
const idxDir = `${SITE}/_data/${H20(idxHash)}/research/${id}/regions/queimado/world/fisico/relevo`;
fs.mkdirSync(idxDir, { recursive: true });
fs.writeFileSync(`${idxDir}/index.json`, idxBuf);
files['world/fisico/relevo/index.json'] = H20(idxHash);

// ---------- 5) 其餘檔案（連結自 research/sc / sintetico）----------
const LINK = {
  'research/sc': /^(accepted\.json|visual\.json|map-descriptors\.json|game\.json)$/,
  'research/sc/regions/queimado': /^(landcover\.bin|world\/ar\/.*|world\/overview\.bin|world\/distant\.json)$/,
  'research/sc/days/2026-09-16': /^(package\.json|weather\.json\.gz|air\/.*)$/
};
const srcCats = {
  'research/sc': `${SITE}/_data/6cee85e27f13897b18e1/catalog/research/sc.json`,
  'research/sc/regions/queimado': `${SITE}/_data/47cbb8a26588414fc18d/catalog/research/sc/regions/queimado.json`,
  'research/sc/days/2026-09-16': `${SITE}/_data/5e6ad40fe33ec471da61/catalog/research/sc/days/2026-09-16.json`
};
const cats = { [`research/${id}`]: {}, [`research/${id}/regions/queimado`]: {}, [`research/${id}/days/2026-09-16`]: {} };
// 客製檔先放
cats[`research/${id}/regions/queimado`]['region.json'] = H20(rHash);
cats[`research/${id}/regions/queimado`]['height.bin'] = H20(hmHash);
for (const [k, v] of Object.entries(files)) cats[`research/${id}/regions/queimado`][k] = v;

for (const [srcB, catPath] of Object.entries(srcCats)) {
  const cat = JSON.parse(fs.readFileSync(catPath, 'utf8'));
  const rule = LINK[srcB];
  const dstB = srcB.replace('research/sc', `research/${id}`);
  for (const [logical, h] of Object.entries(cat.files || {})) {
    if (!rule.test(logical)) continue;
    if (logical === 'game.json') continue; // 客製
    const src = `${SITE}/_data/${h}/${srcB}/${logical}`;
    const dst = `${SITE}/_data/${h}/${dstB}/${logical}`;
    if (fs.existsSync(src) && !fs.existsSync(dst)) {
      fs.mkdirSync(path.dirname(dst), { recursive: true });
      try { fs.linkSync(src, dst); } catch { fs.copyFileSync(src, dst); }
    }
    cats[dstB][logical] = h;
  }
}
// 客製 game.json（改 taskId）
const gSrc = `${SITE}/_data/8522607f01611662a58a/research/sintetico/game.json`;
const game = JSON.parse(fs.readFileSync(gSrc, 'utf8'));
game.map.id = id;
game.map.name = zhName;
game.map.origin = { lat: LAT, lon: LON };
game.map.defaults.taskId = TASK_ID;
game.map.defaults.missions = [{ id: 'livre', taskId: TASK_ID }];
game.map.defaults.offeredDistances = ['livre'];
const gBuf = Buffer.from(JSON.stringify(game));
const gHash = sha256(gBuf);
const gDir = `${SITE}/_data/${H20(gHash)}/research/${id}`;
fs.mkdirSync(gDir, { recursive: true });
fs.writeFileSync(`${gDir}/game.json`, gBuf);
cats[`research/${id}`]['game.json'] = H20(gHash);

// ---------- 6) catalogs + Dt ----------
let js = fs.readFileSync(BUNDLE, 'utf8');
const dt = {};
for (const [bucket, f] of Object.entries(cats)) {
  const catBuf = Buffer.from(JSON.stringify({ format: 1, files: f }));
  const catHash = sha256(catBuf);
  const dir = `${SITE}/_data/${H20(catHash)}/catalog/${bucket}`;
  fs.mkdirSync(dir, { recursive: true });
  fs.writeFileSync(`${dir}.json`, catBuf);
  dt[bucket] = catHash;
  console.log(`${bucket}: ${Object.keys(f).length} 檔 → ${H20(catHash)}`);
}
const ins = Object.entries(dt).map(([k, v]) => `\`${k}\`:\`${v}\``).join(',');
js = js.replace(/(var Et=`[^`]*`,Dt=\{)/, `$1${ins},`);
// oq 任務
const task = `{id:\`${TASK_ID}\`,name:\`${zhName}\`,region:\`${id}\`,description:\`\`,steps:[{kind:\`launch\`,id:\`${id}-rampa\`,name:\`${rampaName}\`,lat:${LAT},lon:${LON},source:\`\`,action:\`Decolar\`,elevation:${ELEV}},{kind:\`landing\`,id:\`${id}-campo\`,name:\`Campo\`,lat:${LAT - 0.01},lon:${LON - 0.007},source:\`\`,action:\`Pousar\`,elevation:${Math.max(0, ELEV - 300)}}]}`;
if (!js.includes(TASK_ID)) js = js.replace('var oq=[', 'var oq=[' + task + ',');
fs.writeFileSync(BUNDLE, js, 'utf8');

// ---------- 7) Vp + mapas + i18n ----------
let ab = fs.readFileSync(AB, 'utf8');
if (!ab.includes(`\`${id}.json\``)) {
  const entry = `,"${id}.json":{...Fp,origin:{lat:${LAT},lon:${LON}},extentM:{west:-12000,east:16800,south:-12000,north:9600},id:\`${id}\`,name:\`${zhName}\`,calibrationAreas:[...Fp.calibrationAreas,\`${id}-rampa\`],research:{path:\`research/${id}\`,legacyParam:\`pesquisa-${id}\`,catalogSHA256:\`${dt[`research/${id}`]}\`,filesSHA256:\`${dt[`research/${id}`]}\`,files:4},launches:[{id:\`${id}-rampa\`,name:\`${rampaName}\`,position:{lat:${LAT},lon:${LON}},altitudeM:${ELEV},positionStatus:\`existing\`,day:\`2026-09-16\`,dayStatus:\`existing\`,source:\`config/map.json\`,tag:\`TW\`}]}`;
  ab = ab.replace(/Vp=\{/, 'Vp={' + entry + ',');
  fs.writeFileSync(AB, ab, 'utf8');
  console.log('Vp：已加入 ' + id);
}
const mapas = `${A}/${id}-mapas.js`;
if (!fs.existsSync(mapas)) {
  fs.writeFileSync(mapas,
    `var e={versao:1,regiao:\`${id}\`,mapas:[{id:\`${id}\`,nome:\`mapas.${id}.nome\`,sub:\`mapas.${id}.sub\`,rampas:[\`${id}-rampa\`],dias:[\`2026-09-16\`],padrao:\`2026-09-16\`,padraoPorRampa:{"${id}-rampa":\`2026-09-16\`}}]};export{e as default};\n`);
  console.log('mapas：已產生');
}
for (const [f, ins2] of Object.entries({
  'abertura-A0GX5AKb.js': `"mapas.${id}.nome":\`${zhName}\`,"mapas.${id}.sub":\`台灣\`,`,
  'en--xPoCD1P.js': `"mapas.${id}.nome":\`${id}\`,"mapas.${id}.sub":\`Taiwan\`,`,
  'es-hPSkxafO.js': `"mapas.${id}.nome":\`${id}\`,"mapas.${id}.sub":\`Taiwán\`,`,
  'ja-kS38eUKL.js': `"mapas.${id}.nome":\`${zhName}\`,"mapas.${id}.sub":\`台湾\`,`,
  'zh-Hant-DZj_nn5s.js': `"mapas.${id}.nome":"${zhName}","mapas.${id}.sub":"台灣",`
})) {
  const p = `${A}/${f}`;
  let s = fs.readFileSync(p, 'utf8');
  if (s.includes(`mapas.${id}.nome`)) continue;
  const i = s.indexOf('"mapas.florianopolis.nome"');
  if (i < 0) continue;
  fs.writeFileSync(p, s.slice(0, i) + ins2 + s.slice(i), 'utf8');
}
console.log(`完成 ${id}`);
