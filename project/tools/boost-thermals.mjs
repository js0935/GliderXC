// boost-thermals.mjs — 把熱氣流調強/調密（地圖 air.thermals + world/ar 的 perfil 同步）
// 這是遊戲自己的設定（Ar: térmicas：Força 0.2–2.5、Densidade 0.1–4、寬度），只是把預設值調高。
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';

const ROOT = path.resolve(import.meta.dirname, '..', '..');
const SITE = path.join(ROOT, 'site');
const DATA = `${SITE}/_data`;
const DIR = `${SITE}/assets`;
const BUNDLE = `${DIR}/jogo-comum-0JzNk2bE.js`;
const B = 'regions/queimado';
const sha256 = b => crypto.createHash('sha256').update(b).digest('hex');
const H20 = h => h.slice(0, 20);

const TARGET = { gain: 1.2, density: 2.0, width: 2.5, ringFraction: 0.15 };

let js = fs.readFileSync(BUNDLE, 'utf8');
const dtBody = () => js.match(/Dt=\{([^}]*)\}/)[1];
const dtOf = k => {
  const m = dtBody().match(new RegExp('[`"]' + k.replace(/\//g, '\\/') + '[`"]:`([0-9a-f]{64})`'));
  return m ? m[1] : null;
};
const cat = JSON.parse(fs.readFileSync(`${DATA}/${H20(dtOf(B))}/catalog/${B}.json`, 'utf8')).files;

const idxPath = `${DATA}/${cat['world/ar/index.json']}/${B}/world/ar/index.json`;
const idx = JSON.parse(fs.readFileSync(idxPath, 'utf8'));
const perfil = JSON.parse(idx.perfil);
for (const [k, v] of Object.entries(TARGET)) perfil[k] = v;
idx.perfil = JSON.stringify(perfil);
console.log('perfil:', idx.perfil.slice(0, 200));

const buf = Buffer.from(JSON.stringify(idx));
const nh = sha256(buf);
const ndir = `${DATA}/${H20(nh)}/${B}/world/ar`;
fs.mkdirSync(ndir, { recursive: true });
fs.writeFileSync(`${ndir}/index.json`, buf);
cat['world/ar/index.json'] = H20(nh);
console.log('index.json ->', H20(nh), buf.length, 'bytes');

const catBuf = Buffer.from(JSON.stringify({ format: 1, files: cat }));
const ch = sha256(catBuf);
const cfile = `${DATA}/${H20(ch)}/catalog/${B}.json`;
fs.mkdirSync(path.dirname(cfile), { recursive: true });
fs.writeFileSync(cfile, catBuf);
js = js.replace(new RegExp('([`"]' + B.replace(/\//g, '\\/') + '[`"]:\\s*[`"])[0-9a-f]{64}(`)'), `$1${ch}$2`);
fs.writeFileSync(BUNDLE, js, 'utf8');
console.log('catalog ->', H20(ch));

const thermals = { ...perfil };
delete thermals.trigger;
const trigger = perfil.trigger ?? {};
const lit = o => '{' + Object.entries(o).map(([k, v]) => {
  if (typeof v === 'string') return `${k}:\`${v}\``;
  if (typeof v === 'boolean') return `${k}:${v}`;
  if (typeof v === 'number') return `${k}:${v}`;
  return `${k}:${JSON.stringify(v)}`;
}).join(',') + '}';
const newAir = `air:{version:1,thermals:${lit(thermals)},trigger:${lit(trigger)}}`;

let n = 0;
for (const f of fs.readdirSync(DIR)) {
  if (!f.endsWith('.js')) continue;
  const p = `${DIR}/${f}`;
  let t = fs.readFileSync(p, 'utf8');
  const m = t.match(/air:\{version:1,thermals:\{[^}]*\},trigger:\{[^}]*\}\}/);
  if (!m) continue;
  t = t.replace(m[0], newAir);
  fs.writeFileSync(p, t, 'utf8');
  n++;
}
console.log('air blocks updated:', n);
