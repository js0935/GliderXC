// peek-ar.mjs — 看 world/ar 的 .mga 區塊（gzip 內含什麼）
import fs from 'node:fs';
import zlib from 'node:zlib';
const DATA = 'D:/GliderXC/site/_data';
const js = fs.readFileSync('D:/GliderXC/site/assets/jogo-comum-HB_RT7uI.js', 'utf8');
const dt = js.match(/Dt=\{([^}]*)\}/)[1];
const dtOf = k => {
  const m = dt.match(new RegExp('[`"]' + k.replace(/\//g, '\\/') + '[`"]:`([0-9a-f]{64})`'));
  return m ? m[1] : null;
};
const B = 'regions/queimado';
const cat = JSON.parse(fs.readFileSync(`${DATA}/${dtOf(B).slice(0, 20)}/catalog/${B}.json`, 'utf8')).files;
const k = Object.keys(cat).find(x => x.startsWith('world/ar/') && x.endsWith('.mga'));
console.log('範例', k, fs.statSync(`${DATA}/${cat[k]}/${B}/${k}`).size, 'bytes');
const raw = fs.readFileSync(`${DATA}/${cat[k]}/${B}/${k}`);
console.log('前 8 bytes:', raw.subarray(0, 8).toString('hex'));
let buf;
try { buf = zlib.gunzipSync(raw); console.log('解壓後', buf.length, 'bytes'); }
catch (e) { console.log('不是 gzip:', e.message); buf = raw; }
console.log('前 96 bytes hex:', buf.subarray(0, 96).toString('hex'));
console.log('前 96 ascii:', buf.subarray(0, 96).toString('latin1').replace(/[^\x20-\x7e]/g, '.'));
// 找 ASCII 字串
const s = buf.subarray(0, 4096).toString('latin1');
const strs = s.match(/[\x20-\x7e]{6,}/g) || [];
console.log('可見字串:', strs.slice(0, 10));
