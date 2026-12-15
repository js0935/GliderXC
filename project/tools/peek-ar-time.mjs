// peek-ar-time.mjs — 看 .mga 的時間窗與 triggers 結構
import fs from 'node:fs';
import zlib from 'node:zlib';
const DATA = 'D:/GliderXC/site/_data';
const js = fs.readFileSync('D:/GliderXC/site/assets/jogo-comum-Gy6qNQcZ.js', 'utf8');
const dt = js.match(/Dt=\{([^}]*)\}/)[1];
const dtOf = k => {
  const m = dt.match(new RegExp('[`"]' + k.replace(/\//g, '\\/') + '[`"]:`([0-9a-f]{64})`'));
  return m ? m[1] : null;
};
const B = 'regions/queimado';
const cat = JSON.parse(fs.readFileSync(`${DATA}/${dtOf(B).slice(0, 20)}/catalog/${B}.json`, 'utf8')).files;
// index.json
const idx = JSON.parse(fs.readFileSync(`${DATA}/${cat['world/ar/index.json']}/${B}/world/ar/index.json`, 'utf8'));
console.log('index 鍵:', Object.keys(idx));
console.log('campo:', JSON.stringify(idx.campo).slice(0, 200));
const s = JSON.stringify(idx);
console.log('index 前 600 字:', s.slice(0, 600));
const t0 = Object.keys(idx.blocos || {})[0];
if (t0) console.log('bloco 範例:', t0, JSON.stringify(idx.blocos[t0]).slice(0, 200));
// 一個 tile 的時間
const k = 'world/ar/1_1.mga';
if (cat[k]) {
  const j = JSON.parse(zlib.gunzipSync(fs.readFileSync(`${DATA}/${cat[k]}/${B}/${k}`)).toString('utf8'));
  console.log('tile keys:', Object.keys(j.value));
  const tr = j.value.triggers;
  console.log('triggers 型別:', Array.isArray(tr) ? `array(${tr.length})` : typeof tr);
  console.log('triggers 摘要:', JSON.stringify(tr).slice(0, 400));
  console.log('thermal 摘要:', JSON.stringify(j.value.thermal).slice(0, 300));
  console.log('valley 摘要:', JSON.stringify(j.value.valley).slice(0, 200));
}
