// rename-data.mjs — 把資料層的地名也換成賽嘉（region.json / map.json）
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
const ROOT = path.resolve(import.meta.dirname, '..', '..');
const SITE = path.join(ROOT, 'site');
const DATA = `${SITE}/_data`;
const BUNDLE = `${SITE}/assets/jogo-comum-Gy6qNQcZ.js`;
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
const files = { ...cat };

const put = (logical, obj) => {
  const buf = Buffer.from(JSON.stringify(obj));
  const h = sha256(buf);
  const dir = `${DATA}/${H20(h)}/${LEG}`;
  fs.mkdirSync(path.dirname(`${dir}/${logical}`), { recursive: true });
  fs.writeFileSync(`${dir}/${logical}`, buf);
  files[logical] = H20(h);
  return h;
};

// region.json
const region = JSON.parse(fs.readFileSync(`${DATA}/${cat['region.json']}/${LEG}/region.json`, 'utf8'));
region.name = '賽嘉飛行場（屏東）';
put('region.json', region);
console.log('region.json.name → 賽嘉飛行場（屏東）');

// map.json：地名/俱樂部
const map = JSON.parse(fs.readFileSync(`${DATA}/${cat['map/map.json']}/${LEG}/map/map.json`, 'utf8'));
if (map.lcvl) map.lcvl.name = '賽嘉降落場';
for (const p of map.points || []) {
  if (typeof p.name === 'string') p.name = p.name
    .replace(/Queimado/g, '賽嘉')
    .replace(/LCVL/g, '賽嘉');
}
put('map/map.json', map);
console.log('map.json 地名 → 賽嘉');

const catBuf = Buffer.from(JSON.stringify({ format: 1, files }));
const nh = sha256(catBuf);
const dir = `${DATA}/${H20(nh)}/catalog/${LEG}`;
fs.mkdirSync(dir, { recursive: true });
fs.writeFileSync(`${dir}.json`, catBuf);
js = js.replace(new RegExp('([`"]' + LEG.replace(/\//g, '\\/') + '[`"]:\\s*[`"])[0-9a-f]{64}(`)'), `$1${nh}$2`);
fs.writeFileSync(BUNDLE, js, 'utf8');
console.log(`catalog → ${H20(nh)}`);
