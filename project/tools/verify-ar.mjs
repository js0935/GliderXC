// verify-ar.mjs — 確認 world/ar 的 date 與某個區塊的 hours
import fs from 'node:fs';
import zlib from 'node:zlib';
const DATA = 'D:/GliderXC/site/_data';
const js = fs.readFileSync('D:/GliderXC/site/assets/jogo-comum-CwYuAyj0.js', 'utf8');
const dt = js.match(/Dt=\{([^}]*)\}/)[1];
const dtOf = k => {
  const m = dt.match(new RegExp('[`"]' + k.replace(/\//g, '\\/') + '[`"]:`([0-9a-f]{64})`'));
  return m ? m[1] : null;
};
const B = 'regions/queimado';
const cat = JSON.parse(fs.readFileSync(`${DATA}/${dtOf(B).slice(0, 20)}/catalog/${B}.json`, 'utf8')).files;
const idx = JSON.parse(fs.readFileSync(`${DATA}/${cat['world/ar/index.json']}/${B}/world/ar/index.json`, 'utf8'));
console.log('index.date:', idx.date, '| blocos:', Object.keys(idx.blocos).length);
const k = 'world/ar/1_1.mga';
const j = JSON.parse(zlib.gunzipSync(fs.readFileSync(`${DATA}/${cat[k]}/${B}/${k}`)).toString('utf8'));
console.log('1_1 triggers.hours:', JSON.stringify(j.value.triggers.hours));
console.log('預期首值 1789527600；實際', j.value.triggers.hours[0]);
