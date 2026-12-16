// swap-synthetic-height.mjs — 給 sintetico 套件換上合成高度圖
// 1) 產生合成 height.bin（Int16 公寸）→ 寫入新 hash 目錄
// 2) 更新 research/sintetico/regions/queimado 的 bucket catalog（height.bin 指向新 hash）
// 3) 更新 bundle 內 Dt 的 bucket catalog hash
import fs from 'node:fs';
import crypto from 'node:crypto';
import path from 'node:path';

const ROOT = path.resolve(import.meta.dirname, '..', '..');
const SITE = path.join(ROOT, 'site');
const BUNDLE = `${SITE}/assets/jogo-comum-4y-ItrbV.js`;
const PKG = 'research/sintetico';
const BUCKET = `${PKG}/regions/queimado`;
const sha256 = b => crypto.createHash('sha256').update(b).digest('hex');

// ---------- 1) 合成高度圖 ----------
const NX = 1015, NY = 801, BASE = 300, PEAK = 1500;
const buf = Buffer.alloc(NX * NY * 2);
const cx = NX / 2, cy = NY / 2, sx = NX / 4, sy = NY / 4;
for (let y = 0; y < NY; y++) for (let x = 0; x < NX; x++) {
  const dx = (x - cx) / sx, dy = (y - cy) / sy;
  const g = Math.exp(-(dx * dx + dy * dy) * 1.5);
  const h = BASE + (PEAK - BASE) * g + 3 * Math.sin(x / 9) * Math.cos(y / 7);
  buf.writeInt16LE(Math.max(-32768, Math.min(32767, Math.round(h * 10))), (y * NX + x) * 2);
}
const hHash = sha256(buf);
const h20 = hHash.slice(0, 20);
const hDir = `${SITE}/_data/${h20}/${BUCKET}`;
fs.mkdirSync(hDir, { recursive: true });
fs.writeFileSync(`${hDir}/height.bin`, buf);
console.log(`合成 height.bin → _data/${h20}/… (${buf.length} bytes)`);

// ---------- 2) 更新 bucket catalog ----------
const oldCatPath = `${SITE}/_data/47cbb8a26588414fc18d/catalog/${BUCKET}.json`;
const cat = JSON.parse(fs.readFileSync(oldCatPath, 'utf8'));
cat.files['height.bin'] = h20;
const catBytes = Buffer.from(JSON.stringify(cat));
const catHash = sha256(catBytes);
const catDir = `${SITE}/_data/${catHash.slice(0, 20)}/catalog/${BUCKET}`;
fs.mkdirSync(catDir, { recursive: true });
fs.writeFileSync(`${catDir}.json`, catBytes);
console.log(`新 bucket catalog → _data/${catHash.slice(0, 20)}/…`);

// ---------- 3) 更新 Dt ----------
let js = fs.readFileSync(BUNDLE, 'utf8');
const re = new RegExp('(?:`|")' + BUCKET.replace(/\//g, '\\/') + '(?:`|"):`[0-9a-f]{64}`');
if (!re.test(js)) throw new Error('Dt 錨點不符');
js = js.replace(re, m => m.replace(/[0-9a-f]{64}/, catHash));
fs.writeFileSync(BUNDLE, js, 'utf8');
console.log('Dt 已更新');
