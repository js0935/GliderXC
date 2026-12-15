// peek-mapkeys.mjs — 列出 legacy map/map.json 的鍵與摘要
import fs from 'node:fs';
const DATA = 'D:/GliderXC/site/_data';
const js = fs.readFileSync('D:/GliderXC/site/assets/jogo-comum-jEr9RU_W.js', 'utf8');
const dtBody = js.match(/Dt=\{([^}]*)\}/)[1];
const dtOf = k => {
  const m = dtBody.match(new RegExp('[`"]' + k.replace(/\//g, '\\/') + '[`"]:`([0-9a-f]{64})`'));
  return m ? m[1] : null;
};
const B = 'regions/queimado';
const cat = JSON.parse(fs.readFileSync(`${DATA}/${dtOf(B).slice(0, 20)}/catalog/${B}.json`, 'utf8')).files;
const j = JSON.parse(fs.readFileSync(`${DATA}/${cat['map/map.json']}/${B}/map/map.json`, 'utf8'));
for (const [k, v] of Object.entries(j)) {
  const d = Array.isArray(v) ? `array(${v.length})` : (v && typeof v === 'object' ? JSON.stringify(v).slice(0, 200) : v);
  console.log(`${k} = ${d}`);
}
