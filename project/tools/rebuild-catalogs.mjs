// rebuild-catalogs.mjs — 從 _data 實際檔案重建每個 Dt bucket 的 catalog
// 目的：精準控制 APK 內含檔案（移除 visual/source、visual/supplement、pintura；移除重複的 sintetico day 套件）
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';

const ROOT = path.resolve(import.meta.dirname, '..', '..');
const SITE = path.join(ROOT, 'site');
const DATA = `${SITE}/_data`;
const BUNDLE = `${SITE}/assets/jogo-comum-CwYuAyj0.js`;
const AB = `${SITE}/assets/abertura-4JUVf9UJ.js`;
const sha256 = b => crypto.createHash('sha256').update(b).digest('hex');
const H20 = h => h.slice(0, 20);

// 要從 catalog 移除的邏輯路徑（引擎不需要 / 過大）
const DROP = /^world\/(visual\/source|visual\/supplement|pintura)\//;
// 頂層 research/<id> bucket 只保留根目錄的 json（accepted/visual/map-descriptors/game），
// 其餘 air/、world/ 等是舊克隆殘留
const ROOT_ONLY = /^research\/[^/]+$/;
// 整個 bucket 移除（內容與 research/sc 的 day 完全相同，改為共用）
const DROP_BUCKETS = new Set(['research/sintetico/days/2026-09-16', 'base']);

let js = fs.readFileSync(BUNDLE, 'utf8');
const dtBlock = js.match(/Dt=\{([^}]*)\}/)[1];
const entries = {};
for (const pair of dtBlock.split(',')) {
  const m = pair.match(/^[`"]([^`"]+)[`"]:\s*[`"]([0-9a-f]{64})[`"]$/);
  if (m) entries[m[1]] = m[2];
}
console.log(`Dt 條目 ${Object.keys(entries).length}`);

// 掃描 _data：bucket -> { logical -> hash }
// 注意：bucket 是巢狀的（research/sc 內含 regions/、days/），子路徑若本身是 bucket 就跳過
const ALL_BUCKETS = new Set(Object.keys(entries));
function scanBucket(bucket) {
  const out = {};
  for (const d of fs.readdirSync(DATA)) {
    const bp = path.join(DATA, d, bucket);
    if (!fs.existsSync(bp)) continue;
    const walk = (dir, rel) => {
      for (const e of fs.readdirSync(dir, { withFileTypes: true })) {
        const full = path.join(dir, e.name);
        const r = rel ? `${rel}/${e.name}` : e.name;
        if (e.isDirectory()) {
          if (e.name === 'catalog') continue;
          if (ALL_BUCKETS.has(`${bucket}/${r}`)) continue;   // 子 bucket，交給它自己
          walk(full, r);
        } else out[r] = d;   // d = 內容 hash 前 20 碼
      }
    };
    walk(bp, '');
  }
  return out;
}

const newDt = {};
let removedBuckets = [];
for (const bucket of Object.keys(entries)) {
  if (DROP_BUCKETS.has(bucket)) { removedBuckets.push(bucket); continue; }
  const files = scanBucket(bucket);
  let dropped = 0, saved = 0;
  const kept = {};
  for (const [logical, h20] of Object.entries(files)) {
    if (DROP.test(logical)) {
      const f = `${DATA}/${h20}/${bucket}/${logical}`;
      if (fs.existsSync(f)) saved += fs.statSync(f).size;
      dropped++; continue;
    }
    if (ROOT_ONLY.test(bucket) && logical.includes('/')) {
      const f = `${DATA}/${h20}/${bucket}/${logical}`;
      if (fs.existsSync(f)) saved += fs.statSync(f).size;
      dropped++; continue;
    }
    kept[logical] = h20;
  }
  const catBuf = Buffer.from(JSON.stringify({ format: 1, files: kept }));
  const catHash = sha256(catBuf);
  const dir = `${DATA}/${H20(catHash)}/catalog/${bucket}`;
  fs.mkdirSync(dir, { recursive: true });
  fs.writeFileSync(`${dir}.json`, catBuf);
  newDt[bucket] = catHash;
  console.log(`${bucket.padEnd(46)} ${Object.keys(kept).length} 檔（移除 ${dropped}, ${(saved / 1e9).toFixed(3)} GB）→ ${H20(catHash)}`);
}
console.log(`移除 bucket: ${removedBuckets.join(', ') || '(無)'}`);

// 重建 Dt 區塊（鍵必須用雙引號——物件字面值不接受 template literal 當鍵）
const body = Object.entries(newDt).map(([k, v]) => `${JSON.stringify(k)}:\`${v}\``).join(',');
js = js.replace(/Dt=\{[^}]*\}/, () => `Dt={${body}}`);
fs.writeFileSync(BUNDLE, js, 'utf8');
console.log('Dt 已重建');

// 同步 Vp 的 catalogSHA256/filesSHA256
let ab = fs.readFileSync(AB, 'utf8');
for (const [bucket, nh] of Object.entries(newDt)) {
  if (!/^research\/[^/]+$/.test(bucket)) continue;
  const region = bucket.split('/')[1];
  const re = new RegExp('(legacyParam:`pesquisa-' + region + '`[^}]*?catalogSHA256:`)[0-9a-f]{64}(`,filesSHA256:`)[0-9a-f]{64}');
  if (re.test(ab)) { ab = ab.replace(re, `$1${nh}$2${nh}`); console.log(`Vp ${region} 已同步 ${H20(nh)}`); }
  else console.log(`Vp ${region} 未找到 legacyParam 條目`);
}
fs.writeFileSync(AB, ab, 'utf8');
fs.writeFileSync(`${SITE}/../project/tools/.dt-snapshot.json`, JSON.stringify(newDt, null, 1));
