// add-base-bucket.mjs — 把 legacy `base` bucket 重新加回 Dt（引擎用 base 解析 days/、models/ 等相對路徑）
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
const ROOT = path.resolve(import.meta.dirname, '..', '..');
const SITE = path.join(ROOT, 'site');
const DATA = `${SITE}/_data`;
const BUNDLE = `${SITE}/assets/jogo-comum-Gy6qNQcZ.js`;
const sha256 = b => crypto.createHash('sha256').update(b).digest('hex');
const H20 = h => h.slice(0, 20);

const catPath = `${DATA}/8966eba539263101de4f/catalog/base.json`;
const old = JSON.parse(fs.readFileSync(catPath, 'utf8'));
console.log('base 舊條目:', Object.keys(old.files).length);
console.log(Object.keys(old.files).slice(0, 12).join('\n'));

// 用實際磁碟內容重算雜湊
const files = {};
let bytes = 0, missing = [];
for (const [logical] of Object.entries(old.files)) {
  let src = null;
  for (const d of fs.readdirSync(DATA)) {
    const p = path.join(DATA, d, logical);   // base bucket 沒有 bucket 子目錄
    if (fs.existsSync(p)) { src = p; break; }
  }
  if (!src) { missing.push(logical); continue; }
  const buf = fs.readFileSync(src);
  const h = sha256(buf);
  const dst = `${DATA}/${H20(h)}/${logical}`;
  if (dst !== src) { fs.mkdirSync(path.dirname(dst), { recursive: true }); if (!fs.existsSync(dst)) fs.copyFileSync(src, dst); }
  files[logical] = H20(h);
  bytes += buf.length;
}
console.log(`可解析 ${Object.keys(files).length} 檔 ${(bytes / 1e6).toFixed(1)} MB，缺 ${missing.length}`);
if (missing.length) console.log('缺:', missing.slice(0, 10).join(', '));

const buf = Buffer.from(JSON.stringify({ format: 1, files }));
const nh = sha256(buf);
const dir = `${DATA}/${H20(nh)}/catalog/base`;
fs.mkdirSync(dir, { recursive: true });
fs.writeFileSync(`${dir}.json`, buf);

let js = fs.readFileSync(BUNDLE, 'utf8');
const body = js.match(/Dt=\{([^}]*)\}/)[1];
if (/[`"]base[`"]:/.test(body)) js = js.replace(/([`"]base[`"]:\s*[`"])[0-9a-f]{64}(`)/, `$1${nh}$2`);
else js = js.replace(/Dt=\{([^}]*)\}/, () => `Dt={${body},${JSON.stringify('base')}:\`${nh}\`}`);
fs.writeFileSync(BUNDLE, js, 'utf8');
console.log(`base → ${H20(nh)}，已加入 Dt`);
