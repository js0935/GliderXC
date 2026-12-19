// fix-relevo-hash.mjs — relevo index 的 arquivos[].sha256 要用完整 64 碼（原版格式）
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
const ROOT = path.resolve(import.meta.dirname, '..', '..');
const SITE = path.join(ROOT, 'site');
const DATA = `${SITE}/_data`;
const BUNDLE = `${SITE}/assets/jogo-comum-_YuizaTG.js`;
const sha256 = b => crypto.createHash('sha256').update(b).digest('hex');
const H20 = h => h.slice(0, 20);
const B = 'regions/queimado';
const REL = 'world/fisico/relevo';

let js = fs.readFileSync(BUNDLE, 'utf8');
const dtBody = () => js.match(/Dt=\{([^}]*)\}/)[1];
const dtOf = k => {
  const m = dtBody().match(new RegExp('[`"]' + k.replace(/\//g, '\\/') + '[`"]:`([0-9a-f]{64})`'));
  return m ? m[1] : null;
};
const cat = JSON.parse(fs.readFileSync(`${DATA}/${H20(dtOf(B))}/catalog/${B}.json`, 'utf8')).files;
const idxPath = `${DATA}/${cat[`${REL}/index.json`]}/${B}/${REL}/index.json`;
const idx = JSON.parse(fs.readFileSync(idxPath, 'utf8'));

let fixed = 0, missing = [];
for (const [name, meta] of Object.entries(idx.arquivos)) {
  const logical = `${REL}/${name}`;
  const h20 = cat[logical];
  if (!h20) { missing.push(name); continue; }
  const p = `${DATA}/${h20}/${B}/${logical}`;
  if (!fs.existsSync(p)) { missing.push(name); continue; }
  const buf = fs.readFileSync(p);
  const full = sha256(buf);
  if (meta.sha256 !== full || meta.bytes !== buf.length) { meta.sha256 = full; meta.bytes = buf.length; fixed++; }
}
console.log(`修正 ${fixed} 個區塊雜湊，缺 ${missing.length} 個${missing.length ? '：' + missing.slice(0, 5).join(',') : ''}`);

const buf = Buffer.from(JSON.stringify(idx));
const h = sha256(buf);
const dir = `${DATA}/${H20(h)}/${B}/${REL}`;
fs.mkdirSync(dir, { recursive: true });
fs.writeFileSync(`${dir}/index.json`, buf);
cat[`${REL}/index.json`] = H20(h);
console.log(`relevo index → ${H20(h)}`);

const catBuf = Buffer.from(JSON.stringify({ format: 1, files: cat }));
const nh = sha256(catBuf);
const cdir = `${DATA}/${H20(nh)}/catalog/${B}`;
fs.mkdirSync(cdir, { recursive: true });
fs.writeFileSync(`${cdir}.json`, catBuf);
js = js.replace(new RegExp('([`"]' + B.replace(/\//g, '\\/') + '[`"]:\\s*[`"])[0-9a-f]{64}(`)'), `$1${nh}$2`);
fs.writeFileSync(BUNDLE, js, 'utf8');
console.log(`catalog → ${H20(nh)}`);
