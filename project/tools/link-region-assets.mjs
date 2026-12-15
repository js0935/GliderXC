// link-region-assets.mjs — 讓站點區域檔案也能從舊的硬編碼前綴載入
//
// 遊戲把 `/_data/ee864532555238e0c644/` 當成區域資料根目錄（原本賽嘉用）。
// 站點區域的檔案實際存在 `_data/<內容雜湊>/research/<site>/regions/<site>/...`，
// 因此世界 worker 第一次請求舊前綴時會 404，之後才靠 catalog 重試成功。
// 這裡把每個站點區域 catalog 內的所有檔案，用 hardlink 掛到舊前綴下，
// 讓第一次請求就 200，順便消掉整批 404 與重試延遲。
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';

const ROOT = path.resolve(import.meta.dirname, '..', '..');
const SITE = path.join(ROOT, 'site');
const DATA = `${SITE}/_data`;
const JS = `${SITE}/assets/jogo-comum-0JzNk2bE.js`;
const AB = `${SITE}/assets/abertura-A0GX5AKb.js`;
const LEGACY = 'ee864532555238e0c644';
const h20 = (h) => h.slice(0, 20);

const js = fs.readFileSync(JS, 'utf8');
const dtBody = js.match(/Dt=\{([^}]*)\}/)[1];
const dtOf = (k) => {
  const m = dtBody.match(new RegExp('[`"]' + k.replace(/\//g, '\\/') + '[`"]:`([0-9a-f]{64})`'));
  return m ? m[1] : null;
};

const ab = fs.readFileSync(AB, 'utf8');
const reDef = /"([a-z0-9-]+)\.json":\{\.\.\.Fp[\s\S]*?research:\{path:`(research\/[a-z0-9-]+)`,legacyParam:`pesquisa-([a-z0-9-]+)`/g;
const sites = [];
let m;
while ((m = reDef.exec(ab))) {
  if (!m[2].endsWith('/sintetico')) sites.push({ site: m[3], path: m[2] });
}

const link = (from, to) => {
  fs.mkdirSync(path.dirname(to), { recursive: true });
  if (fs.existsSync(to)) return false;
  try { fs.linkSync(from, to); } catch { fs.copyFileSync(from, to); }
  return true;
};

let total = 0;
for (const s of sites) {
  const topHash = dtOf(s.path);
  if (!topHash) { console.log(`[SKIP] ${s.site}: 無 top`); continue; }
  const topCat = JSON.parse(fs.readFileSync(`${DATA}/${h20(topHash)}/catalog/${s.path}.json`, 'utf8'));
  const game = JSON.parse(fs.readFileSync(`${DATA}/${topCat.files['game.json']}/${s.path}/game.json`, 'utf8'));
  const regionPath = game.map.assets.region;
  const rcHash = dtOf(regionPath);
  if (!rcHash) { console.log(`[SKIP] ${s.site}: 無 region`); continue; }
  const regionCat = JSON.parse(fs.readFileSync(`${DATA}/${h20(rcHash)}/catalog/${regionPath}.json`, 'utf8'));

  let n = 0;
  for (const [logical, shortHash] of Object.entries(regionCat.files)) {
    const dirs = fs.readdirSync(DATA).filter((d) => d.startsWith(shortHash));
    if (!dirs.length) continue;
    const from = `${DATA}/${dirs[0]}/${regionPath}/${logical}`;
    if (!fs.existsSync(from)) continue;
    const to = `${DATA}/${LEGACY}/${regionPath}/${logical}`;
    if (link(from, to)) n++;
  }
  total += n;
  console.log(`${s.site}: linked ${n} (region=${regionPath})`);
}
console.log(`共掛入 ${total} 個區域檔案到 ${LEGACY}`);
