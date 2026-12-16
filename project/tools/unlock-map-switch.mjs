// unlock-map-switch.mjs — 讓「飛行」分頁可以真正切換到選定的地圖/起飛場
// 原本 researchFly 只有在 p() 為真時才提供（p() 需要 Pc.size>0，地區套件未預載時永遠 false）
import fs from 'node:fs';
const P = 'D:/GliderXC/site/assets/main-kVQuawoa.js';
let t = fs.readFileSync(P, 'utf8');
const before = t;
if (t.includes('researchFly:p()?oe:void 0')) {
  t = t.replace('researchFly:p()?oe:void 0', 'researchFly:oe');
  console.log('已改寫 researchFly:oe');
} else if (t.includes('researchFly:oe')) {
  console.log('researchFly 已是 oe，無需變更');
} else {
  const m = t.match(/researchFly:[^,}]+/);
  console.log('找不到預期樣式，實際:', m ? m[0] : '(無)');
}
if (t !== before) fs.writeFileSync(P, t, 'utf8');
