// instrument-air-provider.mjs — 在 nN.provider() 印出三個就緒條件與差異
import fs from 'node:fs';
const P = 'D:/GliderXC/site/assets/jogo-menu-AUj1-XpC.js';
let t = fs.readFileSync(P, 'utf8');
const FROM = 'i=n.xMin===r.west&&n.yMin===r.south&&n.xMax===r.east&&n.yMax===r.north&&JSON.stringify(e.thermals.options)===this.index.perfil&&JSON.stringify(e.day)===this.day';
const TO = 'i=(function(){let a=n.xMin===r.west&&n.yMin===r.south&&n.xMax===r.east&&n.yMax===r.north,b=JSON.stringify(e.thermals.options)===this.index.perfil,c=JSON.stringify(e.day)===this.day;console.log("[AIR] bounds="+a+" opts="+b+" day="+c);if(!a)console.log("[AIR] bounds",n.xMin,n.yMin,n.xMax,n.yMax,"vs",r.west,r.south,r.east,r.north);if(!b)console.log("[AIR] opts e=",JSON.stringify(e.thermals.options).slice(0,300),"| perfil=",String(this.index.perfil).slice(0,300));if(!c)console.log("[AIR] day e=",JSON.stringify(e.day).slice(0,300),"| this=",String(this.day).slice(0,300));return a&&b&&c}).call(this)';
if (t.includes(FROM)) {
  t = t.split(FROM).join(TO);
  fs.writeFileSync(P, t, 'utf8');
  console.log('已插入 [AIR] 診斷');
} else if (t.includes('[AIR] bounds=')) {
  console.log('已存在');
} else {
  const i = t.indexOf('JSON.stringify(e.thermals.options)===this.index.perfil');
  console.log('找不到樣式，附近：');
  console.log(t.slice(Math.max(0, i - 300), i + 200));
}
