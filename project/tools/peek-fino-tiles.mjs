// peek-fino-tiles.mjs — 看 fino.json 的 tiles 條目結構
import fs from 'node:fs';
const DATA = 'D:/GliderXC/site/_data';
const js = fs.readFileSync('D:/GliderXC/site/assets/jogo-comum-Cd-_07wP.js', 'utf8');
const dt = js.match(/Dt=\{([^}]*)\}/)[1];
const dtOf = k => {
  const m = dt.match(new RegExp('[`"]' + k.replace(/\//g, '\\/') + '[`"]:`([0-9a-f]{64})`'));
  return m ? m[1] : null;
};
const B = 'regions/queimado';
const cat = JSON.parse(fs.readFileSync(`${DATA}/${dtOf(B).slice(0, 20)}/catalog/${B}.json`, 'utf8')).files;
const idx = JSON.parse(fs.readFileSync(`${DATA}/${cat['world/fino/fino.json']}/${B}/world/fino/fino.json`, 'utf8'));
console.log('tiles 數', idx.tiles.length);
console.log('第一筆:', JSON.stringify(idx.tiles[0], null, 1).slice(0, 800));
console.log('params:', JSON.stringify(idx.params));
console.log('identity:', JSON.stringify(idx.identity));
console.log('grid:', JSON.stringify(idx.grid));
const t = idx.tiles.find(x => x.ix === 1 && x.iy === 2) || idx.tiles[0];
console.log('1_2 條目:', JSON.stringify(t).slice(0, 600));
