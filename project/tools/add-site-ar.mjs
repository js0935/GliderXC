// add-site-ar.mjs — 把賽嘉的 world/ar 空氣塊掛到每個站點
//
// 站點區域只有 fine / fisico / distant，缺 world/ar，block world 會把
// 起飛點附近的 1_1、1_2 標成 blocked，地形等待永遠不會完成。
// 這裡把 base 賽嘉的 ar index 與 blocks 以相同內容雜湊掛到站點區域，
// 座標同為 x0/y0=-12000、tileM=7200，因此可直接對齊。
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import zlib from 'node:zlib';

const ROOT = path.resolve(import.meta.dirname, '..', '..');
const SITE = path.join(ROOT, 'site');
const DATA = `${SITE}/_data`;
const JS = `${SITE}/assets/jogo-comum-Cd-_07wP.js`;
const AB = `${SITE}/assets/abertura-jXT5QeR3.js`;
const sha256 = (b) => crypto.createHash('sha256').update(b).digest('hex');
const h20 = (h) => h.slice(0, 20);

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

const baseRegion = 'regions/queimado';
const baseHash = dtOf(baseRegion);
const baseCat = JSON.parse(fs.readFileSync(`${DATA}/${h20(baseHash)}/catalog/${baseRegion}.json`, 'utf8'));
const baseIndex = JSON.parse(fs.readFileSync(`${DATA}/${baseCat.files['world/ar/index.json']}/${baseRegion}/world/ar/index.json`, 'utf8'));

const ab = fs.readFileSync(AB, 'utf8');
const reDef = /"([a-z0-9-]+)\.json":\{\.\.\.Fp[\s\S]*?research:\{path:`(research\/[a-z0-9-]+)`,legacyParam:`pesquisa-([a-z0-9-]+)`/g;
const sites = [];
let m;
while ((m = reDef.exec(ab))) {
  if (!m[2].endsWith('/sintetico')) sites.push({ site: m[3], path: m[2] });
}

const link = (from, to) => {
  fs.mkdirSync(path.dirname(to), { recursive: true });
  if (fs.existsSync(to)) return;
  try { fs.linkSync(from, to); } catch { fs.copyFileSync(from, to); }
};

for (const s of sites) {
  const topHash = dtOf(s.path);
  if (!topHash) { console.log(`[SKIP] ${s.site}: 無 top`); continue; }
  const topCat = JSON.parse(fs.readFileSync(`${DATA}/${h20(topHash)}/catalog/${s.path}.json`, 'utf8'));
  const game = JSON.parse(fs.readFileSync(`${DATA}/${topCat.files['game.json']}/${s.path}/game.json`, 'utf8'));
  const regionPath = game.map.assets.region;
  const rcHash = dtOf(regionPath);
  if (!rcHash) { console.log(`[SKIP] ${s.site}: 無 region`); continue; }
  const regionCat = JSON.parse(fs.readFileSync(`${DATA}/${h20(rcHash)}/catalog/${regionPath}.json`, 'utf8'));
  const files = { ...regionCat.files };

  // index 與 blocks 以相同內容雜湊掛到站點 region 路徑
  const entries = [];
  for (const [id, b] of Object.entries(baseIndex.blocos ?? {})) entries.push({ logical: `world/ar/${b.path}`, sha: b.sha256 });
  if (baseIndex.campo) entries.push({ logical: `world/ar/${baseIndex.campo.path}`, sha: baseIndex.campo.sha256 });

  for (const e of entries) {
    const from = `${DATA}/${h20(e.sha)}/${baseRegion}/${e.logical}`;
    const to = `${DATA}/${h20(e.sha)}/${regionPath}/${e.logical}`;
    if (!fs.existsSync(from)) { console.log(`[WARN] ${s.site}: 缺 base ${e.logical}`); continue; }
    link(from, to);
    files[e.logical] = h20(e.sha);
  }

  // campo.mga 必須與站點日期一致（base 的 campo 是 2022 舊日）
  const baseCampoPath = `${DATA}/${h20(baseIndex.campo.sha256)}/${baseRegion}/world/ar/${baseIndex.campo.path}`;
  const campoJson = JSON.parse(zlib.gunzipSync(fs.readFileSync(baseCampoPath)).toString('utf8'));
  campoJson.date = '2026-09-16';
  campoJson.mapId = s.site;
  const campoBuf = zlib.gzipSync(Buffer.from(JSON.stringify(campoJson)), { level: 9 });
  const campoHash = sha256(campoBuf);
  const campoLogical = 'world/ar/campo.mga';
  const campoDst = `${DATA}/${h20(campoHash)}/${regionPath}/${campoLogical}`;
  fs.mkdirSync(path.dirname(campoDst), { recursive: true });
  fs.writeFileSync(campoDst, campoBuf);
  files[campoLogical] = h20(campoHash);

  const idx = { ...baseIndex, mapId: s.site, date: '2026-09-16', campo: { path: 'campo.mga', bytes: campoBuf.length, sha256: campoHash } };
  const idxBuf = Buffer.from(JSON.stringify(idx));
  const idxHash = sha256(idxBuf);
  const idxDst = `${DATA}/${h20(idxHash)}/${regionPath}/world/ar/index.json`;
  fs.mkdirSync(path.dirname(idxDst), { recursive: true });
  fs.writeFileSync(idxDst, idxBuf);
  files['world/ar/index.json'] = h20(idxHash);

  const rcBuf = Buffer.from(JSON.stringify({ format: 1, files }));
  const newRc = sha256(rcBuf);
  const rcDst = `${DATA}/${h20(newRc)}/catalog/${regionPath}.json`;
  fs.mkdirSync(path.dirname(rcDst), { recursive: true });
  fs.writeFileSync(rcDst, rcBuf);
  setDt(regionPath, newRc);
  console.log(`${s.site}: ar blocks=${entries.length} idx=${h20(idxHash)} regionCat=${h20(newRc)}`);
}

fs.writeFileSync(JS, js, 'utf8');
console.log('已加入站點 world/ar；請接著執行 publish-site-game.mjs');
