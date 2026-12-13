// add-grid-all.mjs — 為每個 research/<id>/regions/queimado 的 region.json 補上 grid 與 extentM
// pm() 需要 e.grid.tileM 與 e.extentM 才算得出 cobertura/tamanho（Vp 內每個條目都會被驗證）。
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
const ROOT = path.resolve(import.meta.dirname, '..', '..');
const SITE = path.join(ROOT, 'site');
const DATA = `${SITE}/_data`;
const BUNDLE = `${SITE}/assets/jogo-comum-CwYuAyj0.js`;
const AB = `${SITE}/assets/abertura-4JUVf9UJ.js`;
const sha256 = b => crypto.createHash('sha256').update(b).digest('hex');
const H20 = h => h.slice(0, 20);

let js = fs.readFileSync(BUNDLE, 'utf8');
const dtBody = () => js.match(/Dt=\{([^}]*)\}/)[1];
const dtOf = k => {
  const m = dtBody().match(new RegExp('[`"]' + k.replace(/\//g, '\\/') + '[`"]:`([0-9a-f]{64})`'));
  return m ? m[1] : null;
};
const buckets = [...new Set((dtBody().match(/[`"]([^`"]*regions\/queimado)[`"]:/g) || [])
  .map(s => s.replace(/[`":]/g, '')))];

let ab = fs.readFileSync(AB, 'utf8');
let patched = 0;
for (const B of buckets) {
  const h = dtOf(B);
  if (!h) continue;
  const catPath = `${DATA}/${H20(h)}/catalog/${B}.json`;
  if (!fs.existsSync(catPath)) continue;
  const cat = JSON.parse(fs.readFileSync(catPath, 'utf8')).files;
  if (!cat['region.json']) continue;
  const rp = `${DATA}/${cat['region.json']}/${B}/region.json`;
  const region = JSON.parse(fs.readFileSync(rp, 'utf8'));
  const east = region.x0 + (region.nx - 1) * region.cell;
  const north = region.y0 + (region.ny - 1) * region.cell;
  region.grid = { x0: region.x0, y0: region.y0, tileM: 7200 };
  region.extentM = { west: region.x0, south: region.y0, east, north };
  const buf = Buffer.from(JSON.stringify(region));
  const nh = sha256(buf);
  const dir = `${DATA}/${H20(nh)}/${B}`;
  fs.mkdirSync(path.dirname(`${dir}/region.json`), { recursive: true });
  fs.writeFileSync(`${dir}/region.json`, buf);
  const files = { ...cat, 'region.json': H20(nh) };
  const catBuf = Buffer.from(JSON.stringify({ format: 1, files }));
  const ch = sha256(catBuf);
  const cdir = `${DATA}/${H20(ch)}/catalog/${B}`;
  fs.mkdirSync(cdir, { recursive: true });
  fs.writeFileSync(`${cdir}.json`, catBuf);
  js = js.replace(new RegExp('([`"]' + B.replace(/\//g, '\\/') + '[`"]:\\s*[`"])[0-9a-f]{64}(`)'), `$1${ch}$2`);
  // Vp 條目的 extentM 同步成實際值
  const id = B.split('/')[1];
  const vpRe = new RegExp('("' + id + '\\.json":\\{[\\s\\S]*?extentM:)\\{[^}]*\\}');
  ab = ab.replace(vpRe, `$1{west:${region.x0},east:${east},south:${region.y0},north:${north}}`);
  patched++;
}
fs.writeFileSync(BUNDLE, js, 'utf8');
fs.writeFileSync(AB, ab, 'utf8');
console.log(`已補 grid/extentM 的地區 ${patched} 個（共掃到 ${buckets.length} 個 bucket）`);
