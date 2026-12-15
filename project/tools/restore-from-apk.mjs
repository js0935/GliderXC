// restore-from-apk.mjs — 從上一個可用的 APK 取回原始 chunk（回到可用狀態）
import fs from 'node:fs';
import { execFileSync } from 'node:child_process';
const APK = 'D:/GliderXC/build/dist/GliderXC-offline-debug.apk';
const DEST = 'D:/GliderXC/site/assets';
const FILES = [
  'abertura-By0yitNT.js',
  'jogo-comum-HB_RT7uI.js',
  'jogo-menu-WZlzL_YG.js',
  'air-worker-DziDIOvm.js',
  'house-build-worker-Chcbw6J0.js',
  'map-paint-worker-B7BKjKB5.js',
  'training-prepare-worker-1Hqtrd94.js'
];
const tmp = `${process.env.TEMP}/apk-extract`;
fs.mkdirSync(tmp, { recursive: true });
for (const f of FILES) {
  const entry = `assets/site/assets/${f}`;
  try {
    execFileSync('powershell', ['-NoProfile', '-Command',
      `Add-Type -AssemblyName System.IO.Compression.FileSystem; ` +
      `$z=[System.IO.Compression.ZipFile]::OpenRead('${APK}'); ` +
      `$e=$z.Entries | Where-Object { $_.FullName -eq '${entry}' }; ` +
      `if($e){ [System.IO.Compression.ZipFileExtensions]::ExtractToFile($e,'${tmp}/${f}',$true); 'ok' } else { 'miss' }; ` +
      `$z.Dispose()`], { stdio: 'pipe' });
    const out = `${tmp}/${f}`;
    if (fs.existsSync(out)) {
      fs.copyFileSync(out, `${DEST}/${f}`);
      console.log(`還原 ${f} (${fs.statSync(out).size} B)`);
    } else console.log(`APK 內沒有 ${f}`);
  } catch (e) { console.log(`${f} 失敗: ${e.message.slice(0, 80)}`); }
}
