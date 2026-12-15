// peek-fino-entry.mjs — 印出 1_1 的完整 fino 條目
import fs from 'node:fs';
const DATA = 'D:/GliderXC/site/_data';
const js = fs.readFileSync('D:/GliderXC/site/assets/jogo-comum-cjBvasPn.js', 'utf8');
const dt = js.match(/Dt=\{([^}]*)\}/)[1];
const dtOf = k => {
  const m = dt.match(new RegExp('[`"]' + k.replace(/\//g, '\\/') + '[`"]:`([0-9a-f]{64})`'));
  return m ? m[1] : null;
};
const B = 'regions/queimado';
const cat = JSON.parse(fs.readFileSync(`${DATA}/${dtOf(B).slice(0, 20)}/catalog/${B}.json`, 'utf8')).files;
const fino = JSON.parse(fs.readFileSync(`${DATA}/${cat['world/fino/fino.json']}/${B}/world/fino/fino.json`, 'utf8'));
const t = fino.tiles.find(x => x.ix === 1 && x.iy === 1);
console.log(JSON.stringify(t, null, 1));
console.log('identity:', JSON.stringify(fino.identity));
console.log('params:', JSON.stringify(fino.params));
console.log('sources 數:', fino.sources?.length);
