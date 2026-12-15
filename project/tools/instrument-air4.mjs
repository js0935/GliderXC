// instrument-air4.mjs — 在 jogo-menu 的 Gy()（當日空氣模型建構）插診斷
import fs from 'node:fs';
const P = 'D:/GliderXC/site/assets/jogo-menu-WZlzL_YG.js';
let t = fs.readFileSync(P, 'utf8');
let n = 0;
const FROM = 'let o=ur(n,i);return O(e,t.day,{calibration:n,thermals:{...o,gain:o.gain*t.thermalScale*r,seed:t.seed,width:o.width*(t.thermalWidth??1)},observed:t.observed,fires:a})}';
const TO = 'let o=ur(n,i);let __g=O(e,t.day,{calibration:n,thermals:{...o,gain:o.gain*t.thermalScale*r,seed:t.seed,width:o.width*(t.thermalWidth??1)},observed:t.observed,fires:a});try{let __t=__g&&(__g.thermals??__g.thermal),__k=__t&&!Array.isArray(__t)?Object.keys(__t):null,__arr=Array.isArray(__t)?__t:(__t&&Array.isArray(__t.items)?__t.items:null);console.log(`[AIR4] Gy label=${t&&t.day&&t.day.label} hours=${t&&t.day&&t.day.hours?t.day.hours.length:0} obs=${t&&t.observed&&t.observed.thermals?t.observed.thermals.length:`-`} thermalType=${Array.isArray(__t)?`array`:typeof __t} count=${__arr?__arr.length:(__k?__k.join(`|`):`-`)} sample=${__arr&&__arr[0]?JSON.stringify(__arr[0]).slice(0,200):`-`}`)}catch(__e){console.log(`[AIR4] log err `+__e.message)}return __g}';
if (t.includes(FROM)) { t = t.replace(FROM, TO); n++; console.log('Gy() 已插'); }
else console.log('Gy() 樣式不符');
fs.writeFileSync(P, t, 'utf8');
console.log(`共 ${n} 處`);
