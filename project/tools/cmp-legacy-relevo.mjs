// cmp-legacy-relevo.mjs — 比較 legacy 與賽嘉的 relevo 世界塊清單
import fs from 'node:fs';
const DATA = 'D:/GliderXC/site/_data';
const js = fs.readFileSync('D:/GliderXC/site/assets/jogo-comum-jEr9RU_W.js', 'utf8');
const dtBody = js.match(/Dt=\{([^}]*)\}/)[1];
const dtOf = k => {
  const m = dtBody.match(new RegExp('[`"]' + k.replace(/\//g, '\\/') + '[`"]:`([0-9a-f]{64})`'));
  return m ? m[1] : null;
};
const cat = k => JSON.parse(fs.readFileSync(`${DATA}/${dtOf(k).slice(0, 20)}/catalog/${k}.json`, 'utf8')).files;
const L = cat('regions/queimado');
const S = cat('research/sintetico/regions/queimado');
const lr = Object.keys(L).filter(k => k.startsWith('world/fisico/relevo/'));
const sr = Object.keys(S).filter(k => k.startsWith('world/fisico/relevo/'));
console.log('legacy relevo', lr.length, '檔:', lr.slice(0, 16).join(' '));
console.log('賽嘉 relevo', sr.length, '檔:', sr.join(' '));
// legacy 的 height.bin 尺寸
console.log('legacy height.bin bytes', fs.statSync(`${DATA}/${L['height.bin']}/regions/queimado/height.bin`).size);
console.log('賽嘉 height.bin bytes', fs.statSync(`${DATA}/${S['height.bin']}/research/sintetico/regions/queimado/height.bin`).size);
console.log('legacy landcover bytes', fs.statSync(`${DATA}/${L['landcover.bin']}/regions/queimado/landcover.bin`).size);
console.log('賽嘉 landcover bytes', fs.statSync(`${DATA}/${S['landcover.bin']}/research/sintetico/regions/queimado/landcover.bin`).size);
console.log('legacy world 子項:', [...new Set(Object.keys(L).filter(k => k.startsWith('world/')).map(k => k.split('/')[1]))].join(', '));
const idx = Object.keys(L).find(k => k.endsWith('relevo/index.json'));
if (idx) {
  const j = JSON.parse(fs.readFileSync(`${DATA}/${L[idx]}/regions/queimado/${idx}`, 'utf8'));
  console.log('legacy relevo index 識別:', JSON.stringify(j.identidade || j).slice(0, 300));
}
