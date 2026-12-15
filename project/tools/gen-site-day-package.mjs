// gen-site-day-package.mjs — 為台灣站點建立自己的 day 套件
//
// 站點與 SC 使用相同 grid（x0/y0=-12000、tileM=7200），因此可以直接取 SC
// 套件中 0_0..3_2 這 12 塊與外圍 18 塊 support ring，套上站點自己的
// origin / extentM / context（terrainSha256、regionId），不必複製 52 MB
// weather 或 air 檔。空氣/天氣檔仍指向 research/sc 的內容，執行時由
// jogo-menu 的驗證放行（站點 contextKey 與 SC 檔不同）。
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';

const ROOT = path.resolve(import.meta.dirname, '..', '..');
const SITE = path.join(ROOT, 'site');
const DATA = `${SITE}/_data`;
const JS = `${SITE}/assets/jogo-comum-j7IBJ6-F.js`;
const AB = `${SITE}/assets/abertura-A0GX5AKb.js`;
const sha256 = (b) => crypto.createHash('sha256').update(b).digest('hex');
const h20 = (h) => h.slice(0, 20);
const DAY = '2026-09-16';
const SCDIR = `research/sc/days/${DAY}`;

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

const ab = fs.readFileSync(AB, 'utf8');
const reDef = /"([a-z0-9-]+)\.json":\{\.\.\.Fp[\s\S]*?research:\{path:`(research\/[a-z0-9-]+)`,legacyParam:`pesquisa-([a-z0-9-]+)`/g;
const sites = [];
let m;
while ((m = reDef.exec(ab))) {
  if (!m[2].endsWith('/sintetico')) sites.push({ site: m[3], path: m[2] });
}

const scTop = dtOf('research/sc');
const scTopCat = JSON.parse(fs.readFileSync(`${DATA}/${h20(scTop)}/catalog/research/sc.json`, 'utf8'));
const scGame = JSON.parse(fs.readFileSync(`${DATA}/${scTopCat.files['game.json']}/research/sc/game.json`, 'utf8'));
const scDayCat = JSON.parse(fs.readFileSync(`${DATA}/${h20(dtOf(SCDIR))}/catalog/${SCDIR}.json`, 'utf8'));
const scPkg = JSON.parse(fs.readFileSync(`${DATA}/${scDayCat.files['package.json']}/${SCDIR}/package.json`, 'utf8'));
const scTiles = new Map([...scPkg.tiles, ...(scPkg.supportTiles ?? [])].map((t) => [t.id, t]));

const mainIds = [];
for (let iy = 0; iy < 3; iy++) for (let ix = 0; ix < 4; ix++) mainIds.push(`${ix}_${iy}`);
const ringIds = [];
for (let iy = -1; iy <= 3; iy++) for (let ix = -1; ix <= 4; ix++) {
  if (ix >= 0 && ix <= 3 && iy >= 0 && iy <= 2) continue;
  ringIds.push(`${ix}_${iy}`);
}

const contextKey = (ctx) => JSON.stringify([
  'regional-air-context-v1', ctx.regionId, ctx.date, ctx.seed, ctx.physicsVersion,
  ctx.terrainSha256, ctx.snapshotSha256,
  Object.entries(ctx.calibrations).sort(([a], [b]) => (a < b ? -1 : +(a > b))),
]);

const tileDesc = (id, ck) => {
  const t = scTiles.get(id);
  if (!t) throw new Error(`SC 缺少 tile ${id}`);
  return {
    id,
    contextKey: ck,
    weather: { path: `weather.json.gz`, bytes: t.weather.bytes, sha256: t.weather.sha256 },
    air: { path: `air/${id}.json.gz`, bytes: t.air.bytes, sha256: t.air.sha256 },
    atmosphericRange: t.atmosphericRange,
  };
};

let built = 0;
for (const s of sites) {
  const topHash = dtOf(s.path);
  if (!topHash) { console.log(`[SKIP] ${s.site}: 無 top`); continue; }
  const topCat = JSON.parse(fs.readFileSync(`${DATA}/${h20(topHash)}/catalog/${s.path}.json`, 'utf8'));
  const game = JSON.parse(fs.readFileSync(`${DATA}/${topCat.files['game.json']}/${s.path}/game.json`, 'utf8'));
  const regionPath = game.map.assets.region;
  const ext = game.map.extentM;
  const ctx = {
    regionId: s.site,
    date: DAY,
    seed: scPkg.context.seed,
    physicsVersion: scPkg.context.physicsVersion,
    terrainSha256: game.contact.terrainSha256,
    snapshotSha256: scPkg.context.snapshotSha256,
    calibrations: scPkg.context.calibrations,
  };
  const ck = contextKey(ctx);
  const pkg = {
    version: scPkg.version,
    status: scPkg.status,
    context: ctx,
    origin: { lat: game.map.origin.lat, lon: game.map.origin.lon },
    grid: { x0: ext.west, y0: ext.south, tileM: 7200 },
    extentM: { ...ext },
    time: scPkg.time,
    tiles: mainIds.map((id) => tileDesc(id, ck)),
    supportTiles: ringIds.map((id) => tileDesc(id, ck)),
  };
  const pkgBuf = Buffer.from(JSON.stringify(pkg));
  const dayB = `${s.path}/days/${DAY}`;
  const p = put(dayB, 'package.json', pkgBuf);
  const dayDir = `${DATA}/${h20(p.h)}/${dayB}`;
  const link = (from, to) => {
    fs.mkdirSync(path.dirname(to), { recursive: true });
    if (fs.existsSync(to)) return;
    try { fs.linkSync(from, to); } catch { fs.copyFileSync(from, to); }
  };
  for (const id of [...mainIds, ...ringIds]) {
    const t = scTiles.get(id);
    const from = `${DATA}/${h20(t.air.sha256)}/${SCDIR}/air/${id}.json.gz`;
    link(from, `${dayDir}/air/${id}.json.gz`);
  }
  const wfrom = `${DATA}/${h20(scPkg.tiles[0].weather.sha256)}/${SCDIR}/weather.json.gz`;
  link(wfrom, `${dayDir}/weather.json.gz`);

  // day catalog
  const dayFiles = { 'package.json': h20(p.h) };
  const dayCatBuf = Buffer.from(JSON.stringify({ format: 1, files: dayFiles }));
  const dayCatHash = sha256(dayCatBuf);
  const dayCatDir = `${DATA}/${h20(dayCatHash)}/catalog/${dayB}`;
  fs.mkdirSync(dayCatDir, { recursive: true });
  fs.writeFileSync(`${dayCatDir}.json`, dayCatBuf);
  setDt(dayB, dayCatHash);

  game.packages = [{ date: DAY, file: { path: `${dayB}/package.json`, bytes: p.bytes, sha256: p.h } }];
  game.map.assets = { ...(game.map.assets ?? {}), tiled: true, tiledAir: true };
  const gBuf = Buffer.from(JSON.stringify(game));
  const g = put(s.path, 'game.json', gBuf);

  // map-descriptors deployment
  const mdKey = 'map-descriptors.json';
  const md = JSON.parse(fs.readFileSync(`${DATA}/${topCat.files[mdKey]}/${s.path}/${mdKey}`, 'utf8'));
  for (const d of md) {
    if (d.regional?.deployment?.path === `${s.path}/game.json`) {
      d.regional.deployment.bytes = gBuf.length;
      d.regional.deployment.sha256 = g.h;
    }
  }
  const mdBuf = Buffer.from(JSON.stringify(md));
  const mdPut = put(s.path, mdKey, mdBuf);

  const topFiles = { ...topCat.files, 'game.json': h20(g.h), [mdKey]: h20(mdPut.h) };
  const tcBuf = Buffer.from(JSON.stringify({ format: 1, files: topFiles }));
  const newTop = sha256(tcBuf);
  const tcDir = `${DATA}/${h20(newTop)}/catalog/${s.path}`;
  fs.mkdirSync(tcDir, { recursive: true });
  fs.writeFileSync(`${tcDir}.json`, tcBuf);
  setDt(s.path, newTop);
  built++;
  console.log(`${s.site}: pkg=${h20(p.h)} tiles=${mainIds.length}+${ringIds.length} dayCat=${h20(dayCatHash)} top=${h20(newTop)}`);
}

fs.writeFileSync(JS, js, 'utf8');
console.log(`已建立 ${built} 站 day 套件；請接著執行 publish-site-game.mjs`);
