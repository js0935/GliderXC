// readd-tiledair.mjs — 只把 tiledAir 加回來（風場用 world/ar），tiled 保持關閉（避免 fino 驗證）
import fs from 'node:fs';
const DIR = 'D:/GliderXC/site/assets';
const NEEDLE = 'assets:{region:`regions/queimado`,models:`models`}';
const REPL = 'assets:{region:`regions/queimado`,models:`models`,tiledAir:!0}';
let n = 0;
for (const f of fs.readdirSync(DIR)) {
  if (!f.endsWith('.js')) continue;
  const p = `${DIR}/${f}`;
  let t = fs.readFileSync(p, 'utf8');
  if (!t.includes(NEEDLE)) continue;
  t = t.split(NEEDLE).join(REPL);
  fs.writeFileSync(p, t, 'utf8');
  n++;
  console.log(f);
}
console.log(`已加回 tiledAir：${n} 個檔`);
