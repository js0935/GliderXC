// restore-original-terrain.mjs — 把內建地圖地形還原成原始版本（可飛狀態）
import fs from 'node:fs';
const BUNDLE = 'D:/GliderXC/site/assets/jogo-comum-HB_RT7uI.js';
const LEG = 'regions/queimado';
const ORIG = '20d835eb7c214d38ab70';
let js = fs.readFileSync(BUNDLE, 'utf8');
const re = new RegExp('([`"]' + LEG.replace(/\//g, '\\/') + '[`"]:\\s*[`"])[0-9a-f]{64}(`)');
if (!re.test(js)) { console.log('找不到 Dt 條目'); process.exit(1); }
js = js.replace(re, `$1${ORIG}$2`);
fs.writeFileSync(BUNDLE, js, 'utf8');
console.log(`Dt ${LEG} → ${ORIG}（原始地形，含 fino/hires/tiles）`);
