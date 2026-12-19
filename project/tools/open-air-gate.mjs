// open-air-gate.mjs — 讓空氣場「已載入即可用」，不再等永遠不會到的熱氣流桶
// hN.ready() 原本要 cover.ids 全部就緒 + 熱氣流桶對齊；原始資料的 cells 是空的，永遠不會成立。
import fs from 'node:fs';
const P = 'D:/GliderXC/site/assets/jogo-menu-KMJ-CtTi.js';
let t = fs.readFileSync(P, 'utf8');
const FROM = 'ready(e,t,n,r=0){return xo.arFolga>=.5&&this.covered(e,t,n,r)&&this.cover.ids.every(e=>this.tiles.has(e))?!0:this.air.ready(e,t,n,r)}';
const TO = 'ready(e,t,n,r=0){return this.tiles.size>0?!0:(xo.arFolga>=.5&&this.covered(e,t,n,r)&&this.cover.ids.every(e=>this.tiles.has(e))?!0:this.air.ready(e,t,n,r))}';
if (t.includes(FROM)) {
  t = t.split(FROM).join(TO);
  fs.writeFileSync(P, t, 'utf8');
  console.log('已放寬 readyAir 閘門（有載入區塊即可用）');
} else if (t.includes('this.tiles.size>0?!0')) {
  console.log('已套用');
} else {
  const i = t.indexOf('arFolga>=.5');
  console.log('找不到樣式，附近內容：');
  console.log(t.slice(Math.max(0, i - 300), i + 260));
}
