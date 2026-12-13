// drop-tiled.mjs — 移除地圖定義的 tiled / tiledAir，讓引擎不走預烘焙細部網格路線
// 驗證器只禁止「存在但不是 true」，欄位不存在是合法的 → 引擎改用 height.bin + relevo。
import fs from 'node:fs';
const DIR = 'D:/GliderXC/site/assets';
let touched = 0;
for (const f of fs.readdirSync(DIR)) {
  if (!f.endsWith('.js')) continue;
  const p = `${DIR}/${f}`;
  let t = fs.readFileSync(p, 'utf8');
  const before = t;
  t = t.split(',tiled:!0,tiledAir:!0').join('');
  t = t.split(',tiled:!0').join('');
  t = t.split(',tiledAir:!0').join('');
  if (t !== before) { fs.writeFileSync(p, t, 'utf8'); touched++; console.log(f); }
}
console.log(`已移除 tiled/tiledAir：${touched} 個檔`);
