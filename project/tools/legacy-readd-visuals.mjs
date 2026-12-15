// legacy-readd-visuals.mjs — 把精細網格/貼圖/空照等衍生檔放回 legacy 套件
// 地形載入需要 world/fino（細部塊）；overview.bin 尺寸綁定舊網格故先不放。
import fs from 'node:fs';
import crypto from 'node:crypto';
import path from 'node:path';
const ROOT = path.resolve(import.meta.dirname, '..', '..');
const SITE = path.join(ROOT, 'site');
const DATA = `${SITE}/_data`;
const BUNDLE = `${SITE}/assets/jogo-comum-Z7LvalcD.js`;
const sha256 = b => crypto.createHash('sha256').update(b).digest('hex');
const H20 = h => h.slice(0, 20);
const LEG = 'regions/queimado';
const OLD = '20d835eb7c214d38ab70';   // 原始 legacy catalog 目錄

const js0 = fs.readFileSync(BUNDLE, 'utf8');
const dtBody = () => js0.match(/Dt=\{([^}]*)\}/)[1];
const dtOf = k => {
  const m = dtBody().match(new RegExp('[`"]' + k.replace(/\//g, '\\/') + '[`"]:`([0-9a-f]{64})`'));
  return m ? m[1] : null;
};
const cur = JSON.parse(fs.readFileSync(`${DATA}/${H20(dtOf(LEG))}/catalog/${LEG}.json`, 'utf8')).files;
const old = JSON.parse(fs.readFileSync(`${DATA}/${OLD}/catalog/${LEG}.json`, 'utf8')).files;

const WANT = /^(world\/(fino|tiles|ar)\/|hires\/|world\/distant\.json$|relief-wind\.bin$|imagery\.jpg$)/;
let added = 0, missing = 0;
const files = { ...cur };
for (const [k, h] of Object.entries(old)) {
  if (!WANT.test(k)) continue;
  if (files[k]) continue;
  if (!fs.existsSync(`${DATA}/${h}/${LEG}/${k}`)) { missing++; continue; }
  files[k] = h; added++;
}
console.log(`放回 ${added} 檔（找不到 ${missing}）`);
console.log('world 子項:', [...new Set(Object.keys(files).filter(k => k.startsWith('world/')).map(k => k.split('/')[1]))].join(', '));

const buf = Buffer.from(JSON.stringify({ format: 1, files }));
const nh = sha256(buf);
const dir = `${DATA}/${H20(nh)}/catalog/${LEG}`;
fs.mkdirSync(dir, { recursive: true });
fs.writeFileSync(`${dir}.json`, buf);
let js = js0.replace(new RegExp('([`"]' + LEG.replace(/\//g, '\\/') + '[`"]:\\s*[`"])[0-9a-f]{64}(`)'), `$1${nh}$2`);
fs.writeFileSync(BUNDLE, js, 'utf8');
console.log(`catalog → ${H20(nh)}（${Object.keys(files).length} 檔）`);
