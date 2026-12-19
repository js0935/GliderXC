// instrument-ar.mjs — 在空氣 runtime 啟動點加 log，確認有沒有被呼叫／為何失敗
import fs from 'node:fs';
const P = 'D:/GliderXC/site/assets/jogo-menu-KMJ-CtTi.js';
let t = fs.readFileSync(P, 'utf8');
const FROM = 'f=!a&&t.assets.tiledAir?await hN.open(t,s):null';
const TO = 'f=!a&&t.assets.tiledAir?(console.log(`[AR] open`,t.assets.region,t.id,!!s),await hN.open(t,s).catch(e=>(console.log(`[AR] fail`,e&&e.message),null))):null';
if (t.includes(FROM)) {
  t = t.split(FROM).join(TO);
  fs.writeFileSync(P, t, 'utf8');
  console.log('已插入 [AR] 記錄點');
} else if (t.includes('[AR] open')) {
  console.log('已存在記錄點');
} else {
  console.log('找不到樣式');
}
