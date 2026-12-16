// peek-ar2.mjs — 解出 .mga 的結構（terrain.height 的形狀）
import fs from 'node:fs';
import zlib from 'node:zlib';
const DATA = 'D:/GliderXC/site/_data';
const js = fs.readFileSync('D:/GliderXC/site/assets/jogo-comum-4y-ItrbV.js', 'utf8');
const dt = js.match(/Dt=\{([^}]*)\}/)[1];
const dtOf = k => {
  const m = dt.match(new RegExp('[`"]' + k.replace(/\//g, '\\/') + '[`"]:`([0-9a-f]{64})`'));
  return m ? m[1] : null;
};
const B = 'regions/queimado';
const cat = JSON.parse(fs.readFileSync(`${DATA}/${dtOf(B).slice(0, 20)}/catalog/${B}.json`, 'utf8')).files;
const arKeys = Object.keys(cat).filter(k => k.startsWith('world/ar/'));
console.log('ar 區塊數', arKeys.length);
const ids = arKeys.map(k => k.replace('world/ar/', '').replace('.mga', '')).sort();
console.log('tile ids:', ids.join(' '));
const k = arKeys[0];
const j = JSON.parse(zlib.gunzipSync(fs.readFileSync(`${DATA}/${cat[k]}/${B}/${k}`)).toString('utf8'));
console.log('頂層:', Object.keys(j));
console.log('value 鍵:', Object.keys(j.value));
console.log('tile:', JSON.stringify(j.value.tile).slice(0, 300));
const th = j.value.terrain?.height;
if (th) {
  console.log('terrain.height 鍵:', Object.keys(th));
  console.log('nx/ny/cell/x0/y0:', th.nx, th.ny, th.cell, th.x0, th.y0);
  console.log('data 形狀:', th.data.$ , th.data.length, (th.data.data || '').slice(0, 24));
}
console.log('terrain 其他鍵:', Object.keys(j.value.terrain || {}));
