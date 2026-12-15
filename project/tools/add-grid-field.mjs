// add-grid-field.mjs — region.json 需要 grid{x0,y0,tileM}（pm() 用它算 cobertura/tamanho）
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
const ROOT = path.resolve(import.meta.dirname, '..', '..');
const SITE = path.join(ROOT, 'site');
const DATA = `${SITE}/_data`;
const BUNDLE = `${SITE}/assets/jogo-comum-0JzNk2bE.js`;
const sha256 = b => crypto.createHash('sha256').update(b).digest('hex');
const H20 = h => h.slice(0, 20);
const BUCKET = 'research/sintetico/regions/queimado';

let js = fs.readFileSync(BUNDLE, 'utf8');
const dtBody = () => js.match(/Dt=\{([^}]*)\}/)[1];
const dtOf = k => {
  const m = dtBody().match(new RegExp('[`"]' + k.replace(/\//g, '\\/') + '[`"]:`([0-9a-f]{64})`'));
  return m ? m[1] : null;
};
const cat = JSON.parse(fs.readFileSync(`${DATA}/${H20(dtOf(BUCKET))}/catalog/${BUCKET}.json`, 'utf8')).files;
const rPath = `${DATA}/${cat['region.json']}/${BUCKET}/region.json`;
const region = JSON.parse(fs.readFileSync(rPath, 'utf8'));
region.grid = { x0: region.x0, y0: region.y0, tileM: 7200 };
region.extentM = { west: -12000, south: -12000, east: 16800, north: 9600 };
const buf = Buffer.from(JSON.stringify(region));
const h = sha256(buf);
const dir = `${DATA}/${H20(h)}/${BUCKET}`;
fs.mkdirSync(path.dirname(`${dir}/region.json`), { recursive: true });
fs.writeFileSync(`${dir}/region.json`, buf);
const files = { ...cat, 'region.json': H20(h) };
const catBuf = Buffer.from(JSON.stringify({ format: 1, files }));
const nh = sha256(catBuf);
const cdir = `${DATA}/${H20(nh)}/catalog/${BUCKET}`;
fs.mkdirSync(cdir, { recursive: true });
fs.writeFileSync(`${cdir}.json`, catBuf);
js = js.replace(new RegExp('([`"]' + BUCKET.replace(/\//g, '\\/') + '[`"]:\\s*[`"])[0-9a-f]{64}(`)'), `$1${nh}$2`);
fs.writeFileSync(BUNDLE, js, 'utf8');
console.log('region.json +grid →', H20(h), '；catalog', H20(nh));
console.log('extent 推得瓦片數:', ((16800 - -12000) / 7200) * ((9600 - -12000) / 7200));
