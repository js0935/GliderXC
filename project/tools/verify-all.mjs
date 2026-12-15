// verify-all.mjs — 全鏈驗證：Dt → catalog（SHA-256）→ 每個檔案（存在＋SHA-256）
// 另檢查每個地圖的 game.json 路徑可解析、Vp 條目與 catalogSHA256 一致
import fs from 'node:fs';
import crypto from 'node:crypto';
import path from 'node:path';

const ROOT = path.resolve(import.meta.dirname, '..', '..');
const SITE = path.join(ROOT, 'site');
const DATA = `${SITE}/_data`;
const sha256 = b => crypto.createHash('sha256').update(b).digest('hex');
const H20 = h => h.slice(0, 20);
const EXCLUDE_DAYS = ['2024-10-31', '2024-10-13', '2024-04-06', '2022-09-24', '2021-10-25'];

const js = fs.readFileSync(`${SITE}/assets/jogo-comum-j7IBJ6-F.js`, 'utf8');
const ab = fs.readFileSync(`${SITE}/assets/abertura-A0GX5AKb.js`, 'utf8');
const dt = {};
for (const pair of js.match(/Dt=\{([^}]*)\}/)[1].split(',')) {
  const m = pair.match(/^[`"]([^`"]+)[`"]:\s*[`"]([0-9a-f]{64})[`"]$/);
  if (m) dt[m[1]] = m[2];
}

let err = 0, warn = 0, files = 0, bytes = 0;
const skip = new Set();
for (const [bucket, hash] of Object.entries(dt)) {
  const day = bucket.match(/\/days\/(\d{4}-\d{2}-\d{2})$/);
  if (day && EXCLUDE_DAYS.includes(day[1])) { skip.add(bucket); continue; }
  const catPath = `${DATA}/${H20(hash)}/catalog/${bucket}.json`;
  if (!fs.existsSync(catPath)) { console.log(`✗ catalog 不存在 ${bucket}`); err++; continue; }
  const raw = fs.readFileSync(catPath);
  if (sha256(raw) !== hash) { console.log(`✗ catalog hash 不符 ${bucket}`); err++; continue; }
  const cat = JSON.parse(raw.toString('utf8'));
  let miss = 0, bad = 0, b = 0;
  for (const [logical, h] of Object.entries(cat.files || {})) {
    const f = `${DATA}/${h}/${bucket}/${logical}`;
    if (!fs.existsSync(f)) { if (miss < 3) console.log(`  ✗ 缺檔 ${bucket}/${logical}`); miss++; continue; }
    const buf = fs.readFileSync(f);
    b += buf.length;
    if (sha256(buf).slice(0, 20) !== h) { if (bad < 3) console.log(`  ✗ 內容 hash 不符 ${bucket}/${logical}`); bad++; }
  }
  files += Object.keys(cat.files || {}).length; bytes += b;
  if (miss || bad) { console.log(`✗ ${bucket}: 缺 ${miss}、壞 ${bad}`); err++; }
  else console.log(`✓ ${bucket.padEnd(44)} ${String(Object.keys(cat.files || {}).length).padStart(4)} 檔 ${(b / 1e6).toFixed(1)} MB`);
}
console.log(`\n排除（APK 精簡）: ${[...skip].length} 個日期 bucket`);

// 地圖條目檢查
console.log('\n--- 地圖 ---');
const maps = [...ab.matchAll(/"([a-z0-9-]+)\.json":\{\.\.\.Fp([\s\S]*?)launches:\[([\s\S]*?)\]\}/g)];
for (const m of maps) {
  const id = m[1];
  const path = (m[2].match(/research:\{path:`([^`]+)`/) || [])[1] || (m[2].includes("research:{...Fp.research") ? "research/sc" : undefined);
  const cat = (m[2].match(/catalogSHA256:`([0-9a-f]{64})`/) || [])[1];
  const name = (m[2].match(/name:`([^`]+)`/) || [])[1];
  const ext = (m[2].match(/extentM:\{west:(-?\d+),east:(-?\d+),south:(-?\d+),north:(-?\d+)\}/) || []);
  const launchAlt = (m[3].match(/altitudeM:(\d+)/) || [])[1];
  const ok = cat && dt[path] === cat;
  const w = ext.length ? (+ext[2] - +ext[1]) : 0, h = ext.length ? (+ext[4] - +ext[3]) : 0;
  const tileOk = w % 7200 === 0 && h % 7200 === 0;
  console.log(`${ok ? '✓' : '✗'} ${id.padEnd(12)} ${(name || '?').padEnd(10)} path=${path} 起飛 ${launchAlt}m extent ${w}×${h}m ${tileOk ? '(整數瓦片)' : '(✗ 非整數瓦片)'}`);
  if (!ok) { console.log(`   Dt[${path}] = ${dt[path]} vs Vp ${cat}`); err++; }
  if (!tileOk) err++;
}

console.log(`\n合計 ${files} 檔 ${(bytes / 1e9).toFixed(3)} GB，錯誤 ${err}`);
process.exit(err ? 1 : 0);
