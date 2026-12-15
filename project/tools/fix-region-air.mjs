// fix-region-air.mjs — region.json 的 air 網格必須落在 landcover 覆蓋範圍內
// 舊值 801×801（24000 m，北界 12000）超出賽嘉 landcover 的北界 9600 → 引擎報
// `Recorte fora da cobertura do solo`。改成與地形同尺寸 961×721。
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
const ROOT = path.resolve(import.meta.dirname, '..', '..');
const SITE = path.join(ROOT, 'site');
const DATA = `${SITE}/_data`;
const BUNDLE = `${SITE}/assets/jogo-comum-0JzNk2bE.js`;
const sha256 = b => crypto.createHash('sha256').update(b).digest('hex');
const H20 = h => h.slice(0, 20);
const LEG = 'regions/queimado';

let js = fs.readFileSync(BUNDLE, 'utf8');
const dtBody = () => js.match(/Dt=\{([^}]*)\}/)[1];
const dtOf = k => {
  const m = dtBody().match(new RegExp('[`"]' + k.replace(/\//g, '\\/') + '[`"]:`([0-9a-f]{64})`'));
  return m ? m[1] : null;
};
const cat = JSON.parse(fs.readFileSync(`${DATA}/${H20(dtOf(LEG))}/catalog/${LEG}.json`, 'utf8')).files;
const rPath = `${DATA}/${cat['region.json']}/${LEG}/region.json`;
const region = JSON.parse(fs.readFileSync(rPath, 'utf8'));
console.log('原本 air:', JSON.stringify(region.air));
region.air = { x0: region.x0, y0: region.y0, nx: region.nx, ny: region.ny };
const buf = Buffer.from(JSON.stringify(region));
const h = sha256(buf);
const dir = `${DATA}/${H20(h)}/${LEG}`;
fs.mkdirSync(path.dirname(`${dir}/region.json`), { recursive: true });
fs.writeFileSync(`${dir}/region.json`, buf);
const files = { ...cat, 'region.json': H20(h) };
const catBuf = Buffer.from(JSON.stringify({ format: 1, files }));
const nh = sha256(catBuf);
const cdir = `${DATA}/${H20(nh)}/catalog/${LEG}`;
fs.mkdirSync(cdir, { recursive: true });
fs.writeFileSync(`${cdir}.json`, catBuf);
js = js.replace(new RegExp('([`"]' + LEG.replace(/\//g, '\\/') + '[`"]:\\s*[`"])[0-9a-f]{64}(`)'), `$1${nh}$2`);
fs.writeFileSync(BUNDLE, js, 'utf8');
console.log('新 air:', JSON.stringify(region.air), '→ region', H20(h), 'catalog', H20(nh));
