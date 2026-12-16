// site-day-tiles.mjs — 為站點建立自己的 day 套件（台灣 extent + 12 塊空氣圖磚）
// 用法：node tools/site-day-tiles.mjs sintetico [更多站點...]
// 根因：引擎要求「起飛場必須在 day 套件的 extentM 內」，共用 sc（巴西）套件時台灣起飛場永遠在範圍外。
import fs from 'node:fs';
import path from 'node:path';
import zlib from 'node:zlib';
import crypto from 'node:crypto';

const ROOT = path.resolve(import.meta.dirname, '..', '..');
const SITE = path.join(ROOT, 'site');
const DATA = `${SITE}/_data`;
const BUNDLE = `${SITE}/assets/jogo-comum-4y-ItrbV.js`;
const AB = `${SITE}/assets/abertura-0_BxlDdm.js`;
const sha256 = b => crypto.createHash('sha256').update(b).digest('hex');
const H20 = h => h.slice(0, 20);
const DAY = '2026-09-16';
const TILE_IDS = [];
for (let ty = 0; ty < 3; ty++) for (let tx = 0; tx < 4; tx++) TILE_IDS.push(`${tx}_${ty}`);

const ONLY = process.argv.slice(2);
if (!ONLY.length) { console.error('請指定站點 id'); process.exit(1); }

let js = fs.readFileSync(BUNDLE, 'utf8');
let ab = fs.readFileSync(AB, 'utf8');
const dtBody = () => js.match(/Dt=\{([^}]*)\}/)[1];
const dtOf = k => {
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
  const dir = `${DATA}/${H20(h)}/${bucket}`;
  fs.mkdirSync(path.dirname(`${dir}/${logical}`), { recursive: true });
  fs.writeFileSync(`${dir}/${logical}`, buf);
  return { h, bytes: buf.length, path: `${bucket}/${logical}` };
};

// ---- 來源：sc 的 day 套件 ----
const SCB = `research/sc/days/${DAY}`;
const scCat = JSON.parse(fs.readFileSync(`${DATA}/${H20(dtOf(SCB))}/catalog/${SCB}.json`, 'utf8')).files;
const scPkg = JSON.parse(fs.readFileSync(`${DATA}/${scCat['package.json']}/${SCB}/package.json`, 'utf8'));
const scWeather = fs.readFileSync(`${DATA}/${scCat['weather.json.gz']}/${SCB}/weather.json.gz`);
console.log(`sc 套件：${Object.keys(scCat).length} 檔，weather ${(scWeather.length / 1e6).toFixed(1)} MB`);

for (const id of ONLY) {
  const TOP = `research/${id}`;
  const DAYB = `${TOP}/days/${DAY}`;
  const topCat = JSON.parse(fs.readFileSync(`${DATA}/${H20(dtOf(TOP))}/catalog/${TOP}.json`, 'utf8')).files;
  const game = JSON.parse(fs.readFileSync(`${DATA}/${topCat['game.json']}/${TOP}/game.json`, 'utf8'));
  const terrain = game.contact.terrainSha256;
  const rampId = `${id}-rampa`;
  const calib = Object.values(scPkg.context.calibrations)[0];   // 校準雜湊沿用（引擎只做一致性比對）

  // contextKey（8 元素版，帶校準清單）
  const ck = JSON.stringify([
    'regional-air-context-v1', id, DAY, scPkg.context.seed,
    scPkg.context.physicsVersion, terrain, scPkg.context.snapshotSha256,
    [[rampId, calib]]
  ]);
  const ckSupport = JSON.stringify([
    'regional-air-context-v1', id, DAY, scPkg.context.seed,
    scPkg.context.physicsVersion, terrain, scPkg.context.snapshotSha256
  ]);

  // weather（先各站帶一份，52 MB）
  const w = put(DAYB, 'weather.json.gz', scWeather);

  // 12 塊空氣圖磚：改 contextKey / tileId 後重新壓縮
  const tiles = [];
  let airBytes = 0;
  for (const tid of TILE_IDS) {
    const logical = `air/${tid}.json.gz`;
    const h = scCat[logical];
    if (!h) { console.log(`  ⚠ sc 沒有 ${logical}`); continue; }
    const raw = zlib.gunzipSync(fs.readFileSync(`${DATA}/${h}/${SCB}/${logical}`));
    const j = JSON.parse(raw.toString('utf8'));
    j.contextKey = ck;
    j.tileId = tid;
    const buf = zlib.gzipSync(Buffer.from(JSON.stringify(j)), { level: 9 });
    const f = put(DAYB, logical, buf);
    airBytes += buf.length;
    const srcTile = scPkg.tiles.find(t => t.id === tid);
    tiles.push({
      id: tid,
      contextKey: ck,
      weather: { path: 'weather.json.gz', bytes: w.bytes, sha256: w.h },
      air: { path: logical, bytes: f.bytes, sha256: f.h },
      atmosphericRange: srcTile?.atmosphericRange ?? { min: 0, max: 4000 }
    });
  }

  // supportTiles：沿用 sc 的 id 清單，改成我們的 contextKey（不帶檔案，只做外圍查詢）
  const supportTiles = (scPkg.supportTiles || []).map(t => ({ id: t.id, contextKey: ckSupport }));

  const pkg = {
    version: scPkg.version,
    status: scPkg.status,
    context: {
      regionId: id, date: DAY, seed: scPkg.context.seed,
      physicsVersion: scPkg.context.physicsVersion,
      terrainSha256: terrain, snapshotSha256: scPkg.context.snapshotSha256,
      calibrations: { [rampId]: calib }
    },
    origin: { lat: game.map.origin.lat, lon: game.map.origin.lon },
    grid: { x0: game.map.extentM.west, y0: game.map.extentM.south, tileM: 7200 },
    extentM: { ...game.map.extentM },
    time: scPkg.time,
    tiles,
    supportTiles
  };
  const pkgBuf = Buffer.from(JSON.stringify(pkg));
  const p = put(DAYB, 'package.json', pkgBuf);

  // day catalog
  const dayFiles = { 'package.json': H20(p.h), 'weather.json.gz': H20(w.h) };
  for (const t of tiles) dayFiles[t.air.path] = t.air.sha256;
  const dayCatBuf = Buffer.from(JSON.stringify({ format: 1, files: dayFiles }));
  const dayCatHash = sha256(dayCatBuf);
  const dayCatDir = `${DATA}/${H20(dayCatHash)}/catalog/${DAYB}`;
  fs.mkdirSync(dayCatDir, { recursive: true });
  fs.writeFileSync(`${dayCatDir}.json`, dayCatBuf);
  setDt(DAYB, dayCatHash);

  // game.json 指向自己的套件
  game.packages = [{ date: DAY, file: { path: `${DAYB}/package.json`, bytes: p.bytes, sha256: p.h } }];
  const gBuf = Buffer.from(JSON.stringify(game));
  const g = put(TOP, 'game.json', gBuf);

  const topFiles = { ...topCat, 'game.json': H20(g.h) };
  const topBuf = Buffer.from(JSON.stringify({ format: 1, files: topFiles }));
  const nh = sha256(topBuf);
  const topDir = `${DATA}/${H20(nh)}/catalog/${TOP}`;
  fs.mkdirSync(topDir, { recursive: true });
  fs.writeFileSync(`${topDir}.json`, topBuf);
  setDt(TOP, nh);

  // map-descriptors 的 deployment 要指向新 game.json
  const descHash = topFiles['map-descriptors.json'];
  const descPath = `${DATA}/${descHash}/${TOP}/map-descriptors.json`;
  if (fs.existsSync(descPath)) {
    const desc = JSON.parse(fs.readFileSync(descPath, 'utf8'));
    for (const d of desc) if (d.regional) d.regional.deployment = { path: `${TOP}/game.json`, bytes: g.bytes, sha256: g.h };
    const dBuf = Buffer.from(JSON.stringify(desc));
    const df = put(TOP, 'map-descriptors.json', dBuf);
    topFiles['map-descriptors.json'] = H20(df.h);
    const top2 = Buffer.from(JSON.stringify({ format: 1, files: topFiles }));
    const nh2 = sha256(top2);
    const dir2 = `${DATA}/${H20(nh2)}/catalog/${TOP}`;
    fs.mkdirSync(dir2, { recursive: true });
    fs.writeFileSync(`${dir2}.json`, top2);
    setDt(TOP, nh2);
    const re = new RegExp('(legacyParam:`pesquisa-' + id + '`[^}]*?catalogSHA256:`)[0-9a-f]{64}(`,filesSHA256:`)[0-9a-f]{64}');
    if (re.test(ab)) ab = ab.replace(re, `$1${nh2}$2${nh2}`);
    console.log(`${id}: 套件 ${(pkgBuf.length / 1e3).toFixed(0)} KB + weather ${(w.bytes / 1e6).toFixed(1)} MB + air ${(airBytes / 1e6).toFixed(1)} MB（${tiles.length} 塊）→ dayCat ${H20(dayCatHash)} top ${H20(nh2)}`);
  }
}

fs.writeFileSync(BUNDLE, js, 'utf8');
fs.writeFileSync(AB, ab, 'utf8');
console.log('已寫回');
