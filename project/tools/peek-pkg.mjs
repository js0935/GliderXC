// peek-pkg.mjs — 看 day package.json 的 tiles 條目結構
import fs from 'node:fs';
const DATA = 'D:/GliderXC/site/_data';
const js = fs.readFileSync('D:/GliderXC/site/assets/jogo-comum-Z7LvalcD.js', 'utf8');
const dtBody = js.match(/Dt=\{([^}]*)\}/)[1];
const dtOf = k => {
  const m = dtBody.match(new RegExp('[`"]' + k.replace(/\//g, '\\/') + '[`"]:`([0-9a-f]{64})`'));
  return m ? m[1] : null;
};
const B = 'research/sc/days/2026-09-16';
const cat = JSON.parse(fs.readFileSync(`${DATA}/${dtOf(B).slice(0, 20)}/catalog/${B}.json`, 'utf8')).files;
const pkg = JSON.parse(fs.readFileSync(`${DATA}/${cat['package.json']}/${B}/package.json`, 'utf8'));
console.log('keys:', Object.keys(pkg));
console.log('tiles 數:', pkg.tiles.length);
console.log('第一筆:', JSON.stringify(pkg.tiles[0], null, 1).slice(0, 900));
console.log('ids 樣本:', pkg.tiles.slice(0, 12).map(t => t.id).join(', '));
const want = ['0_0','1_0','2_0','3_0','0_1','1_1','2_1','3_1','0_2','1_2','2_2','3_2'];
console.log('需要的 12 個 id 是否都在:', want.map(w => w + (pkg.tiles.some(t => t.id === w) ? '✓' : '✗')).join(' '));
