// fix-base-manifest.mjs — base bucket 裡的 manifest.json 才是引擎真正讀的那份
// zk('manifest.json') 會經由 At() 映射到 bucket `base`，再從 Dt 取 hash；所以資料根目錄那份是給人看的。
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
const ROOT = path.resolve(import.meta.dirname, '..', '..');
const SITE = path.join(ROOT, 'site');
const DATA = `${SITE}/_data`;
const BUNDLE = `${SITE}/assets/jogo-comum-j7IBJ6-F.js`;
const sha256 = b => crypto.createHash('sha256').update(b).digest('hex');
const H20 = h => h.slice(0, 20);

let js = fs.readFileSync(BUNDLE, 'utf8');
const dtBody = () => js.match(/Dt=\{([^}]*)\}/)[1];
const dtOf = k => {
  const m = dtBody().match(new RegExp('[`"]' + k.replace(/\//g, '\\/') + '[`"]:`([0-9a-f]{64})`'));
  return m ? m[1] : null;
};
const cat = JSON.parse(fs.readFileSync(`${DATA}/${H20(dtOf('base'))}/catalog/base.json`, 'utf8')).files;
const curMan = JSON.parse(fs.readFileSync(`${DATA}/${cat['manifest.json']}/manifest.json`, 'utf8'));
console.log('base 內 manifest.region:', JSON.stringify(curMan.region));

curMan.region = { id: 'queimado', name: '賽嘉飛行場', path: 'research/sintetico/regions/queimado' };
if (Array.isArray(curMan.regions)) {
  const hit = curMan.regions.find(r => r.id === 'queimado');
  if (hit) { hit.path = 'research/sintetico/regions/queimado'; hit.name = '賽嘉飛行場'; }
}
const buf = Buffer.from(JSON.stringify(curMan));
const h = sha256(buf);
const dir = `${DATA}/${H20(h)}`;   // base bucket 沒有 bucket 子目錄
fs.mkdirSync(path.dirname(`${dir}/manifest.json`), { recursive: true });
fs.writeFileSync(`${dir}/manifest.json`, buf);
console.log('新 manifest →', H20(h), buf.length, 'B');

const files = { ...cat, 'manifest.json': H20(h) };
const catBuf = Buffer.from(JSON.stringify({ format: 1, files }));
const nh = sha256(catBuf);
const cdir = `${DATA}/${H20(nh)}/catalog/base`;
fs.mkdirSync(cdir, { recursive: true });
fs.writeFileSync(`${cdir}.json`, catBuf);
js = js.replace(/([`"]base[`"]:\s*[`"])[0-9a-f]{64}(`)/, `$1${nh}$2`);
fs.writeFileSync(BUNDLE, js, 'utf8');
console.log('base catalog →', H20(nh));
