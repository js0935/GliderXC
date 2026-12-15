// peek-mapjson.mjs — 看 legacy 的 map/map.json（地圖定義：extentM / cellM / 起降點）
import fs from 'node:fs';
const DATA = 'D:/GliderXC/site/_data';
const js = fs.readFileSync('D:/GliderXC/site/assets/jogo-comum-Z7LvalcD.js', 'utf8');
const dtBody = js.match(/Dt=\{([^}]*)\}/)[1];
const dtOf = k => {
  const m = dtBody.match(new RegExp('[`"]' + k.replace(/\//g, '\\/') + '[`"]:`([0-9a-f]{64})`'));
  return m ? m[1] : null;
};
const B = 'regions/queimado';
const cat = JSON.parse(fs.readFileSync(`${DATA}/${dtOf(B).slice(0, 20)}/catalog/${B}.json`, 'utf8')).files;
const buf = fs.readFileSync(`${DATA}/${cat['map/map.json']}/${B}/map/map.json`);
console.log('bytes', buf.length);
console.log(buf.toString('utf8').slice(0, 2500));
