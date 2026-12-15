// readd-hires.mjs — 把 hires 放回 catalog（地形載入需要它），並印出 hires.json 規格
import fs from 'node:fs';
import crypto from 'node:crypto';
import path from 'node:path';
const ROOT = path.resolve(import.meta.dirname, '..', '..');
const SITE = path.join(ROOT, 'site');
const DATA = `${SITE}/_data`;
const BUNDLE = `${SITE}/assets/jogo-comum-jEr9RU_W.js`;
const sha256 = b => crypto.createHash('sha256').update(b).digest('hex');
const H20 = h => h.slice(0, 20);
const LEG = 'regions/queimado';
const ORIG = '20d835eb7c214d38ab70';

let js = fs.readFileSync(BUNDLE, 'utf8');
const dtBody = () => js.match(/Dt=\{([^}]*)\}/)[1];
const dtOf = k => {
  const m = dtBody().match(new RegExp('[`"]' + k.replace(/\//g, '\\/') + '[`"]:`([0-9a-f]{64})`'));
  return m ? m[1] : null;
};
const cur = JSON.parse(fs.readFileSync(`${DATA}/${H20(dtOf(LEG))}/catalog/${LEG}.json`, 'utf8')).files;
const orig = JSON.parse(fs.readFileSync(`${DATA}/${ORIG}/catalog/${LEG}.json`, 'utf8')).files;
const files = { ...cur };
let n = 0;
for (const [k, h] of Object.entries(orig)) {
  if (!k.startsWith('hires/')) continue;
  if (files[k]) continue;
  if (!fs.existsSync(`${DATA}/${h}/${LEG}/${k}`)) continue;
  files[k] = h; n++;
}
const buf = Buffer.from(JSON.stringify({ format: 1, files }));
const nh = sha256(buf);
const dir = `${DATA}/${H20(nh)}/catalog/${LEG}`;
fs.mkdirSync(dir, { recursive: true });
fs.writeFileSync(`${dir}.json`, buf);
js = js.replace(new RegExp('([`"]' + LEG.replace(/\//g, '\\/') + '[`"]:\\s*[`"])[0-9a-f]{64}(`)'), `$1${nh}$2`);
fs.writeFileSync(BUNDLE, js, 'utf8');
console.log(`hires 放回 ${n} 檔；catalog ${H20(nh)}`);

const hj = JSON.parse(fs.readFileSync(`${DATA}/${files['hires/hires.json']}/${LEG}/hires/hires.json`, 'utf8'));
console.log('hires.json:', JSON.stringify(hj).slice(0, 900));
for (const k of ['hires/height10.bin', 'hires/canopy10.bin']) {
  if (!files[k]) continue;
  console.log(`${k}: ${fs.statSync(`${DATA}/${files[k]}/${LEG}/${k}`).size} bytes`);
}
