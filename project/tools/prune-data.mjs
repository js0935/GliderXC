// prune-data.mjs — 從所有 Dt bucket 的 catalog 移除「引擎可自行生成」的重件
// 移除：world/fino（細部網格）、world/visual/source（原始影像）、world/visual/supplement（補丁）、world/pintura（貼圖）
// 保留：world/fisico/relevo（MGR1 物理地形）、world/ar（空氣場）、world/visual/tiles、landcover、overview、distant
import fs from 'node:fs';
import crypto from 'node:crypto';
import path from 'node:path';

const ROOT = path.resolve(import.meta.dirname, '..', '..');
const SITE = path.join(ROOT, 'site');
const BUNDLE = `${SITE}/assets/jogo-comum-Cd-_07wP.js`;
const AB = `${SITE}/assets/abertura-4gjVubLe.js`;
const sha256 = b => crypto.createHash('sha256').update(b).digest('hex');
const H20 = h => h.slice(0, 20);
const DROP = /^world\/(fino|pintura|visual\/source|visual\/supplement)\//;

let js = fs.readFileSync(BUNDLE, 'utf8');
const dtBlock = js.match(/Dt=\{([^}]*)\}/)[1];
const entries = {};
for (const pair of dtBlock.split(',')) {
  const m = pair.match(/^[`"]([^`"]+)[`"]:\s*[`"]([0-9a-f]{64})[`"]$/);
  if (m) entries[m[1]] = m[2];
}

let savedBytes = 0, changedBuckets = 0;
const newHashes = {};
for (const [bucket, oldHash] of Object.entries(entries)) {
  const catPath = `${SITE}/_data/${H20(oldHash)}/catalog/${bucket}.json`;
  if (!fs.existsSync(catPath)) { console.log(`跳過（catalog 不存在）: ${bucket}`); continue; }
  const cat = JSON.parse(fs.readFileSync(catPath, 'utf8'));
  let dropped = 0, bytes = 0;
  for (const k of Object.keys(cat.files || {})) {
    if (!DROP.test(k)) continue;
    const f = `${SITE}/_data/${cat.files[k]}/${bucket}/${k}`;
    if (fs.existsSync(f)) bytes += fs.statSync(f).size;
    delete cat.files[k];
    dropped++;
  }
  if (!dropped) continue;
  const buf = Buffer.from(JSON.stringify(cat));
  const nh = sha256(buf);
  const dir = `${SITE}/_data/${H20(nh)}/catalog/${bucket}`;
  fs.mkdirSync(dir, { recursive: true });
  fs.writeFileSync(`${dir}.json`, buf);
  newHashes[bucket] = nh;
  savedBytes += bytes;
  changedBuckets++;
  console.log(`${bucket}: 移除 ${dropped} 檔 ${(bytes / 1e9).toFixed(3)} GB → ${H20(nh)}`);
}

// 更新 Dt
for (const [bucket, nh] of Object.entries(newHashes)) {
  const re = new RegExp('([`"]' + bucket.replace(/\//g, '\\/') + '[`"]:\\s*[`"])[0-9a-f]{64}(`)');
  if (!re.test(js)) { console.log('Dt 找不到: ' + bucket); continue; }
  js = js.replace(re, `$1${nh}$2`);
}
fs.writeFileSync(BUNDLE, js, 'utf8');

// 更新 Vp 中引用這些 bucket 的 catalogSHA256
let ab = fs.readFileSync(AB, 'utf8');
for (const [bucket, nh] of Object.entries(newHashes)) {
  if (!/^research\/[^/]+$/.test(bucket)) continue;
  const region = bucket.split('/')[1];
  const re = new RegExp('(legacyParam:`pesquisa-' + region + '`[^}]*?catalogSHA256:`)[0-9a-f]{64}(`,filesSHA256:`)[0-9a-f]{64}');
  if (re.test(ab)) { ab = ab.replace(re, `$1${nh}$2${nh}`); console.log(`Vp ${region} catalogSHA256 已同步`); }
}
fs.writeFileSync(AB, ab, 'utf8');

console.log(`--- 共 ${changedBuckets} 個 bucket，節省 ${(savedBytes / 1e9).toFixed(3)} GB ---`);
