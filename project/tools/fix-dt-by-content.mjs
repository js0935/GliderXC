// fix-dt-by-content.mjs — 用 catalog 檔案的實際內容雜湊修正 Dt（避免「de outra publicação」）
import fs from 'node:fs';
import crypto from 'node:crypto';
const BUNDLE = 'D:/GliderXC/site/assets/jogo-comum-cjBvasPn.js';
const DATA = 'D:/GliderXC/site/_data';
const sha256 = b => crypto.createHash('sha256').update(b).digest('hex');
const [bucket, dir20] = process.argv.slice(2);
let js = fs.readFileSync(BUNDLE, 'utf8');
const p = `${DATA}/${dir20}/catalog/${bucket}.json`;
if (!fs.existsSync(p)) { console.log('檔案不存在', p); process.exit(1); }
const h = sha256(fs.readFileSync(p));
const re = new RegExp('([`"]' + bucket.replace(/\//g, '\\/') + '[`"]:\\s*[`"])[0-9a-f]{64}(`)');
if (!re.test(js)) { console.log('Dt 無此鍵'); process.exit(1); }
js = js.replace(re, `$1${h}$2`);
fs.writeFileSync(BUNDLE, js, 'utf8');
console.log(`Dt ${bucket} → ${h.slice(0, 20)}（依實際內容）`);
