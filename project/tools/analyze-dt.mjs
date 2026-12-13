// analyze-dt.mjs — 從 bundle 的 Dt 反推實際需要的檔案集合，並統計大小
import fs from 'node:fs';
import path from 'node:path';

const ROOT = path.resolve(import.meta.dirname, '..', '..');
const SITE = path.join(ROOT, 'site');
const BUNDLE = `${SITE}/assets/jogo-comum-CwYuAyj0.js`;
const EXCLUDE_DAYS = ['2024-10-31', '2024-10-13', '2024-04-06', '2022-09-24', '2021-10-25'];

const js = fs.readFileSync(BUNDLE, 'utf8');
// Dt={ `bucket`:`hash`, ... }
const m = js.match(/Dt=\{([^}]*)\}/);
if (!m) { console.error('找不到 Dt'); process.exit(1); }
const entries = {};
for (const pair of m[1].split(',')) {
  const mm = pair.match(/^[`"]([^`"]+)[`"]:\s*[`"]([0-9a-f]{64})[`"]$/);
  if (mm) entries[mm[1]] = mm[2];
}
console.log(`Dt 條目數: ${Object.keys(entries).length}`);

const buckets = {};
for (const [k, v] of Object.entries(entries)) {
  const dayMatch = k.match(/\/days\/(\d{4}-\d{2}-\d{2})$/);
  const excluded = dayMatch && EXCLUDE_DAYS.includes(dayMatch[1]);
  buckets[k] = { hash: v, excluded: !!excluded };
}

let total = 0, files = 0;
const byBucket = [];
for (const [k, b] of Object.entries(buckets)) {
  if (b.excluded) { byBucket.push({ k, size: 0, n: 0, excluded: true }); continue; }
  const p = `${SITE}/_data/${b.hash.slice(0, 20)}/catalog/${k}.json`;
  if (!fs.existsSync(p)) { byBucket.push({ k, size: -1, n: 0, missingCatalog: true }); continue; }
  const cat = JSON.parse(fs.readFileSync(p, 'utf8'));
  let size = 0, n = 0;
  for (const [logical, h] of Object.entries(cat.files || {})) {
    const f = `${SITE}/_data/${h}/${k}/${logical}`;
    if (!fs.existsSync(f)) continue;
    size += fs.statSync(f).size; n++;
  }
  total += size; files += n;
  byBucket.push({ k, size, n });
}
byBucket.sort((a, b) => b.size - a.size);
console.log('--- 各 bucket（扣除排除日）---');
for (const b of byBucket) {
  if (b.missingCatalog) { console.log(`  ${b.k}  ❌ catalog 不存在`); continue; }
  if (b.excluded) { console.log(`  ${b.k}  (排除)`); continue; }
  console.log(`  ${b.k.padEnd(46)} ${(b.size / 1e9).toFixed(3)} GB  ${b.n} 檔`);
}
console.log(`--- 合計 ${(total / 1e9).toFixed(3)} GB / ${files} 檔 ---`);
