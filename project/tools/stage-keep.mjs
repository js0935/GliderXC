// stage-keep.mjs — 依 stage 內 bundle 的 Dt 決定要保留的 _data 目錄（其餘刪除）
// 用法：node stage-keep.mjs <stageDir> [--dry]
import fs from 'node:fs';
import path from 'node:path';

const STAGE = process.argv[2] || 'D:/GliderXC/build/stage';
const DRY = process.argv.includes('--dry');
const SITE_ROOT = `${STAGE}/site`;
const DATA = `${SITE_ROOT}/_data`;
const EXCLUDE_DAYS = ['2024-10-31', '2024-10-13', '2024-04-06', '2022-09-24', '2021-10-25'];

const bundleName = fs.readdirSync(`${SITE_ROOT}/assets`).find(f => /^jogo-comum-.*\.js$/.test(f));
const js = fs.readFileSync(`${SITE_ROOT}/assets/${bundleName}`, 'utf8');
const entries = {};
for (const pair of js.match(/Dt=\{([^}]*)\}/)[1].split(',')) {
  const m = pair.match(/^[`"]([^`"]+)[`"]:\s*[`"]([0-9a-f]{64})[`"]$/);
  if (m) entries[m[1]] = m[2];
}

const keep = new Set();
let bytes = 0, files = 0, skippedDays = 0;
for (const [bucket, hash] of Object.entries(entries)) {
  const day = bucket.match(/\/days\/(\d{4}-\d{2}-\d{2})$/);
  if (day && EXCLUDE_DAYS.includes(day[1])) { skippedDays++; continue; }
  const catPath = `${DATA}/${hash.slice(0, 20)}/catalog/${bucket}.json`;
  if (!fs.existsSync(catPath)) { console.log(`  ⚠ catalog 缺失 ${bucket}`); continue; }
  keep.add(hash.slice(0, 20));
  const cat = JSON.parse(fs.readFileSync(catPath, 'utf8'));
  for (const h of Object.values(cat.files || {})) keep.add(h);
}

// 舊的區域前綴與 __ajustes 佔位目錄：站點世界檔案會先用這個路徑請求
keep.add('ee864532555238e0c644');
keep.add('d50a00cfe52e26a0b68e');

let removed = 0, removedBytes = 0;
for (const d of fs.readdirSync(DATA)) {
  const full = path.join(DATA, d);
  if (!fs.statSync(full).isDirectory()) continue;
  if (keep.has(d)) {
    for (const f of walk(full)) { bytes += fs.statSync(f).size; files++; }
    continue;
  }
  for (const f of walk(full)) removedBytes += fs.statSync(f).size;
  if (!DRY) fs.rmSync(full, { recursive: true, force: true });
  removed++;
}
function* walk(dir) {
  for (const e of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, e.name);
    if (e.isDirectory()) yield* walk(full); else yield full;
  }
}
console.log(`保留 ${keep.size} 個 hash 目錄 / ${files} 檔 ${(bytes / 1e9).toFixed(3)} GB`);
console.log(`移除 ${removed} 個目錄 ${(removedBytes / 1e9).toFixed(3)} GB（排除 ${skippedDays} 個日期 bucket）`);
