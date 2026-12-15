// strip-fine-blocks.mjs — 從 sintetico 的 regions catalog 移除細部塊（fino/fisico/pintura/tiles）
// 讓引擎改為從 height.bin 生成地形視覺
import fs from 'node:fs';
import crypto from 'node:crypto';
import path from 'node:path';

const ROOT = path.resolve(import.meta.dirname, '..', '..');
const SITE = path.join(ROOT, 'site');
const BUNDLE = `${SITE}/assets/jogo-comum-j7IBJ6-F.js`;
const BUCKET = 'research/sintetico/regions/queimado';
const sha256 = b => crypto.createHash('sha256').update(b).digest('hex');

// 目前 bucket catalog（Dt 指向的）
let js = fs.readFileSync(BUNDLE, 'utf8');
const m = js.match(new RegExp('(?:`|")' + BUCKET.replace(/\//g, '\\/') + '(?:`|"):`([0-9a-f]{64})`'));
if (!m) throw new Error('找不到 sintetico bucket hash');
const catHash = m[1];
const catPath = `${SITE}/_data/${catHash.slice(0, 20)}/catalog/${BUCKET}.json`;
const cat = JSON.parse(fs.readFileSync(catPath, 'utf8'));

const DROP = /^world\/(fino|fisico|pintura|tiles)\//;
let dropped = 0;
for (const k of Object.keys(cat.files)) {
  if (DROP.test(k)) { delete cat.files[k]; dropped++; }
}
console.log(`已移除 ${dropped} 個細部塊條目，剩 ${Object.keys(cat.files).length} 個`);

const catBytes = Buffer.from(JSON.stringify(cat));
const newHash = sha256(catBytes);
const dir = `${SITE}/_data/${newHash.slice(0, 20)}/catalog/${BUCKET}`;
fs.mkdirSync(dir, { recursive: true });
fs.writeFileSync(`${dir}.json`, catBytes);
console.log(`新 catalog → _data/${newHash.slice(0, 20)}/…`);

js = js.replace(new RegExp('((?:`|")' + BUCKET.replace(/\//g, '\\/') + '(?:`|"):`)[0-9a-f]{64}(`)'), `$1${newHash}$2`);
fs.writeFileSync(BUNDLE, js, 'utf8');
console.log('Dt 已更新');
