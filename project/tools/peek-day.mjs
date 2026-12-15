// peek-day.mjs — 看 base/days/2026-09-16.json 是否內嵌地形
import fs from 'node:fs';
import zlib from 'node:zlib';
const DATA = 'D:/GliderXC/site/_data';
const js = fs.readFileSync('D:/GliderXC/site/assets/jogo-comum-j7IBJ6-F.js', 'utf8');
const dt = js.match(/Dt=\{([^}]*)\}/)[1];
const dtOf = k => {
  const m = dt.match(new RegExp('[`"]' + k.replace(/\//g, '\\/') + '[`"]:`([0-9a-f]{64})`'));
  return m ? m[1] : null;
};
const cat = JSON.parse(fs.readFileSync(`${DATA}/${dtOf('base').slice(0, 20)}/catalog/base.json`, 'utf8')).files;
const h = cat['days/2026-09-16.json'];
const p = `${DATA}/${h}/days/2026-09-16.json`;
console.log('檔案', p, fs.statSync(p).size, 'bytes');
const j = JSON.parse(fs.readFileSync(p, 'utf8'));
console.log('頂層鍵:', Object.keys(j));
const shallow = {};
for (const [k, v] of Object.entries(j)) shallow[k] = Array.isArray(v) ? `array(${v.length})` : (v && typeof v === 'object' ? `object(${Object.keys(v).slice(0, 8).join(',')})` : v);
console.log(JSON.stringify(shallow, null, 1).slice(0, 1500));
