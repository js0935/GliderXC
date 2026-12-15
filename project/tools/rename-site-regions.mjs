// rename-site-regions.mjs — 把各站點的區域目錄由 regions/queimado 改為 regions/<site>
//
// 原因：地圖描述驗證要求 map.id === assets.region 的最後一段。站點的 map.id 是站名
// （例如 dulan），但 assets.region 卻是 research/dulan/regions/queimado，因此
// 引擎丟出「Mapa inválido: assets.region/id」，研究站無法起飛。
//
// 本工具不重算地形，只改邏輯路徑：
//   - 於同一 content bucket 內以硬連結建立 regions/<site>/... 的新路徑
//   - 重建 regions/<site> catalog 與站點 top catalog
//   - 更新 game.json / map-descriptors.json 內的站點區域路徑與雜湊
//   - 更新 abertura research 區塊與 manifest.regionalTests
import fs from 'node:fs';
import crypto from 'node:crypto';
import path from 'node:path';

const ROOT = path.resolve(import.meta.dirname, '..', '..');
const SITE = path.join(ROOT, 'site');
const DATA = `${SITE}/_data`;
const JS = `${SITE}/assets/jogo-comum-Z7LvalcD.js`;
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

const sites = [];
const reSites = /"([a-z0-9-]+)\.json":\{\.\.\.Fp[\s\S]*?research:\{path:`research\/([a-z0-9-]+)`[^}]*catalogSHA256:`([0-9a-f]{64})`,filesSHA256:`[0-9a-f]{64}`,files:\d+\}/g;
let m;
while ((m = reSites.exec(ab))) sites.push({ site: m[2], catalogSHA256: m[3] });

console.log(`站點 ${sites.length} 個`);

const results = [];
for (const s of sites) {
  const site = s.site;
  if (site === 'sintetico') { console.log(`  跳過 ${site}（基礎地圖）`); continue; }
  const top = `research/${site}`;
  const oldRegion = `research/${site}/regions/queimado`;
  const newRegion = `research/${site}/regions/${site}`;
  if (dtOf(newRegion)) { console.log(`  ${site}: 已是 ${newRegion}，略過`); continue; }

  const topCatPath = `${DATA}/${h20(dtOf(top))}/catalog/${top}.json`;
  if (!fs.existsSync(topCatPath)) { console.log(`  [SKIP] ${site}: 找不到 ${topCatPath}`); continue; }
  const topCat = JSON.parse(fs.readFileSync(topCatPath, 'utf8'));

  const oldRegionCatHash = dtOf(oldRegion);
  if (!oldRegionCatHash) { console.log(`  [SKIP] ${site}: 找不到 ${oldRegion} catalog`); continue; }
  const regionCatPath = `${DATA}/${h20(oldRegionCatHash)}/catalog/${oldRegion}.json`;
  const regionCat = JSON.parse(fs.readFileSync(regionCatPath, 'utf8'));

  // 1) 建立新區域路徑（硬連結/複製，內容桶不變）
  for (const [name, short] of Object.entries(regionCat.files)) {
    const src = `${DATA}/${short}/${oldRegion}/${name}`;
    const dst = `${DATA}/${short}/${newRegion}/${name}`;
    if (!fs.existsSync(src)) { console.log(`  [MISS] ${site}: ${oldRegion}/${name}`); continue; }
    if (fs.existsSync(dst)) continue;
    fs.mkdirSync(dst.slice(0, dst.lastIndexOf('/')), { recursive: true });
    try { fs.linkSync(src, dst); } catch { fs.copyFileSync(src, dst); }
  }

  // 2) 新區域 catalog
  const newRegionCat = { format: 1, files: regionCat.files };
  const newRegionCatHash = sha256(Buffer.from(JSON.stringify(newRegionCat)));
  const nrDir = `${DATA}/${h20(newRegionCatHash)}/catalog/${newRegion}`;
  fs.mkdirSync(nrDir.slice(0, nrDir.lastIndexOf('/')), { recursive: true });
  fs.writeFileSync(`${nrDir}.json`, JSON.stringify(newRegionCat));
  setDt(newRegion, newRegionCatHash);

  // 3) game.json：只替換本站路徑
  const gPath = `${DATA}/${topCat.files['game.json']}/${top}/game.json`;
  let gTxt = fs.readFileSync(gPath, 'utf8');
  gTxt = gTxt.split(oldRegion).join(newRegion);
  const gBuf = Buffer.from(gTxt);
  const gHash = sha256(gBuf);
  const gDst = `${DATA}/${h20(gHash)}/${top}/game.json`;
  fs.mkdirSync(gDst.slice(0, gDst.lastIndexOf('/')), { recursive: true });
  fs.writeFileSync(gDst, gBuf);

  // 4) map-descriptors.json：更新 path 與 deployment
  const mdPath = `${DATA}/${topCat.files['map-descriptors.json']}/${top}/map-descriptors.json`;
  const md = JSON.parse(fs.readFileSync(mdPath, 'utf8'));
  for (const d of md) {
    if (d.path === oldRegion) d.path = newRegion;
    if (d.regional?.deployment?.path === `${top}/game.json`) {
      d.regional.deployment.bytes = gBuf.length;
      d.regional.deployment.sha256 = gHash;
    }
  }
  const mdBuf = Buffer.from(JSON.stringify(md));
  const mdHash = sha256(mdBuf);
  const mdDst = `${DATA}/${h20(mdHash)}/${top}/map-descriptors.json`;
  fs.mkdirSync(mdDst.slice(0, mdDst.lastIndexOf('/')), { recursive: true });
  fs.writeFileSync(mdDst, mdBuf);

  // 5) top catalog
  const topFiles = {
    'game.json': h20(gHash),
    'accepted.json': topCat.files['accepted.json'],
    'visual.json': topCat.files['visual.json'],
    'map-descriptors.json': h20(mdHash),
  };
  const newTopCatHash = sha256(Buffer.from(JSON.stringify({ format: 1, files: topFiles })));
  const tcDst = `${DATA}/${h20(newTopCatHash)}/catalog/${top}.json`;
  fs.mkdirSync(tcDst.slice(0, tcDst.lastIndexOf('/')), { recursive: true });
  fs.writeFileSync(tcDst, JSON.stringify({ format: 1, files: topFiles }));
  setDt(top, newTopCatHash);

  // 6) 完整 files 清單（給 manifest / abertura）
  const files = {};
  for (const [name, short] of Object.entries(topFiles)) {
    const p = `${DATA}/${short}/${top}/${name}`;
    const buf = fs.readFileSync(p);
    files[`${top}/${name}`] = { bytes: buf.length, sha256: sha256(buf) };
  }
  const filesSHA256 = sha256(Buffer.from(JSON.stringify(files)));

  results.push({ site, oldTop: s.catalogSHA256, newTop: newTopCatHash, files, filesSHA256 });
  console.log(`  ${site}: ${newRegion}  regionCat=${h20(newRegionCatHash)}  top=${h20(newTopCatHash)}  filesSHA=${filesSHA256.slice(0, 12)}`);
}

// 7) 更新 abertura research 區塊
let abChanged = 0;
const B = '\x60';
for (const r of results) {
  const top = `research/${r.site}`;
  const oldBlock = new RegExp(
    `(research:\\{path:${B}${top}${B},legacyParam:${B}pesquisa-${r.site}${B},catalogSHA256:${B})[0-9a-f]{64}` +
    `(,filesSHA256:${B})[0-9a-f]{64}(,files:)\\d+(\\})`
  );
  if (!oldBlock.test(ab)) { console.log(`  [WARN] abertura 找不到 ${r.site}`); continue; }
  ab = ab.replace(oldBlock, `$1${r.newTop}$2${r.filesSHA256}$3${Object.keys(r.files).length}$4`);
  abChanged++;
}
fs.writeFileSync(AB, ab, 'utf8');
console.log(`abertura 更新 ${abChanged} 個站點`);

// 8) 更新 manifest.regionalTests
const byOld = new Map(results.map((r) => [r.oldTop, r]));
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
  man.regionalTests = arr.map((e) => {
    const r = byOld.get(e.catalogSHA256);
    if (!r) return e;
    hits++;
    return { version: 1, mode: 'research', catalogSHA256: r.newTop, files: r.files, filesSHA256: r.filesSHA256 };
  });
  if (hits) { fs.writeFileSync(mp, JSON.stringify(man)); manCount++; console.log(`  manifest ${dir.name}: 更新 ${hits} 條`); }
}
console.log(`manifest 更新 ${manCount} 個`);

// 9) 寫回 Dt
fs.writeFileSync(JS, js, 'utf8');
console.log('已寫回 jogo-comum Dt');
