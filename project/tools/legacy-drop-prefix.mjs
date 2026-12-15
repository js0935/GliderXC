// legacy-drop-prefix.mjs — 從 legacy catalog 移除指定前綴（除錯用）
// 用法：node tools/legacy-drop-prefix.mjs hires/ world/fino/ world/ar/ world/tiles/
import fs from 'node:fs';
import crypto from 'node:crypto';
import path from 'node:path';
const ROOT = path.resolve(import.meta.dirname, '..', '..');
const SITE = path.join(ROOT, 'site');
const DATA = `${SITE}/_data`;
const BUNDLE = `${SITE}/assets/jogo-comum-j7IBJ6-F.js`;
const sha256 = b => crypto.createHash('sha256').update(b).digest('hex');
const H20 = h => h.slice(0, 20);
const LEG = 'regions/queimado';
const prefixes = process.argv.slice(2);
if (!prefixes.length) { console.error('請給前綴'); process.exit(1); }

let js = fs.readFileSync(BUNDLE, 'utf8');
const dtBody = () => js.match(/Dt=\{([^}]*)\}/)[1];
const dtOf = k => {
  const m = dtBody().match(new RegExp('[`"]' + k.replace(/\//g, '\\/') + '[`"]:`([0-9a-f]{64})`'));
  return m ? m[1] : null;
};
const cat = JSON.parse(fs.readFileSync(`${DATA}/${H20(dtOf(LEG))}/catalog/${LEG}.json`, 'utf8')).files;
const files = {};
let dropped = 0;
for (const [k, h] of Object.entries(cat)) {
  if (prefixes.some(p => k.startsWith(p))) { dropped++; continue; }
  files[k] = h;
}
const buf = Buffer.from(JSON.stringify({ format: 1, files }));
const nh = sha256(buf);
const dir = `${DATA}/${H20(nh)}/catalog/${LEG}`;
fs.mkdirSync(dir, { recursive: true });
fs.writeFileSync(`${dir}.json`, buf);
js = js.replace(new RegExp('([`"]' + LEG.replace(/\//g, '\\/') + '[`"]:\\s*[`"])[0-9a-f]{64}(`)'), `$1${nh}$2`);
fs.writeFileSync(BUNDLE, js, 'utf8');
console.log(`移除 ${dropped} 檔（前綴 ${prefixes.join(', ')}）→ 剩 ${Object.keys(files).length} 檔，catalog ${H20(nh)}`);
