// revert-legacy.mjs — 把內建地圖還原成原本的 santa-catarina（巴西），讓 App 能正常開
import fs from 'node:fs';
import crypto from 'node:crypto';
import path from 'node:path';
const ROOT = path.resolve(import.meta.dirname, '..', '..');
const SITE = path.join(ROOT, 'site');
const DATA = `${SITE}/_data`;
const BUNDLE = `${SITE}/assets/jogo-comum-Z7LvalcD.js`;
const AB = `${SITE}/assets/abertura-A0GX5AKb.js`;
const sha256 = b => crypto.createHash('sha256').update(b).digest('hex');
const LEG = 'regions/queimado';
const ORIG = '20d835eb7c214d38ab70';

let js = fs.readFileSync(BUNDLE, 'utf8');
const orig = JSON.parse(fs.readFileSync(`${DATA}/${ORIG}/catalog/${LEG}.json`, 'utf8')).files;
const buf = Buffer.from(JSON.stringify({ format: 1, files: orig }));
const nh = sha256(buf);
const dir = `${DATA}/${crypto.createHash('sha256').update(buf).digest('hex').slice(0, 20)}/catalog/${LEG}`;
fs.mkdirSync(dir, { recursive: true });
fs.writeFileSync(`${dir}.json`, buf);
js = js.replace(new RegExp('([`"]' + LEG.replace(/\//g, '\\/') + '[`"]:\\s*[`"])[0-9a-f]{64}(`)'), `$1${nh}$2`);
fs.writeFileSync(BUNDLE, js, 'utf8');
console.log(`legacy catalog 還原 → ${nh.slice(0, 20)}（${Object.keys(orig).length} 檔）`);

let ab = fs.readFileSync(AB, 'utf8');
const fixes = [
  ['name:`賽嘉飛行場`', 'name:`Morro do Queimado, Santo Amaro da Imperatriz (SC)`'],
  ['origin:{lat:22.785,lon:120.655}', 'origin:{lat:-27.7175,lon:-48.78}'],
  ['timezone:`Asia/Taipei`', 'timezone:`America/Sao_Paulo`'],
  ['landing:{lat:22.7912,lon:120.61758}', 'landing:{lat:-27.6983,lon:-48.7524}'],
  ['defaults:{day:`2026-09-16`,weather:`gfs_seamless`,taskId:`queimado-saijia`,missions:[{id:`livre`,taskId:`queimado-saijia`}],offeredDistances:[`livre`]}',
    'defaults:{day:`2022-09-24`,weather:`gfs_seamless`,taskId:`queimado-falso-cume`,missions:[{id:`curta`,taskId:`queimado-morro-agudo`},{id:`media`,taskId:`queimado-morro-dos-quadros`},{id:`inteira`,taskId:`queimado-falso-cume`}],offeredDistances:[`inteira`]}']
];
for (const [from, to] of fixes) {
  if (ab.includes(from)) { ab = ab.replace(from, to); console.log('還原', to.slice(0, 40)); }
  else console.log('略過（找不到）', from.slice(0, 40));
}
fs.writeFileSync(AB, ab, 'utf8');
console.log('abertura 還原完成');
