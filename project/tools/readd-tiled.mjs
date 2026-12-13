// readd-tiled.mjs — 把 tiled 一起加回（tiledAir 必須搭配 tiled 才有效）
import fs from 'node:fs';
const DIR = 'D:/GliderXC/site/assets';
const NEEDLE = 'assets:{region:`regions/queimado`,models:`models`,tiledAir:!0}';
const REPL = 'assets:{region:`regions/queimado`,models:`models`,tiled:!0,tiledAir:!0}';
let n = 0;
for (const f of fs.readdirSync(DIR)) {
  if (!f.endsWith('.js')) continue;
  const p = `${DIR}/${f}`;
  let t = fs.readFileSync(p, 'utf8');
  if (!t.includes(NEEDLE)) continue;
  t = t.split(NEEDLE).join(REPL);
  fs.writeFileSync(p, t, 'utf8');
  n++;
}
console.log(`已加回 tiled：${n} 個檔`);
