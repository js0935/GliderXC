// cmp-relevo-idx.mjs — 比較原版與目前 relevo index 的 arquivos 條目格式
import fs from 'node:fs';
const DATA = 'D:/GliderXC/site/_data';
const js = fs.readFileSync('D:/GliderXC/site/assets/jogo-comum-CwYuAyj0.js', 'utf8');
const dt = js.match(/Dt=\{([^}]*)\}/)[1];
const dtOf = k => {
  const m = dt.match(new RegExp('[`"]' + k.replace(/\//g, '\\/') + '[`"]:`([0-9a-f]{64})`'));
  return m ? m[1] : null;
};
const B = 'regions/queimado';
const cat = JSON.parse(fs.readFileSync(`${DATA}/${dtOf(B).slice(0, 20)}/catalog/${B}.json`, 'utf8')).files;
const cur = JSON.parse(fs.readFileSync(`${DATA}/${cat['world/fisico/relevo/index.json']}/${B}/world/fisico/relevo/index.json`, 'utf8'));
console.log('目前 index.arquivos["0_0.bin"]:', JSON.stringify(cur.arquivos['0_0.bin']));
console.log('目前 identidade:', JSON.stringify(cur.identidade).slice(0, 400));

// 原版
const ORIG = '20d835eb7c214d38ab70';
const oc = JSON.parse(fs.readFileSync(`${DATA}/${ORIG}/catalog/${B}.json`, 'utf8')).files;
const oi = JSON.parse(fs.readFileSync(`${DATA}/${oc['world/fisico/relevo/index.json']}/${B}/world/fisico/relevo/index.json`, 'utf8'));
const k0 = Object.keys(oi.arquivos)[0];
console.log('\n原版 index 鍵:', Object.keys(oi));
console.log('原版 arquivos 範例:', k0, JSON.stringify(oi.arquivos[k0]));
console.log('原版 identidade:', JSON.stringify(oi.identidade).slice(0, 400));
