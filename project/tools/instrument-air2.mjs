// instrument-air2.mjs — 在 main 的空氣模型建構點與地形包建構點插診斷
import fs from 'node:fs';
const MAIN = 'D:/GliderXC/site/assets/main-RYkeh63a.js';
let t = fs.readFileSync(MAIN, 'utf8');
let n = 0;

// 1) kd()：當日空氣模型
const K_FROM = 'function kd(e,t=z?.setup??J?.setup??le(ge)){let n=Bt(),r={...n,gain:n.gain*t.air.thermals,width:n.width*(t.air.width??1)};return z?.regional?z.model:q?.airModelFor(e)??a(P.terrain,e,{calibration:S.air,thermals:r})}';
const K_TO = 'function kd(e,t=z?.setup??J?.setup??le(ge)){let n=Bt(),r={...n,gain:n.gain*t.air.thermals,width:n.width*(t.air.width??1)};let __m=z?.regional?z.model:q?.airModelFor(e)??a(P.terrain,e,{calibration:S.air,thermals:r});try{let __th=__m&&(__m.thermals??__m.thermal);console.log(`[AIR2] kd day=${e&&(e.date??e)} regional=${!!z?.regional} model=${__m?`Y`:`N`} keys=${__m?Object.keys(__m).join(`,`):`-`} th=${__th?JSON.stringify(__th).slice(0,240):`-`}`)}catch(__e){console.log(`[AIR2] kd log err `+__e.message)}return __m}';
if (t.includes(K_FROM)) { t = t.replace(K_FROM, K_TO); n++; console.log('kd() 已插'); }
else console.log('kd() 樣式不符（可能已插）');

// 2) 地形包建構：P = C ? await Pe(C) : await lt(Sl,{hires:!se,reliefWind:!1})
const T_FROM = 'if(P=C?await Pe(C):await lt(Sl,{hires:!se,reliefWind:!1}),';
const T_TO = 'if(P=C?await Pe(C):await lt(Sl,{hires:!se,reliefWind:!1}),console.log(`[AIR2] terrain tiled=${se} regional=${!!C} reliefWind=${!!P?.terrain?.reliefWind} meta=${P?.meta?Object.keys(P.meta).join(`,`):`-`} terrainKeys=${P?.terrain?Object.keys(P.terrain).join(`,`):`-`}`),';
if (t.includes(T_FROM)) { t = t.replace(T_FROM, T_TO); n++; console.log('地形包 已插'); }
else console.log('地形包 樣式不符（可能已插）');

fs.writeFileSync(MAIN, t, 'utf8');
console.log(`共 ${n} 處`);
