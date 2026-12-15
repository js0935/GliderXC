// trim-fino.mjs — 把 fino.json 裁成跟 relevo 同一組區塊（0..4 × 0..3）
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
const ROOT = path.resolve(import.meta.dirname, '..', '..');
const SITE = path.join(ROOT, 'site');
const DATA = `${SITE}/_data`;
const BUNDLE = `${SITE}/assets/jogo-comum-HB_RT7uI.js`;
const sha256 = b => crypto.createHash('sha256').update(b).digest('hex');
const H20 = h => h.slice(0, 20);
const B = 'regions/queimado';

let js = fs.readFileSync(BUNDLE, 'utf8');
const dtBody = () => js.match(/Dt=\{([^}]*)\}/)[1];
const dtOf = k => {
  const m = dtBody().match(new RegExp('[`"]' + k.replace(/\//g, '\\/') + '[`"]:`([0-9a-f]{64})`'));
  return m ? m[1] : null;
};
const cat = JSON.parse(fs.readFileSync(`${DATA}/${H20(dtOf(B))}/catalog/${B}.json`, 'utf8')).files;

// relevo 的區塊清單
const rel = JSON.parse(fs.readFileSync(`${DATA}/${cat['world/fisico/relevo/index.json']}/${B}/world/fisico/relevo/index.json`, 'utf8'));
const want = new Set(rel.identidade.blocos);
console.log('relevo 區塊', want.size, '：', [...want].join(' '));

const finoPath = `${DATA}/${cat['world/fino/fino.json']}/${B}/world/fino/fino.json`;
const fino = JSON.parse(fs.readFileSync(finoPath, 'utf8'));
console.log('原 fino tiles', fino.tiles.length);

const kept = fino.tiles.filter(t => want.has(`${t.ix}_${t.iy}`));
console.log('裁剪後', kept.length);
fino.tiles = kept;
// sources 必須保留（驗證器要求非空）

const buf = Buffer.from(JSON.stringify(fino));
const h = sha256(buf);
const dir = `${DATA}/${H20(h)}/${B}/world/fino`;
fs.mkdirSync(dir, { recursive: true });
fs.writeFileSync(`${dir}/fino.json`, buf);
cat['world/fino/fino.json'] = H20(h);
console.log(`fino.json → ${H20(h)}`);

const catBuf = Buffer.from(JSON.stringify({ format: 1, files: cat }));
const nh = sha256(catBuf);
const cdir = `${DATA}/${H20(nh)}/catalog/${B}`;
fs.mkdirSync(cdir, { recursive: true });
fs.writeFileSync(`${cdir}.json`, catBuf);
js = js.replace(new RegExp('([`"]' + B.replace(/\//g, '\\/') + '[`"]:\\s*[`"])[0-9a-f]{64}(`)'), `$1${nh}$2`);
fs.writeFileSync(BUNDLE, js, 'utf8');
console.log(`catalog → ${H20(nh)}`);
