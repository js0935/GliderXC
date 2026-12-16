// sync-replay-bucket.mjs — 把 15 個站點目前的檔案同步進 replay 用的預設 bucket
//
// 背景：重播頁（replay/index.html）透過 jogo-comum 的 Mt() 把所有邏輯路徑
// 解析成 `/_data/ee864532555238e0c644/<path>`（固定前綴，不是內容雜湊），
// 並讀 `_data/ee864532555238e0c644/manifest.json`。
// 站點資料後來被 gen-site-fino / publish-site-game 更新過（fino.json、visual、
// game.json…），但這個 bucket 還停在舊版（缺 world/visual、fino.json 還是舊的），
// manifest 也只有 4 筆 SC 地區 → 重播站點時 Hn() 找不到地圖，
// 顯示「地圖未載入 / 此飛行的區域場景無法使用」。
//
// 本工具：
//   1) 把每個站點的 game.json / visual.json / accepted.json / map-descriptors.json /
//      days/<day>/package.json 與 regions/<site>/** （略過 world/ar）硬連結到
//      預設 bucket（同磁碟不佔空間，舊檔先刪除再連）
//   2) 把 manifest.json 的 regions 換成「SC 4 筆 + 15 站（雜湊/大小用目前檔案）」
//   3) regionalTests 併入目前 15 站
//
// 用法： node project/tools/sync-replay-bucket.mjs
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';

const ROOT = path.resolve(import.meta.dirname, '..', '..');
const SITE = path.join(ROOT, 'site');
const DATA = path.join(SITE, '_data');
const LEGACY = 'ee864532555238e0c644';
const BASE = path.join(DATA, LEGACY);
const BUNDLE = path.join(SITE, 'assets', fs.readdirSync(path.join(SITE, 'assets')).find((f) => /^jogo-comum-.*\.js$/.test(f)));
const sha256 = (b) => crypto.createHash('sha256').update(b).digest('hex');
const H20 = (h) => h.slice(0, 20);

const js = fs.readFileSync(BUNDLE, 'utf8');
const dtBody = js.match(/Dt=\{([^}]*)\}/)[1];
const dt = {};
for (const m of dtBody.matchAll(/[`"]([^`"]+)[`"]:\s*`([0-9a-f]{64})`/g)) dt[m[1]] = m[2];

const readCat = (key) => {
  const h = dt[key];
  if (!h) return null;
  const p = path.join(DATA, H20(h), 'catalog', `${key}.json`);
  return fs.existsSync(p) ? JSON.parse(fs.readFileSync(p, 'utf8')) : null;
};
const srcPath = (key, rel, shortHash) => path.join(DATA, shortHash, key, rel);

const link = (from, to) => {
  if (!fs.existsSync(from)) return false;
  if (fs.existsSync(to)) {
    try {
      const a = fs.statSync(from), b = fs.statSync(to);
      if (a.ino === b.ino && a.size === b.size) return false;
    } catch {}
    fs.rmSync(to, { force: true });
  }
  fs.mkdirSync(path.dirname(to), { recursive: true });
  try { fs.linkSync(from, to); } catch { fs.copyFileSync(from, to); }
  return true;
};

// 站點清單：從 Dt 找 research/<site>/regions/<site>
const sites = Object.keys(dt)
  .filter((k) => /^research\/[a-z0-9-]+\/regions\/[a-z0-9-]+$/.test(k))
  .map((k) => k.split('/')[1])
  .filter((s, i, a) => a.indexOf(s) === i && s !== 'sc' && s !== 'sintetico');

console.log(`站點 ${sites.length} 個：${sites.join(', ')}`);

const manifestPath = path.join(BASE, 'manifest.json');
const man = JSON.parse(fs.readFileSync(manifestPath, 'utf8'));
const keepSc = (man.regions || []).filter((r) => r.regional?.regionId === 'santa-catarina');

// 舊的 15 站條目（若存在）當作名稱來源
const oldSites = new Map((man.regions || []).filter((r) => r.regional && r.regional.regionId !== 'santa-catarina').map((r) => [r.regional.regionId, r]));

let totalLinked = 0;
const siteEntries = [];

for (const site of sites) {
  const top = `research/${site}`;
  const topCat = readCat(top);
  if (!topCat) { console.log(`[SKIP] ${site}: 無 ${top} catalog`); continue; }
  const gameShort = topCat.files['game.json'];
  const gameFrom = srcPath(top, 'game.json', gameShort);
  const gameBuf = fs.readFileSync(gameFrom);
  const game = JSON.parse(gameBuf.toString('utf8'));
  const regionKey = game.map.assets.region;

  // 1) 區域檔案（略過 world/ar）
  const regCat = readCat(regionKey);
  let n = 0;
  if (regCat) {
    for (const [rel, sh] of Object.entries(regCat.files)) {
      if (rel.startsWith('world/ar/')) continue;
      const from = srcPath(regionKey, rel, sh);
      const to = path.join(BASE, regionKey, rel);
      if (link(from, to)) n++;
    }
  }

  // 2) top-level 檔案
  for (const rel of ['game.json', 'visual.json', 'accepted.json', 'map-descriptors.json']) {
    const sh = topCat.files[rel];
    if (!sh) continue;
    const from = srcPath(top, rel, sh);
    const to = path.join(BASE, top, rel);
    if (link(from, to)) n++;
  }

  // 3) day package.json（tiles 由 Mt 轉到共用 bucket，不在這裡）
  const dayKeys = Object.keys(dt).filter((k) => k.startsWith(`research/${site}/days/`));
  for (const dk of dayKeys) {
    const dc = readCat(dk);
    const sh = dc?.files?.['package.json'];
    if (!sh) continue;
    const from = srcPath(dk, 'package.json', sh);
    const to = path.join(BASE, dk, 'package.json');
    if (link(from, to)) n++;
  }

  totalLinked += n;

  const visShort = topCat.files['visual.json'];
  const visBuf = visShort ? fs.readFileSync(srcPath(top, 'visual.json', visShort)) : null;
  const old = oldSites.get(site);
  siteEntries.push({
    id: old?.id ?? `${site}-rampa`,
    name: old?.name ?? game.map?.name ?? site,
    path: top,
    regional: {
      regionId: site,
      terrainSha256: game.contact.terrainSha256,
      deployment: { path: `${top}/game.json`, bytes: gameBuf.length, sha256: sha256(gameBuf) },
      visual: visBuf ? { path: `${top}/visual.json`, bytes: visBuf.length, sha256: sha256(visBuf) } : undefined,
    },
  });
  console.log(`${site.padEnd(12)} 連結 ${String(n).padStart(3)} 檔  terrain=${game.contact.terrainSha256.slice(0, 12)}  game=${H20(sha256(gameBuf))}`);
}

// 3b) 賽嘉（santa-catarina）也同步進預設 bucket，讓賽嘉飛行的重播也能載入
let scEntry = null;
{
  const scTop = 'research/sc';
  const scCat = readCat(scTop);
  if (scCat) {
    const gShort = scCat.files['game.json'];
    const gBuf = fs.readFileSync(srcPath(scTop, 'game.json', gShort));
    const game = JSON.parse(gBuf.toString('utf8'));
    const regionKey = game.map.assets.region; // research/sc/regions/queimado
    let n = 0;
    const regCat = readCat(regionKey);
    if (regCat) {
      for (const [rel, sh] of Object.entries(regCat.files)) {
        if (rel.startsWith('world/ar/')) continue;
        if (link(srcPath(regionKey, rel, sh), path.join(BASE, regionKey, rel))) n++;
      }
    }
    for (const rel of ['game.json', 'visual.json', 'accepted.json', 'map-descriptors.json']) {
      const sh = scCat.files[rel];
      if (sh && link(srcPath(scTop, rel, sh), path.join(BASE, scTop, rel))) n++;
    }
    for (const dk of Object.keys(dt).filter((k) => k.startsWith('research/sc/days/'))) {
      const dc = readCat(dk);
      const sh = dc?.files?.['package.json'];
      if (sh && link(srcPath(dk, 'package.json', sh), path.join(BASE, dk, 'package.json'))) n++;
    }
    const visBuf = fs.readFileSync(srcPath(scTop, 'visual.json', scCat.files['visual.json']));
    scEntry = {
      regionId: 'santa-catarina',
      terrainSha256: game.contact.terrainSha256,
      deployment: { path: `${scTop}/game.json`, bytes: gBuf.length, sha256: sha256(gBuf) },
      visual: { path: `${scTop}/visual.json`, bytes: visBuf.length, sha256: sha256(visBuf) },
      path: regionKey,
    };
    totalLinked += n;
    console.log(`SC(santa-catarina) 連結 ${String(n).padStart(3)} 檔  terrain=${game.contact.terrainSha256.slice(0, 12)}`);
  }
}

// 4) 寫回 manifest.json（SC 4 筆 + 15 站）
const scEntries = keepSc.map((r) => (scEntry ? { ...r, path: scEntry.path, regional: { regionId: scEntry.regionId, terrainSha256: scEntry.terrainSha256, deployment: scEntry.deployment, visual: scEntry.visual } } : r));
const nextMan = { ...man, regions: [...scEntries, ...siteEntries] };fs.writeFileSync(manifestPath, JSON.stringify(nextMan));
console.log(`\nmanifest.json regions: ${keepSc.length} SC + ${siteEntries.length} 站 = ${nextMan.regions.length}`);

// 4b) 重播頁（jogo-comum 的 Ft/Pt）會用 base.json 把 manifest.json 指到另一個 bucket，
//     所以那份 manifest 也要一起寫（否則重播看到的是舊的 regions，新站點會顯示「尚未支援」）。
{
  const baseCat = readCat('base');
  const baseBucket = baseCat?.files?.['manifest.json'];
  if (baseBucket && baseBucket !== LEGACY) {
    const altPath = path.join(DATA, baseBucket, 'manifest.json');
    if (fs.existsSync(altPath)) {
      const alt = JSON.parse(fs.readFileSync(altPath, 'utf8'));
      const merged = { ...alt, regions: nextMan.regions, regionalTests: alt.regionalTests ?? nextMan.regionalTests };
      fs.writeFileSync(altPath, JSON.stringify(merged));
      console.log(`base.json manifest (${baseBucket}) regions: ${merged.regions.length}`);
    } else console.log(`[WARN] base.json manifest bucket ${baseBucket} 不存在`);
  } else console.log('base.json 沒有指向其他 manifest bucket');
}

// 5) 更新 replay bundle 裡注入的 __DEP 表（否則 zn() 會用舊雜湊蓋掉 manifest 的條目）
const replayFile = path.join(SITE, 'assets', fs.readdirSync(path.join(SITE, 'assets')).find((f) => /^replay-.*\.js$/.test(f)));
let rb = fs.readFileSync(replayFile, 'utf8');
const depStart = rb.indexOf('var __DEP=');
let depEnd = rb.indexOf(';\n', depStart);
  if (depEnd < 0) depEnd = rb.indexOf(';\r\n', depStart);
if (depStart < 0 || depEnd < 0) { console.log('[WARN] 找不到 __DEP 表，略過'); }
else {
  const dep = JSON.parse(rb.slice(depStart + 'var __DEP='.length, depEnd));
  let depChanged = 0;
  if (scEntry) {
    const next = { deployment: scEntry.deployment, visual: scEntry.visual };
    if (JSON.stringify(dep['santa-catarina']) !== JSON.stringify(next)) depChanged++;
    dep['santa-catarina'] = next;
  }
  for (const e of siteEntries) {
    const prev = dep[e.regional.regionId];
    const next = { deployment: e.regional.deployment, visual: e.regional.visual };
    if (JSON.stringify(prev) !== JSON.stringify(next)) depChanged++;
    dep[e.regional.regionId] = next;
  }
  rb = rb.slice(0, depStart) + 'var __DEP=' + JSON.stringify(dep) + rb.slice(depEnd);
  fs.writeFileSync(replayFile, rb, 'utf8');
  console.log(`__DEP 更新 ${depChanged} 筆（${Object.keys(dep).length} 筆）`);
}
console.log(`合計連結/更新 ${totalLinked} 檔`);
