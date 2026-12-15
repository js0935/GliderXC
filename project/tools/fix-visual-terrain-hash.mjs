// fix-visual-terrain-hash.mjs — 把站點 visual.json 的 terrainSha256 對齊目前的 contact/fine 雜湊
//
// 背景：gen-site-fino 把 game.contact.terrainSha256 換成 fino.json 的雜湊，
// 但 visual.json（與 map-descriptors.json）還留著舊的 terrainSha256，
// 重播頁的 Ej() 檢查（visual.terrainSha256 === contact.terrainSha256 === contact.fine.sha256）
// 就會丟「Visual regional diverge do contato original; original conservado.」
//
// 本工具逐站：
//   1) visual.json.terrainSha256 ← game.contact.terrainSha256
//   2) map-descriptors.json 的 regional.terrainSha256 / deployment / visual 同步
//   3) 重建 research/<site> 的 top catalog（4 檔）→ 更新 Dt
//   4) 更新 abertura 的 research 區塊（catalogSHA256 / filesSHA256 / files）
//   5) 更新兩個 manifest 的 regionalTests 條目與 regions 條目
//
// 用法： node project/tools/fix-visual-terrain-hash.mjs
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';

const ROOT = path.resolve(import.meta.dirname, '..', '..');
const SITE = path.join(ROOT, 'site');
const DATA = path.join(SITE, '_data');
const ASSETS = path.join(SITE, 'assets');
const JS = path.join(ASSETS, 'jogo-comum-jEr9RU_W.js');
const AB = path.join(ASSETS, 'abertura-A0GX5AKb.js');
const sha256 = (b) => crypto.createHash('sha256').update(b).digest('hex');
const H20 = (h) => h.slice(0, 20);

let js = fs.readFileSync(JS, 'utf8');
let ab = fs.readFileSync(AB, 'utf8');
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
const put = (key, rel, buf) => {
  const h = sha256(buf);
  const dst = path.join(DATA, H20(h), key, rel);
  fs.mkdirSync(path.dirname(dst), { recursive: true });
  fs.writeFileSync(dst, buf);
  return { h, bytes: buf.length };
};

const siteSet = new Set();
for (const m of dtBody().matchAll(/[`"](research\/([a-z0-9-]+)\/regions\/([a-z0-9-]+))[`"]\s*:/g)) {
  if (m[2] === m[3] && m[2] !== 'sc' && m[2] !== 'sintetico') siteSet.add(m[2]);
}
const sites = [...siteSet];

console.log(`站點 ${sites.length} 個`);

const updated = []; // {site, topHash, files, filesSHA256}

for (const site of sites) {
  const top = `research/${site}`;
  const oldTopHash = dtOf(top);
  const topCat = JSON.parse(fs.readFileSync(path.join(DATA, H20(oldTopHash), 'catalog', `${top}.json`), 'utf8'));

  const gameBuf = fs.readFileSync(path.join(DATA, topCat.files['game.json'], top, 'game.json'));
  const game = JSON.parse(gameBuf.toString('utf8'));
  const terrain = game.contact.terrainSha256;

  const visPath = path.join(DATA, topCat.files['visual.json'], top, 'visual.json');
  const vis = JSON.parse(fs.readFileSync(visPath, 'utf8'));
  let visOut;
  if (vis.terrainSha256 !== terrain) {
    vis.terrainSha256 = terrain;
    const visBuf = Buffer.from(JSON.stringify(vis));
    visOut = put(top, 'visual.json', visBuf);
  } else {
    const visBuf = fs.readFileSync(visPath);
    visOut = { h: sha256(visBuf), bytes: visBuf.length };
  }

  // map-descriptors.json
  const mdPath = path.join(DATA, topCat.files['map-descriptors.json'], top, 'map-descriptors.json');
  const md = JSON.parse(fs.readFileSync(mdPath, 'utf8'));
  for (const d of md) {
    if (!d.regional) continue;
    d.regional.terrainSha256 = terrain;
    d.regional.deployment = { path: `${top}/game.json`, bytes: gameBuf.length, sha256: sha256(gameBuf) };
    d.regional.visual = { path: `${top}/visual.json`, bytes: visOut.bytes, sha256: visOut.h };
  }
  const mdOut = put(top, 'map-descriptors.json', Buffer.from(JSON.stringify(md)));

  // top catalog（4 檔）
  const topFiles = {
    'game.json': topCat.files['game.json'],
    'accepted.json': topCat.files['accepted.json'],
    'visual.json': H20(visOut.h),
    'map-descriptors.json': H20(mdOut.h),
  };
  const catBuf = Buffer.from(JSON.stringify({ format: 1, files: topFiles }));
  const newTopHash = sha256(catBuf);
  const catDst = path.join(DATA, H20(newTopHash), 'catalog', `${top}.json`);
  fs.mkdirSync(path.dirname(catDst), { recursive: true });
  fs.writeFileSync(catDst, catBuf);
  setDt(top, newTopHash);

  // files 清單（4 top + day package.json）
  const files = {};
  for (const [name, short] of Object.entries(topFiles)) {
    const buf = fs.readFileSync(path.join(DATA, short, top, name));
    files[`${top}/${name}`] = { bytes: buf.length, sha256: sha256(buf) };
  }
  for (const p of game.packages) files[p.file.path] = { bytes: p.file.bytes, sha256: p.file.sha256 };
  const filesSHA256 = sha256(Buffer.from(JSON.stringify(files)));

  updated.push({ site, top, oldTopHash, topHash: newTopHash, files, filesCount: Object.keys(files).length, filesSHA256, terrain, deployment: { path: `${top}/game.json`, bytes: gameBuf.length, sha256: sha256(gameBuf) }, visual: { path: `${top}/visual.json`, bytes: visOut.bytes, sha256: visOut.h } });
  console.log(`${site.padEnd(12)} visual=${H20(visOut.h)} md=${H20(mdOut.h)} top=${H20(newTopHash)} (was ${H20(oldTopHash)})`);
}

// abertura
const B = '\x60';
let abChanged = 0;
for (const b of updated) {
  const rx = new RegExp(
    `(research:\\{path:${B}${b.top}${B},legacyParam:${B}pesquisa-${b.site}${B},catalogSHA256:${B})[0-9a-f]{64}` +
    `(${B},filesSHA256:${B})[0-9a-f]{64}(${B},files:)\\d+(\\})`
  );
  if (!rx.test(ab)) { console.log(`[WARN] abertura ${b.site}`); continue; }
  ab = ab.replace(rx, `$1${b.topHash}$2${b.filesSHA256}$3${b.filesCount}$4`);
  abChanged++;
}
fs.writeFileSync(AB, ab, 'utf8');
console.log(`abertura 更新 ${abChanged}`);

// manifests（regionalTests + regions）
const byOld = new Map(updated.map((b) => [b.oldTopHash, b]));
let manChanged = 0;
for (const dir of fs.readdirSync(DATA, { withFileTypes: true })) {
  if (!dir.isDirectory()) continue;
  const mp = path.join(DATA, dir.name, 'manifest.json');
  if (!fs.existsSync(mp)) continue;
  let man;
  try { man = JSON.parse(fs.readFileSync(mp, 'utf8')); } catch { continue; }
  let touched = false;

  if (man.regionalTests) {
    const arr = Array.isArray(man.regionalTests) ? man.regionalTests : [man.regionalTests];
    const next = arr.map((e) => {
      const b = e && byOld.get(e.catalogSHA256);
      if (!b) return e;
      touched = true;
      return { version: 1, mode: 'research', catalogSHA256: b.topHash, files: b.files, filesSHA256: b.filesSHA256 };
    });
    man.regionalTests = Array.isArray(man.regionalTests) ? next : next[0];
  }

  if (Array.isArray(man.regions)) {
    for (const r of man.regions) {
      if (!r.regional) continue;
      const b = updated.find((x) => x.site === r.regional.regionId);
      if (!b) continue;
      r.regional.terrainSha256 = b.terrain;
      r.regional.deployment = b.deployment;
      r.regional.visual = b.visual;
      touched = true;
    }
  }

  if (touched) { fs.writeFileSync(mp, JSON.stringify(man)); manChanged++; console.log(`manifest 更新: ${dir.name}`); }
}
console.log(`manifest 更新 ${manChanged}`);

fs.writeFileSync(JS, js, 'utf8');
console.log('已寫回 jogo-comum / abertura');
