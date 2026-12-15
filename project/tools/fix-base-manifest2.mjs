// fix-base-manifest2.mjs — base catalog 的 manifest.json 被 drop-missing 移除了，重建並指向 regions/queimado
import fs from 'node:fs';
import crypto from 'node:crypto';
import path from 'node:path';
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

// 來源：資料根目錄那份（或 ee864532）
let src = `${DATA}/ee864532555238e0c644/manifest.json`;
if (!fs.existsSync(src)) src = `${DATA}/7f3a9c1b2d4e5f607182/manifest.json`;
if (!fs.existsSync(src)) { console.error('找不到 manifest 來源'); process.exit(1); }
const man = JSON.parse(fs.readFileSync(src, 'utf8'));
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
console.log(`manifest → ${H20(h)}（region.path=regions/queimado）；base catalog → ${H20(nh)}`);
