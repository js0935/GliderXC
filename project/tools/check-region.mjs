// check-region.mjs — 檢查 research/sintetico/regions/queimado 的 catalog 與 region.json
import fs from 'node:fs';
const DATA = 'D:/GliderXC/site/_data';
const js = fs.readFileSync('D:/GliderXC/site/assets/jogo-comum-cjBvasPn.js', 'utf8');
const dt = js.match(/Dt=\{([^}]*)\}/)[1];
const B = 'research/sintetico/regions/queimado';
const m = dt.match(new RegExp('[`"]' + B.replace(/\//g, '\\/') + '[`"]:`([0-9a-f]{64})`'));
console.log('Dt →', m ? m[1].slice(0, 20) : '缺');
if (!m) process.exit(0);
const catPath = `${DATA}/${m[1].slice(0, 20)}/catalog/${B}.json`;
const cat = JSON.parse(fs.readFileSync(catPath, 'utf8')).files;
console.log('catalog 檔數', Object.keys(cat).length);
const reg = JSON.parse(fs.readFileSync(`${DATA}/${cat['region.json']}/${B}/region.json`, 'utf8'));
console.log('region.json:', JSON.stringify(reg));
