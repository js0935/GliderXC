// sync-manifest-path.mjs — manifest.region 必須等於地圖定義的 assets.region（目前是 regions/queimado）
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
const ROOT = path.resolve(import.meta.dirname, '..', '..');
const SITE = path.join(ROOT, 'site');
const DATA = `${SITE}/_data`;
const BUNDLE = `${SITE}/assets/jogo-comum-Gy6qNQcZ.js`;
const sha256 = b => crypto.createHash('sha256').update(b).digest('hex');
const H20 = h => h.slice(0, 20);

let js = fs.readFileSync(BUNDLE, 'utf8');
const dt = js.match(/Dt=\{([^}]*)\}/)[1];
const dtOf = k => {
  const m = dt.match(new RegExp('[`"]' + k.replace(/\//g, '\\/') + '[`"]:`([0-9a-f]{64})`'));
  return m ? m[1] : null;
};
const cat = JSON.parse(fs.readFileSync(`${DATA}/${H20(dtOf('base'))}/catalog/base.json`, 'utf8')).files;
const p = `${DATA}/${cat['manifest.json']}/manifest.json`;
const man = JSON.parse(fs.readFileSync(p, 'utf8'));
console.log('before:', JSON.stringify(man.region));
man.region = { id: 'queimado', name: '賽嘉飛行場（屏東）', path: 'regions/queimado' };
if (Array.isArray(man.regions)) {
  const hit = man.regions.find(r => r.id === 'queimado');
  if (hit) { hit.path = 'regions/queimado'; hit.name = '賽嘉飛行場（屏東）'; }
}
const buf = Buffer.from(JSON.stringify(man));
const h = sha256(buf);
const dir = `${DATA}/${H20(h)}`;
fs.mkdirSync(dir, { recursive: true });
fs.writeFileSync(`${dir}/manifest.json`, buf);
const files = { ...cat, 'manifest.json': H20(h) };
const catBuf = Buffer.from(JSON.stringify({ format: 1, files }));
const nh = sha256(catBuf);
const cdir = `${DATA}/${H20(nh)}/catalog/base`;
fs.mkdirSync(cdir, { recursive: true });
fs.writeFileSync(`${cdir}.json`, catBuf);
js = js.replace(/([`"]base[`"]:\s*[`"])[0-9a-f]{64}(`)/, `$1${nh}$2`);
fs.writeFileSync(BUNDLE, js, 'utf8');
console.log('after:', JSON.stringify(man.region), '→ base catalog', H20(nh));
