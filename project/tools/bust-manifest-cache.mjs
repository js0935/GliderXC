// bust-manifest-cache.mjs — 把資料根目錄（Ot 常數）換成新的 hash 目錄，避開 manifest.json 的快取
import fs from 'node:fs';
import path from 'node:path';
const ROOT = path.resolve(import.meta.dirname, '..', '..');
const SITE = path.join(ROOT, 'site');
const DATA = `${SITE}/_data`;
const BUNDLE = `${SITE}/assets/jogo-comum-Gy6qNQcZ.js`;
const OLD = 'ee864532555238e0c644';
const NEW = '7f3a9c1b2d4e5f607182';

let js = fs.readFileSync(BUNDLE, 'utf8');
if (!js.includes(`/_data/${OLD}/`)) { console.log('找不到舊資料根'); process.exit(1); }
js = js.split(`/_data/${OLD}/`).join(`/_data/${NEW}/`);
fs.writeFileSync(BUNDLE, js, 'utf8');

fs.mkdirSync(`${DATA}/${NEW}`, { recursive: true });
fs.copyFileSync(`${DATA}/${OLD}/manifest.json`, `${DATA}/${NEW}/manifest.json`);
console.log(`manifest.json 複製到 _data/${NEW}/`);
if (fs.existsSync(`${DATA}/${OLD}/regions/queimado/world/overview.bin`)) {
  fs.mkdirSync(`${DATA}/${NEW}/regions/queimado/world`, { recursive: true });
  fs.copyFileSync(`${DATA}/${OLD}/regions/queimado/world/overview.bin`, `${DATA}/${NEW}/regions/queimado/world/overview.bin`);
  console.log('overview.bin 一併複製');
}
console.log(`資料根 ${OLD} → ${NEW}`);
