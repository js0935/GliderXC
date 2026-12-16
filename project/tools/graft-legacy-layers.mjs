// graft-legacy-layers.mjs — 把 legacy 的 world/ar、world/fino、world/tiles、hires 接到賽嘉地區
// 地形載入器需要這些預烘焙層（空氣塊、細部網格、貼圖、10 m 高程）；內容是巴西的，但結構可用。
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
const ROOT = path.resolve(import.meta.dirname, '..', '..');
const SITE = path.join(ROOT, 'site');
const DATA = `${SITE}/_data`;
const BUNDLE = `${SITE}/assets/jogo-comum-4y-ItrbV.js`;
const sha256 = b => crypto.createHash('sha256').update(b).digest('hex');
const H20 = h => h.slice(0, 20);
const DST = 'research/sintetico/regions/queimado';
const SRC = 'regions/queimado';
const WANT = /^(world\/(ar|fino|tiles)\/|hires\/)/;

let js = fs.readFileSync(BUNDLE, 'utf8');
const dtBody = () => js.match(/Dt=\{([^}]*)\}/)[1];
const dtOf = k => {
  const m = dtBody().match(new RegExp('[`"]' + k.replace(/\//g, '\\/') + '[`"]:`([0-9a-f]{64})`'));
  return m ? m[1] : null;
};
const srcCat = JSON.parse(fs.readFileSync(`${DATA}/${H20(dtOf(SRC))}/catalog/${SRC}.json`, 'utf8')).files;
const dstCat = JSON.parse(fs.readFileSync(`${DATA}/${H20(dtOf(DST))}/catalog/${DST}.json`, 'utf8')).files;

const files = { ...dstCat };
let added = 0, bytes = 0;
for (const [k, h] of Object.entries(srcCat)) {
  if (!WANT.test(k)) continue;
  if (files[k]) continue;
  const src = `${DATA}/${h}/${SRC}/${k}`;
  if (!fs.existsSync(src)) continue;
  const dst = `${DATA}/${h}/${DST}/${k}`;
  if (!fs.existsSync(dst)) {
    fs.mkdirSync(path.dirname(dst), { recursive: true });
    fs.copyFileSync(src, dst);
  }
  files[k] = h;
  added++;
  bytes += fs.statSync(dst).size;
}
console.log(`接上 ${added} 檔（${(bytes / 1e6).toFixed(1)} MB）`);

const buf = Buffer.from(JSON.stringify({ format: 1, files }));
const nh = sha256(buf);
const dir = `${DATA}/${H20(nh)}/catalog/${DST}`;
fs.mkdirSync(dir, { recursive: true });
fs.writeFileSync(`${dir}.json`, buf);
js = js.replace(new RegExp('([`"]' + DST.replace(/\//g, '\\/') + '[`"]:\\s*[`"])[0-9a-f]{64}(`)'), `$1${nh}$2`);
fs.writeFileSync(BUNDLE, js, 'utf8');
console.log(`catalog → ${H20(nh)}（${Object.keys(files).length} 檔）`);
