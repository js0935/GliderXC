// set-default-day.mjs — 預設日期改成 base bucket 實際存在的 2026-09-16（原本 2022-09-24 沒有 day 套件 → 沒有風）
import fs from 'node:fs';
const DIR = 'D:/GliderXC/site/assets';
let n = 0;
for (const f of fs.readdirSync(DIR)) {
  if (!f.endsWith('.js')) continue;
  const p = `${DIR}/${f}`;
  let t = fs.readFileSync(p, 'utf8');
  const before = t;
  t = t.split('defaults:{day:`2022-09-24`').join('defaults:{day:`2026-09-16`');
  t = t.split('day:`2022-09-24`,dayStatus').join('day:`2026-09-16`,dayStatus');
  if (t !== before) { fs.writeFileSync(p, t, 'utf8'); n++; console.log(f); }
}
console.log(`預設日期修改 ${n} 個檔`);
