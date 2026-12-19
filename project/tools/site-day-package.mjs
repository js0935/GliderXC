// site-day-package.mjs — 為台灣站點建立「自己的」day 套件
// 根因：引擎驗證 `Voo regional inválido: rampa fora da região` —— 起飛場必須落在 day 套件的 extentM 內。
// 共用 research/sc 的套件（extent 為巴西 129.6×86.4 km）時，台灣起飛場永遠在範圍外 → 地圖被判定無效。
// 這裡只產生 package.json（台灣範圍、不帶空氣圖磚），先驗證能否通過區域驗證。
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';

const ROOT = path.resolve(import.meta.dirname, '..', '..');
const SITE = path.join(ROOT, 'site');
const DATA = `${SITE}/_data`;
const BUNDLE = `${SITE}/assets/jogo-comum-Cd-_07wP.js`;
const AB = `${SITE}/assets/abertura-jXT5QeR3.js`;
const sha256 = b => crypto.createHash('sha256').update(b).digest('hex');
const H20 = h => h.slice(0, 20);
const ONLY = process.argv.slice(2);
const DAY = '2026-09-16';

let js = fs.readFileSync(BUNDLE, 'utf8');
let ab = fs.readFileSync(AB, 'utf8');
const dtOf = k => {
  const m = js.match(/Dt=\{([^}]*)\}/)[1].match(new RegExp('[`"]' + k.replace(/\//g, '\\/') + '[`"]:`([0-9a-f]{64})`'));
  return m ? m[1] : null;
};
const setDt = (k, h) => {
  const re = new RegExp('([`"]' + k.replace(/\//g, '\\/') + '[`"]:\\s*[`"])[0-9a-f]{64}(`)');
  if (re.test(js)) js = js.replace(re, `$1${h}$2`);
  else js = js.replace(/Dt=\{([^}]*)\}/, () => `Dt={${js.match(/Dt=\{([^}]*)\}/)[1]},${JSON.stringify(k)}:\`${h}\`}`);
};
const write = (bucket, logical, buf) => {
  const h = sha256(buf);
  const dir = `${DATA}/${H20(h)}/${bucket}`;
  fs.mkdirSync(path.dirname(`${dir}/${logical}`), { recursive: true });
  fs.writeFileSync(`${dir}/${logical}`, buf);
  return { h, bytes: buf.length };
};

// 參考：sc 的 day package.json
const scPkgBucket = `research/sc/days/${DAY}`;
const scCat = JSON.parse(fs.readFileSync(`${DATA}/${H20(dtOf(scPkgBucket))}/catalog/${scPkgBucket}.json`, 'utf8')).files;
const scPkg = JSON.parse(fs.readFileSync(`${DATA}/${scCat['package.json']}/${scPkgBucket}/package.json`, 'utf8'));

const maps = [];
for (const m of ab.matchAll(/"([a-z0-9-]+)\.json":\{\.\.\.Fp([\s\S]*?)launches:\[([\s\S]*?)\]\}/g)) {
  const p = (m[2].match(/research:\{path:`([^`]+)`/) || [])[1];
  const ext = (m[2].match(/extentM:\{west:(-?\d+),east:(-?\d+),south:(-?\d+),north:(-?\d+)\}/) || []);
  if (!p || p === 'research/sc' || !ext.length) continue;
  if (ONLY.length && !ONLY.includes(m[1])) continue;
  maps.push({ id: m[1], path: p, ext: ext.slice(1).map(Number) });
}

for (const mp of maps) {
  const topHash = dtOf(mp.path);
  const topCat = JSON.parse(fs.readFileSync(`${DATA}/${H20(topHash)}/catalog/${mp.path}.json`, 'utf8'));
  const game = JSON.parse(fs.readFileSync(`${DATA}/${topCat.files['game.json']}/${mp.path}/game.json`, 'utf8'));
  const [w, e, s, n] = mp.ext;

  const pkg = {
    version: scPkg.version ?? 1,
    status: scPkg.status ?? 'research',
    context: {
      regionId: mp.id,
      date: DAY,
      seed: scPkg.context?.seed ?? 1,
      physicsVersion: scPkg.context?.physicsVersion,
      terrainSha256: game.contact.terrainSha256,
      snapshotSha256: scPkg.context?.snapshotSha256,
      calibrations: scPkg.context?.calibrations ?? {}
    },
    origin: { lat: game.map.origin.lat, lon: game.map.origin.lon },
    grid: { x0: w, y0: s, tileM: 7200 },
    extentM: { west: w, south: s, east: e, north: n },
    time: scPkg.time,
    tiles: []          // 先不帶空氣圖磚，驗證區域是否被接受
  };
  const DAYB = `${mp.path}/days/${DAY}`;
  const pk = write(DAYB, 'package.json', Buffer.from(JSON.stringify(pkg)));

  game.packages = [{ date: DAY, file: { path: `${DAYB}/package.json`, bytes: pk.bytes, sha256: pk.h } }];
  const g = write(mp.path, 'game.json', Buffer.from(JSON.stringify(game)));

  // 重寫 game 所屬 top catalog
  const topFiles = { ...topCat.files, 'game.json': H20(g.h) };
  const catBuf = Buffer.from(JSON.stringify({ format: 1, files: topFiles }));
  const nh = sha256(catBuf);
  const dir = `${DATA}/${H20(nh)}/catalog/${mp.path}`;
  fs.mkdirSync(dir, { recursive: true });
  fs.writeFileSync(`${dir}.json`, catBuf);
  setDt(mp.path, nh);
  setDt(DAYB, sha256(Buffer.from(JSON.stringify({ format: 1, files: { 'package.json': H20(pk.h) } }))));

  // day 套件 catalog
  const dayCatBuf = Buffer.from(JSON.stringify({ format: 1, files: { 'package.json': H20(pk.h) } }));
  const dayCatHash = sha256(dayCatBuf);
  const dayDir = `${DATA}/${H20(dayCatHash)}/catalog/${DAYB}`;
  fs.mkdirSync(dayDir, { recursive: true });
  fs.writeFileSync(`${dayDir}.json`, dayCatBuf);
  setDt(DAYB, dayCatHash);

  const re = new RegExp('(legacyParam:`pesquisa-' + mp.id + '`[^}]*?catalogSHA256:`)[0-9a-f]{64}(`,filesSHA256:`)[0-9a-f]{64}');
  if (re.test(ab)) ab = ab.replace(re, `$1${nh}$2${nh}`);
  console.log(`${mp.id.padEnd(12)} package=${H20(pk.h)} game=${H20(g.h)} topCat=${H20(nh)} dayCat=${H20(dayCatHash)}`);
}

fs.writeFileSync(BUNDLE, js, 'utf8');
fs.writeFileSync(AB, ab, 'utf8');
console.log('已寫回');
