// fix-dt20.mjs — 原始 bundle 的 Dt 值只有 20 碼；用 catalog 實際內容的前 20 碼修正
import fs from 'node:fs';
import crypto from 'node:crypto';
const BUNDLE = 'D:/GliderXC/site/assets/jogo-comum-jEr9RU_W.js';
const DATA = 'D:/GliderXC/site/_data';
const sha256 = b => crypto.createHash('sha256').update(b).digest('hex');
const [bucket, dir20] = process.argv.slice(2);
let js = fs.readFileSync(BUNDLE, 'utf8');
const p = `${DATA}/${dir20}/catalog/${bucket}.json`;
if (!fs.existsSync(p)) { console.log('檔案不存在', p); process.exit(1); }
const full = sha256(fs.readFileSync(p));
const key = bucket.replace(/\//g, '\\/');
const re = new RegExp('([`"]' + key + '[`"]:\\s*[`"])([0-9a-f]{20}|[0-9a-f]{64})(`)');
const m = js.match(re);
if (!m) { console.log('Dt 無此鍵'); process.exit(1); }
const val = full;   // Nt() 比對完整 64 碼
js = js.replace(re, `$1${val}$3`);
fs.writeFileSync(BUNDLE, js, 'utf8');
console.log(`Dt ${bucket}: ${m[2]} → ${val}（原長度 ${m[2].length}）`);
