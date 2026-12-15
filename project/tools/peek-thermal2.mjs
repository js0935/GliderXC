// peek-thermal2.mjs — 印出 thermal 的時間基準與 day 資訊
import fs from 'node:fs';
import zlib from 'node:zlib';
const DATA = 'D:/GliderXC/site/_data';
const js = fs.readFileSync('D:/GliderXC/site/assets/jogo-comum-0JzNk2bE.js', 'utf8');
const dt = js.match(/Dt=\{([^}]*)\}/)[1];
const dtOf = k => {
  const m = dt.match(new RegExp('[`"]' + k.replace(/\//g, '\\/') + '[`"]:`([0-9a-f]{64})`'));
  return m ? m[1] : null;
};
const B = 'regions/queimado';
const cat = JSON.parse(fs.readFileSync(`${DATA}/${dtOf(B).slice(0, 20)}/catalog/${B}.json`, 'utf8')).files;
const k = 'world/ar/1_1.mga';
const j = JSON.parse(zlib.gunzipSync(fs.readFileSync(`${DATA}/${cat[k]}/${B}/${k}`)).toString('utf8'));
const th = j.value.thermal;
console.log('t0 =', th.t0);
console.log('day =', JSON.stringify(th.day).slice(0, 320));
console.log('hours[0].hour.time =', th.hours[0].hour.time, '| hours[23] =', th.hours[23].hour.time);
console.log('bucketStart =', JSON.stringify(th.bucketStart).slice(0, 140));
console.log('cache 型別 =', typeof th.cache, JSON.stringify(th.cache).slice(0, 100));
console.log('key =', th.key, '| tile =', th.tile);
console.log('influence =', JSON.stringify(th.influence).slice(0, 140));
console.log('cellsX/cellsY =', th.cellsX, th.cellsY, '| x0/y0 =', th.x0, th.y0);
