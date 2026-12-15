// publish-site-game.mjs — 修正並重新發佈各站點 game.json
//
// 站點 game.json 目前缺少地圖描述必需的 credits，且 defaults.offeredDistances 使用
// 引擎不接受的 `livre`（僅允許 curta / media / inteira），會導致
// 「Mapa inválido: credits / distância」。
//
// 本工具會就地修正 map.credits 與 defaults，重新計算 game.json / map-descriptors.json /
// top catalog 雜湊，更新 Dt、abertura 的 research 區塊與 manifest.regionalTests。
import fs from 'node:fs';
import crypto from 'node:crypto';
import path from 'node:path';

const ROOT = path.resolve(import.meta.dirname, '..', '..');
const SITE = path.join(ROOT, 'site');
const DATA = `${SITE}/_data`;
const JS = `${SITE}/assets/jogo-comum-j7IBJ6-F.js`;
const AB = `${SITE}/assets/abertura-A0GX5AKb.js`;

const sha256 = (b) => crypto.createHash('sha256').update(b).digest('hex');
const h20 = (h) => h.slice(0, 20);

let js = fs.readFileSync(JS, 'utf8');
let ab = fs.readFileSync(AB, 'utf8');

const dtBlock = () => js.match(/Dt=\{([^}]*)\}/)[1];
const dtOf = (key) => {
  const m = dtBlock().match(new RegExp('[`"]' + key.replace(/\//g, '\\/') + '[`"]:`([0-9a-f]{64})`'));
  return m ? m[1] : null;
};
const setDt = (key, hash) => {
  const re = new RegExp('([`"]' + key.replace(/\//g, '\\/') + '[`"]:\\s*[`"])[0-9a-f]{64}(`)');
  if (re.test(js)) js = js.replace(re, `$1${hash}$2`);
  else js = js.replace(/Dt=\{([^}]*)\}/, (_, body) => `Dt={${body},${JSON.stringify(key)}:\`${hash}\`}`);
};

const reDef = /"([a-z0-9-]+)\.json":\{\.\.\.Fp[\s\S]*?research:\{path:`(research\/[a-z0-9-]+)`,legacyParam:`pesquisa-([a-z0-9-]+)`/g;
const sites = [];
let m;
while ((m = reDef.exec(ab))) {
  if (!m[2].endsWith('/sintetico')) sites.push({ mapId: m[1], path: m[2], site: m[3] });
}

// 站點共用的 day 套件描述必須是完整 sha256（早期工具誤寫成 20 碼前綴）
let scPackages = null;
const scPackageOf = (date) => {
  if (!scPackages) {
    const h = dtOf('research/sc');
    const c = JSON.parse(fs.readFileSync(`${DATA}/${h20(h)}/catalog/research/sc.json`, 'utf8'));
    const g = JSON.parse(fs.readFileSync(`${DATA}/${c.files['game.json']}/research/sc/game.json`, 'utf8'));
    scPackages = g.packages;
  }
  return scPackages.find((p) => p.date === date) ?? null;
};

const built = [];
for (const s of sites) {
  const topHash = dtOf(s.path);
  if (!topHash) { console.log(`[SKIP] ${s.site}: 無 Dt`); continue; }
  const tcFile = `${DATA}/${h20(topHash)}/catalog/${s.path}.json`;
  const topCat = JSON.parse(fs.readFileSync(tcFile, 'utf8'));
  const gFile = `${DATA}/${topCat.files['game.json']}/${s.path}/game.json`;
  const game = JSON.parse(fs.readFileSync(gFile, 'utf8'));
  const before = JSON.stringify(game);

  // 補回完整的套件描述
  for (const p of game.packages) {
    if (!/^[a-f0-9]{64}$/.test(p.file.sha256)) {
      const src = scPackageOf(p.date);
      if (src) p.file = { ...src.file };
    }
  }

  // 區域描述：air 格點必須與 halfSizeM 相符（本工具採 9600 m / 641 格）
  const regionPath = game.map.assets.region;
  const regionCatHash = dtOf(regionPath);
  const regionCatFile = `${DATA}/${h20(regionCatHash)}/catalog/${regionPath}.json`;
  const regionCat = JSON.parse(fs.readFileSync(regionCatFile, 'utf8'));
  const rjFile = `${DATA}/${regionCat.files['region.json']}/${regionPath}/region.json`;
  const rj = JSON.parse(fs.readFileSync(rjFile, 'utf8'));
  rj.air = { x0: -9600, y0: -9600, nx: 641, ny: 641 };
  const rjBuf = Buffer.from(JSON.stringify(rj));
  const rjHash = sha256(rjBuf);
  const rjDst = `${DATA}/${h20(rjHash)}/${regionPath}/region.json`;
  fs.mkdirSync(rjDst.slice(0, rjDst.lastIndexOf('/')), { recursive: true });
  fs.writeFileSync(rjDst, rjBuf);
  const regionFiles = { ...regionCat.files, 'region.json': h20(rjHash) };
  const newRegionCat = sha256(Buffer.from(JSON.stringify({ format: 1, files: regionFiles })));
  const rcDst = `${DATA}/${h20(newRegionCat)}/catalog/${regionPath}.json`;
  fs.mkdirSync(rcDst.slice(0, rcDst.lastIndexOf('/')), { recursive: true });
  fs.writeFileSync(rcDst, JSON.stringify({ format: 1, files: regionFiles }));
  setDt(regionPath, newRegionCat);

  // region.json 已改寫，game.json 的區域描述必須同步（否則執行時長度檢查失敗）
  game.region = { path: `${regionPath}/region.json`, bytes: rjBuf.length, sha256: rjHash };

  game.map.halfSizeM = 9600;
  game.map.credits = { weather: '離線地形資料' };
  game.map.defaults = {
    day: '2026-09-16',
    weather: 'gfs_seamless',
    taskId: `${s.site}-livre`,
    missions: [{ id: 'inteira', taskId: `${s.site}-livre` }],
    offeredDistances: ['inteira'],
  };

  const gBuf = Buffer.from(JSON.stringify(game));
  const gHash = sha256(gBuf);
  const gDst = `${DATA}/${h20(gHash)}/${s.path}/game.json`;
  fs.mkdirSync(gDst.slice(0, gDst.lastIndexOf('/')), { recursive: true });
  fs.writeFileSync(gDst, gBuf);

  const mdFile = `${DATA}/${topCat.files['map-descriptors.json']}/${s.path}/map-descriptors.json`;
  const md = JSON.parse(fs.readFileSync(mdFile, 'utf8'));
  for (const d of md) {
    if (d.regional?.deployment?.path === `${s.path}/game.json`) {
      d.regional.deployment.bytes = gBuf.length;
      d.regional.deployment.sha256 = gHash;
    }
  }
  const mdBuf = Buffer.from(JSON.stringify(md));
  const mdHash = sha256(mdBuf);
  const mdDst = `${DATA}/${h20(mdHash)}/${s.path}/map-descriptors.json`;
  fs.mkdirSync(mdDst.slice(0, mdDst.lastIndexOf('/')), { recursive: true });
  fs.writeFileSync(mdDst, mdBuf);

  const topFiles = {
    'game.json': h20(gHash),
    'accepted.json': topCat.files['accepted.json'],
    'visual.json': topCat.files['visual.json'],
    'map-descriptors.json': h20(mdHash),
  };
  const newTop = sha256(Buffer.from(JSON.stringify({ format: 1, files: topFiles })));
  const tcDst = `${DATA}/${h20(newTop)}/catalog/${s.path}.json`;
  fs.mkdirSync(tcDst.slice(0, tcDst.lastIndexOf('/')), { recursive: true });
  fs.writeFileSync(tcDst, JSON.stringify({ format: 1, files: topFiles }));
  setDt(s.path, newTop);

  const files = {};
  for (const [name, short] of Object.entries(topFiles)) {
    const p = `${DATA}/${short}/${s.path}/${name}`;
    const buf = fs.readFileSync(p);
    files[`${s.path}/${name}`] = { bytes: buf.length, sha256: sha256(buf) };
  }
  // 完整測試包必須包含 deployment 參照的 day 套件，否則預檢會拒絕
  for (const p of game.packages) {
    files[p.file.path] = { bytes: p.file.bytes, sha256: p.file.sha256 };
  }
  const filesSHA256 = sha256(Buffer.from(JSON.stringify(files)));
  built.push({ ...s, topHash: newTop, files, filesCount: Object.keys(files).length, filesSHA256 });
  console.log(`${s.site}: game=${h20(gHash)} mapdescr=${h20(mdHash)} top=${h20(newTop)} ${before === JSON.stringify(game) ? '(syntactic same)' : ''}`);
}

// abertura
const B = '\x60';
let abChanged = 0;
for (const b of built) {
  const rx = new RegExp(
    `(research:\\{path:${B}${b.path}${B},legacyParam:${B}pesquisa-${b.site}${B},catalogSHA256:${B})[0-9a-f]{64}` +
    `(${B},filesSHA256:${B})[0-9a-f]{64}(${B},files:)\\d+(\\})`
  );
  if (!rx.test(ab)) { console.log(`[WARN] abertura ${b.site}`); continue; }
  ab = ab.replace(rx, `$1${b.topHash}$2${b.filesSHA256}$3${b.filesCount}$4`);
  abChanged++;
}
fs.writeFileSync(AB, ab, 'utf8');
console.log(`abertura 更新 ${abChanged}`);

// manifests
const byCat = new Map(built.map((b) => [b.topHash, b]));
let manCount = 0;
for (const dir of fs.readdirSync(DATA, { withFileTypes: true })) {
  if (!dir.isDirectory()) continue;
  const mp = `${DATA}/${dir.name}/manifest.json`;
  if (!fs.existsSync(mp)) continue;
  let man;
  try { man = JSON.parse(fs.readFileSync(mp, 'utf8')); } catch { continue; }
  if (!man.regionalTests) continue;
  const arr = Array.isArray(man.regionalTests) ? man.regionalTests : [man.regionalTests];
  let hits = 0;
  const next = arr
    .filter((e) => { if (e && typeof e.files === 'object') return true; hits++; return false; })
    .map((e) => {
      const b = byCat.get(e.catalogSHA256);
      if (!b) return e;
      hits++;
      return { version: 1, mode: 'research', catalogSHA256: b.topHash, files: b.files, filesSHA256: b.filesSHA256 };
    });
  for (const b of built) {
    if (!next.some((e) => e.catalogSHA256 === b.topHash)) {
      next.push({ version: 1, mode: 'research', catalogSHA256: b.topHash, files: b.files, filesSHA256: b.filesSHA256 });
      hits++;
    }
  }
  if (hits) { fs.writeFileSync(mp, JSON.stringify({ ...man, regionalTests: next })); manCount++; }
}
console.log(`manifest 更新 ${manCount}`);
fs.writeFileSync(JS, js, 'utf8');
console.log('已寫回 Dt');
