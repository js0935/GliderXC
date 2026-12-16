// peek-events.mjs — 看 thermal.events 的結構
import fs from 'node:fs';
import zlib from 'node:zlib';
const DATA = 'D:/GliderXC/site/_data';
const js = fs.readFileSync('D:/GliderXC/site/assets/jogo-comum-Cd-_07wP.js', 'utf8');
const dt = js.match(/Dt=\{([^}]*)\}/)[1];
const dtOf = k => {
  const m = dt.match(new RegExp('[`"]' + k.replace(/\//g, '\\/') + '[`"]:`([0-9a-f]{64})`'));
  return m ? m[1] : null;
};
const B = 'regions/queimado';
const cat = JSON.parse(fs.readFileSync(`${DATA}/${dtOf(B).slice(0, 20)}/catalog/${B}.json`, 'utf8')).files;
const k = 'world/ar/0_-2.mga';
const j = JSON.parse(zlib.gunzipSync(fs.readFileSync(`${DATA}/${cat[k]}/${B}/${k}`)).toString('utf8'));
const th = j.value.thermal;
console.log('tile.useful:', JSON.stringify(j.value.tile.useful));
console.log('thermal.x0/y0/cellsX/cellsY:', th.x0, th.y0, th.cellsX, th.cellsY);
console.log('events[0]:', JSON.stringify(th.events[0]).slice(0, 400));
console.log('events[1]:', JSON.stringify(th.events[1]).slice(0, 300));
console.log('cells 型別:', typeof th.cells, Array.isArray(th.cells) ? th.cells.length : '');
console.log('localBands:', JSON.stringify(th.localBands).slice(0, 200));
console.log('bucketStart 前 6:', Array.from((th.bucketStart?.data ? Buffer.from(th.bucketStart.data, 'base64').buffer : [])).slice(0, 3));
