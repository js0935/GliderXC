// peek-points.mjs — 看 map.json 的 points 是否有起飛台/高度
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
const j = JSON.parse(fs.readFileSync(`${DATA}/${cat['map/map.json']}/${B}/map/map.json`, 'utf8'));
console.log('points 數', j.points?.length);
console.log('前 3 筆:', JSON.stringify(j.points?.slice(0, 3)));
const kinds = {};
for (const p of j.points || []) kinds[p.kind ?? p.t ?? '?'] = (kinds[p.kind ?? p.t ?? '?'] || 0) + 1;
console.log('kind 統計:', JSON.stringify(kinds).slice(0, 300));
console.log('lcvl:', JSON.stringify(j.lcvl).slice(0, 400));
console.log('rampRoad:', JSON.stringify(j.rampRoad).slice(0, 300));
