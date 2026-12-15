// check-apk.mjs — 檢查 APK 內容：關鍵資產存在、已移除的層不存在、大小合理
import fs from 'node:fs';
import { execFileSync } from 'node:child_process';
const APK = 'D:/GliderXC/build/dist/GliderXC-offline-debug.apk';
const size = fs.statSync(APK).size;
console.log(`APK: ${(size / 1e9).toFixed(2)} GB`);

const out = execFileSync('powershell', ['-NoProfile', '-Command',
  `Add-Type -AssemblyName System.IO.Compression.FileSystem; ` +
  `$z=[System.IO.Compression.ZipFile]::OpenRead('${APK}'); ` +
  `$z.Entries | ForEach-Object { $_.FullName }; $z.Dispose()`], { maxBuffer: 1 << 28 }).toString();
const entries = out.split(/\r?\n/).filter(Boolean);
console.log(`entries: ${entries.length}`);

const must = [
  'assets/site/assets/jogo-comum-N6X5D4u0.js',
  'assets/site/assets/abertura-By0yitNT.js',
  'assets/site/assets/main-1dnvOzos.js',
  'assets/site/assets/zh-Hant-DZj_nn5s.js',
  'assets/site/mini.html'
];
for (const m of must) console.log(`${entries.includes(m) ? '✓' : '✗'} ${m}`);

const shouldNot = [
  'regions/queimado/world/ar/',
  'regions/queimado/world/fino/'
];
for (const p of shouldNot) {
  const n = entries.filter(e => e.includes(p)).length;
  console.log(`${n === 0 ? '✓' : '✗'} 已移除 ${p}（${n} 個）`);
}

const catalogs = entries.filter(e => e.includes('/catalog/')).length;
const data = entries.filter(e => e.includes('/_data/')).length;
console.log(`catalog 檔 ${catalogs}，_data 檔 ${data}`);
