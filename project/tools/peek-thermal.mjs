// peek-thermal.mjs — 看 .mga 的 thermal 結構與時間基準
import fs from 'node:fs';
import zlib from 'node:zlib';
const DATA = 'D:/GliderXC/site/_data';
const js = fs.readFileSync('D:/GliderXC/site/assets/jogo-comum-Z7LvalcD.js', 'utf8');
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
console.log('thermal keys:', Object.keys(th));
for (const [kk, vv] of Object.entries(th)) {
  if (Array.isArray(vv)) console.log(`  ${kk}: array(${vv.length}) 前2筆=${JSON.stringify(vv.slice(0, 2)).slice(0, 200)}`);
  else if (vv && typeof vv === 'object') console.log(`  ${kk}: object(${Object.keys(vv).slice(0, 8).join(',')})`);
  else console.log(`  ${kk}: ${vv}`);
}
console.log('t0=', th.t0, 'day=', th.day, 'hours=', JSON.stringify(th.hours).slice(0,120));
console.log('bucketStart len=', Array.isArray(th.bucketStart)?th.bucketStart.length:'?', '前8=', JSON.stringify((th.bucketStart||[]).slice(0,8)));
console.log('cells=', JSON.stringify(th.cells).slice(0,200));
console.log('localBands=', JSON.stringify(th.localBands).slice(0,200));
console.log('cacheSize=', th.cacheSize, 'reachByBucket=', Array.isArray(th.reachByBucket)?th.reachByBucket.length:'?');
const t = j.value.tile;
console.log('tile keys:', Object.keys(t));
console.log('triggers keys:', Object.keys(j.value.triggers));
