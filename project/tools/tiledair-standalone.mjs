// tiledair-standalone.mjs — 讓 tiledAir 不需要 tiled（避開 fino 驗證，但仍載入 world/ar 風場）
import fs from 'node:fs';
const DIR = 'D:/GliderXC/site/assets';
let a = 0, b = 0;
for (const f of fs.readdirSync(DIR)) {
  if (!f.endsWith('.js')) continue;
  const p = `${DIR}/${f}`;
  let t = fs.readFileSync(p, 'utf8');
  const before = t;
  // 1) 驗證器：拿掉「必須有 tiled」的條件
  t = t.split('((o.tiledAir!==!0||!l.assets.tiled)&&K(`assets.tiledAir`)').join('(o.tiledAir!==!0&&K(`assets.tiledAir`)');
  if (t !== before) a++;
  // 2) 地圖定義：移除 tiled，保留 tiledAir
  const b2 = t;
  t = t.split(',tiled:!0,tiledAir:!0').join(',tiledAir:!0');
  if (t !== b2) b++;
  if (t !== before) fs.writeFileSync(p, t, 'utf8');
}
console.log(`驗證器修改 ${a} 檔；tiled 移除 ${b} 檔`);
