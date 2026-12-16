// peek-pkg2.mjs — 看 tiles[].air / supportTiles / context 的完整結構
import fs from 'node:fs';
const DATA = 'D:/GliderXC/site/_data';
const js = fs.readFileSync('D:/GliderXC/site/assets/jogo-comum-4y-ItrbV.js', 'utf8');
const dtBody = js.match(/Dt=\{([^}]*)\}/)[1];
const dtOf = k => {
  const m = dtBody.match(new RegExp('[`"]' + k.replace(/\//g, '\\/') + '[`"]:`([0-9a-f]{64})`'));
  return m ? m[1] : null;
};
const B = 'research/sc/days/2026-09-16';
const cat = JSON.parse(fs.readFileSync(`${DATA}/${dtOf(B).slice(0, 20)}/catalog/${B}.json`, 'utf8')).files;
const pkg = JSON.parse(fs.readFileSync(`${DATA}/${cat['package.json']}/${B}/package.json`, 'utf8'));
const t = pkg.tiles.find(x => x.id === '0_0') || pkg.tiles[0];
console.log('tile 範例:', JSON.stringify({ ...t, contextKey: '<省略>' }, null, 1));
console.log('context:', JSON.stringify(pkg.context, null, 1).slice(0, 700));
console.log('supportTiles:', Array.isArray(pkg.supportTiles) ? pkg.supportTiles.length : typeof pkg.supportTiles,
  Array.isArray(pkg.supportTiles) ? JSON.stringify(pkg.supportTiles[0]).slice(0, 300) : '');
console.log('time:', JSON.stringify(pkg.time), 'origin:', JSON.stringify(pkg.origin), 'grid:', JSON.stringify(pkg.grid));
