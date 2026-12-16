// expose-air.mjs — 把建好的 air 掛到 window，方便在瀏覽器裡查熱氣流分佈
import fs from 'node:fs';
const P = 'D:/GliderXC/site/assets/jogo-menu-uMYaKk92.js';
let t = fs.readFileSync(P, 'utf8');
const FROM = 'this.adjusted={from:t,adjust:this.adjust,model:e.model},r=e.air;';
const TO = 'this.adjusted={from:t,adjust:this.adjust,model:e.model},r=e.air,window.__air=r,window.__terrain=this.options.terrain,window.__startTime=this.picker&&this.picker.choice&&this.picker.choice.startTime;';
if (t.includes(FROM)) { t = t.replace(FROM, TO); fs.writeFileSync(P, t, 'utf8'); console.log('已掛 window.__air'); }
else console.log('樣式不符');
