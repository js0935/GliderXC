// fix-sintetico-paths.mjs — sintetico game.json 的路徑全部改指向 research/sintetico
import fs from 'node:fs';
import crypto from 'node:crypto';
import path from 'node:path';
const ROOT = path.resolve(import.meta.dirname, '..', '..');
const SITE = path.join(ROOT, 'site');
const BUNDLE = `${SITE}/assets/jogo-comum-N6X5D4u0.js`;
const sha256 = b => crypto.createHash('sha256').update(b).digest('hex');
const H20 = h => h.slice(0, 20);

// 讀 sintetico 的 game.json（8522607f）
const gPath = `${SITE}/_data/8522607f01611662a58a/research/sintetico/game.json`;
let raw = fs.readFileSync(gPath, 'utf8');
// 全域替換路徑前綴
raw = raw.split('research/sc').join('research/sintetico');
const game = JSON.parse(raw);
const gBuf = Buffer.from(JSON.stringify(game));
const gHash = sha256(gBuf);
const gDir = `${SITE}/_data/${H20(gHash)}/research/sintetico`;
fs.mkdirSync(gDir, { recursive: true });
fs.writeFileSync(`${gDir}/game.json`, gBuf);
console.log(`game.json（新路徑）→ ${H20(gHash)}`);

// 更新 top catalog + Dt
let js = fs.readFileSync(BUNDLE, 'utf8');
const m = js.match(/(?:`|")research\/sintetico(?:`|"):`([0-9a-f]{64})`/);
const topCat = JSON.parse(fs.readFileSync(`${SITE}/_data/${H20(m[1])}/catalog/research/sintetico.json`, 'utf8'));
topCat.files['game.json'] = H20(gHash);
const catBuf = Buffer.from(JSON.stringify(topCat));
const catHash = sha256(catBuf);
const catDir = `${SITE}/_data/${H20(catHash)}/catalog/research/sintetico`;
fs.mkdirSync(catDir, { recursive: true });
fs.writeFileSync(`${catDir}.json`, catBuf);
js = js.replace(/((?:`|")research\/sintetico(?:`|"):`)[0-9a-f]{64}(`)/, `$1${catHash}$2`);
fs.writeFileSync(BUNDLE, js, 'utf8');
console.log(`top catalog → ${H20(catHash)}，Dt 同步`);

// 同步 Vp 的 catalogSHA256
const AB = `${SITE}/assets/abertura-By0yitNT.js`;
let ab = fs.readFileSync(AB, 'utf8');
ab = ab.replace(/catalogSHA256:`[0-9a-f]{64}`,filesSHA256:`[0-9a-f]{64}`,files:4\}/, `catalogSHA256:\`${catHash}\`,filesSHA256:\`${catHash}\`,files:4}`);
fs.writeFileSync(AB, ab, 'utf8');
console.log('Vp catalogSHA256 已同步');
