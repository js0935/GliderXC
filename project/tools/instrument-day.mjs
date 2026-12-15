// instrument-day.mjs — 在 dse() 入口印出日期描述子的形狀（source/day/model）
import fs from 'node:fs';
const P = 'D:/GliderXC/site/assets/jogo-menu-yoPJTj7U.js';
let t = fs.readFileSync(P, 'utf8');
const FROM = 'function dse(e,t,n,r,i={},a=!0){if(t.source===`modelo`)';
const TO = 'function dse(e,t,n,r,i={},a=!0){console.log("[DAY2] src="+(t&&t.source)+" day="+(t&&t.day?"Y":"N")+" model="+(t&&t.model?"Y":"N")+" keys="+(t?Object.keys(t).join(","):"null"));if(t.source===`modelo`)';
if (t.includes(FROM)) {
  t = t.split(FROM).join(TO);
  fs.writeFileSync(P, t, 'utf8');
  console.log('已插入 [DAY2] 診斷');
} else if (t.includes('[DAY2]')) {
  console.log('已存在');
} else {
  console.log('找不到樣式');
}
