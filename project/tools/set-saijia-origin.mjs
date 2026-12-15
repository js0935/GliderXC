// set-saijia-origin.mjs — 把 sintetico 地區原點/範圍改為賽嘉，並更新套件 region.json
import fs from 'node:fs';
import crypto from 'node:crypto';
import path from 'node:path';

const ROOT = path.resolve(import.meta.dirname, '..', '..');
const SITE = path.join(ROOT, 'site');
const BUNDLE = `${SITE}/assets/jogo-comum-HB_RT7uI.js`;
const AB = `${SITE}/assets/abertura-By0yitNT.js`;
const BUCKET = 'research/sintetico/regions/queimado';
const sha256 = b => crypto.createHash('sha256').update(b).digest('hex');
const H20 = h => h.slice(0, 20);

// ---------- 1) 套件 region.json ----------
let js = fs.readFileSync(BUNDLE, 'utf8');
const m = js.match(new RegExp('(?:`|")' + BUCKET.replace(/\//g, '\\/') + '(?:`|"):`([0-9a-f]{64})`'));
const cat = JSON.parse(fs.readFileSync(`${SITE}/_data/${H20(m[1])}/catalog/${BUCKET}.json`, 'utf8'));
const rHash = cat.files['region.json'];
const rPath = `${SITE}/_data/${H20(rHash)}/${BUCKET}/region.json`;
const region = JSON.parse(fs.readFileSync(rPath, 'utf8'));
region.origin = { lat: 22.785, lon: 120.655 };
region.id = 'sintetico';
region.name = 'Sai Jia, Pingtung (TW)';
const rBuf = Buffer.from(JSON.stringify(region));
const rHashNew = sha256(rBuf);
const rDir = `${SITE}/_data/${H20(rHashNew)}/${BUCKET}`;
fs.mkdirSync(rDir, { recursive: true });
fs.writeFileSync(`${rDir}/region.json`, rBuf);
cat.files['region.json'] = H20(rHashNew);
console.log(`region.json 更新 → ${H20(rHashNew)}`);

// ---------- 2) catalog + Dt ----------
const catBuf = Buffer.from(JSON.stringify(cat));
const catHash = sha256(catBuf);
const catDir = `${SITE}/_data/${H20(catHash)}/catalog/${BUCKET}`;
fs.mkdirSync(catDir, { recursive: true });
fs.writeFileSync(`${catDir}.json`, catBuf);
js = js.replace(new RegExp('((?:`|")' + BUCKET.replace(/\//g, '\\/') + '(?:`|"):`)[0-9a-f]{64}(`)'), `$1${catHash}$2`);
fs.writeFileSync(BUNDLE, js, 'utf8');
console.log(`catalog → ${H20(catHash)}，Dt 同步`);

// ---------- 3) Vp：origin + extentM ----------
let ab = fs.readFileSync(AB, 'utf8');
const oldOrigin = 'Vp={"santa-catarina.json":Fp,"gaviao.json":Ip,"annecy.json":Lp';
if (!ab.includes(oldOrigin)) throw new Error('Vp 錨點不符');
// 在 sintetico 條目中覆寫 origin 與 extentM
const before = ab;
ab = ab.replace(
  /,"sintetico\.json":\{\.\.\.Fp,/,
  ',"sintetico.json":{...Fp,origin:{lat:22.785,lon:120.655},extentM:{west:-12000,east:18450,south:-12000,north:12030},'
);
if (ab === before) console.log('警告：Vp 覆寫未生效');
else console.log('Vp origin/extentM 已改為賽嘉');
fs.writeFileSync(AB, ab, 'utf8');
