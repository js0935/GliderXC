// trim-fino2.mjs — 從原始 catalog 取回完整 fino.json，裁成 relevo 的區塊組（保留 sources）
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
const ROOT = path.resolve(import.meta.dirname, '..', '..');
const SITE = path.join(ROOT, 'site');
const DATA = `${SITE}/_data`;
const BUNDLE = `${SITE}/assets/jogo-comum-Z7LvalcD.js`;
const sha256 = b => crypto.createHash('sha256').update(b).digest('hex');
const H20 = h => h.slice(0, 20);
const B = 'regions/queimado';
const ORIG = '20d835eb7c214d38ab70';

let js = fs.readFileSync(BUNDLE, 'utf8');
const dtBody = () => js.match(/Dt=\{([^}]*)\}/)[1];
const dtOf = k => {
  const m = dtBody().match(new RegExp('[`"]' + k.replace(/\//g, '\\/') + '[`"]:`([0-9a-f]{64})`'));
  return m ? m[1] : null;
};
const cat = JSON.parse(fs.readFileSync(`${DATA}/${H20(dtOf(B))}/catalog/${B}.json`, 'utf8')).files;
const origCat = JSON.parse(fs.readFileSync(`${DATA}/${ORIG}/catalog/${B}.json`, 'utf8')).files;
const fino = JSON.parse(fs.readFileSync(`${DATA}/${origCat['world/fino/fino.json']}/${B}/world/fino/fino.json`, 'utf8'));
const rel = JSON.parse(fs.readFileSync(`${DATA}/${cat['world/fisico/relevo/index.json']}/${B}/world/fisico/relevo/index.json`, 'utf8'));
const want = new Set(rel.identidade.blocos);

fino.tiles = fino.tiles.filter(t => want.has(`${t.ix}_${t.iy}`));
console.log(`fino tiles ${fino.tiles.length}，sources ${fino.sources?.length}`);

const buf = Buffer.from(JSON.stringify(fino));
const h = sha256(buf);
const dir = `${DATA}/${H20(h)}/${B}/world/fino`;
fs.mkdirSync(dir, { recursive: true });
fs.writeFileSync(`${dir}/fino.json`, buf);
cat['world/fino/fino.json'] = H20(h);

const catBuf = Buffer.from(JSON.stringify({ format: 1, files: cat }));
const nh = sha256(catBuf);
const cdir = `${DATA}/${H20(nh)}/catalog/${B}`;
fs.mkdirSync(cdir, { recursive: true });
fs.writeFileSync(`${cdir}.json`, catBuf);
js = js.replace(new RegExp('([`"]' + B.replace(/\//g, '\\/') + '[`"]:\\s*[`"])[0-9a-f]{64}(`)'), `$1${nh}$2`);
fs.writeFileSync(BUNDLE, js, 'utf8');
console.log(`fino.json → ${H20(h)}；catalog → ${H20(nh)}`);
