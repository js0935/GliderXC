// instrument-air5.mjs — 在 jogo-menu 的 prepare() 記錄 worker 建出的 air 內容
import fs from 'node:fs';
const P = 'D:/GliderXC/site/assets/jogo-menu-WZlzL_YG.js';
let t = fs.readFileSync(P, 'utf8');
let n = 0;
const FROM = 'try{let e=await this.airWorker.build(this.options.terrain,t,this.adjust);this.adjusted={from:t,adjust:this.adjust,model:e.model},r=e.air}';
const TO = 'try{let e=await this.airWorker.build(this.options.terrain,t,this.adjust);this.adjusted={from:t,adjust:this.adjust,model:e.model},r=e.air;try{let __th=r&&(r.thermals??r.thermal),__a=Array.isArray(__th)?__th:null;console.log(`[AIR5] build ok day=${r&&r.day&&(r.day.label??r.day)} thermalArr=${__a?__a.length:typeof __th} keys=${r?Object.keys(r).slice(0,12).join(`,`):`-`} first=${__a&&__a[0]?JSON.stringify({id:__a[0].id,px:__a[0].pathX&&__a[0].pathX[0],py:__a[0].pathY&&__a[0].pathY[0],birth:__a[0].birth,death:__a[0].death,rise:__a[0].riseSpeed,foot:__a[0].foot}):`-`} start=${this.picker&&this.picker.choice&&this.picker.choice.startTime}`)}catch(__e){console.log(`[AIR5] log err `+__e.message)}}';
if (t.includes(FROM)) { t = t.replace(FROM, TO); n++; console.log('prepare() 已插'); }
else console.log('prepare() 樣式不符');

// 也把 catch 的訊息印出來
const C_FROM = 'catch(e){console.warn(`Ar em segundo plano indisponível:`,e),r=Gy(this.options.terrain,this.dayModel??t,I.air,1,su())}';
const C_TO = 'catch(e){console.log(`[AIR5] build FAILED: `+(e&&e.message)),console.warn(`Ar em segundo plano indisponível:`,e),r=Gy(this.options.terrain,this.dayModel??t,I.air,1,su()),console.log(`[AIR5] sync fallback thermals=`+(r&&r.thermals?r.thermals.length:`-`))}';
if (t.includes(C_FROM)) { t = t.replace(C_FROM, C_TO); n++; console.log('catch 已插'); }
else console.log('catch 樣式不符');
fs.writeFileSync(P, t, 'utf8');
console.log(`共 ${n} 處`);
