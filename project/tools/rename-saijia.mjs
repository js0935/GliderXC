// rename-saijia.mjs — 把內建地圖的顯示名稱全部換成賽嘉（UI 與 i18n）
import fs from 'node:fs';
const DIR = 'D:/GliderXC/site/assets';
const REPS = [
  ['Morro do Queimado, Santo Amaro da Imperatriz (SC)', '賽嘉飛行場（屏東）'],
  ['Morro do Queimado (SAI)', '賽嘉飛行場'],
  ['Morro do Queimado', '賽嘉飛行場'],
  ['Rampa do Queimado', '賽嘉起飛場'],
  ['Sede da LCVL', '賽嘉降落場'],
  ['LCVL-Lagoa Clube de Voo Livre', '賽嘉飛行場'],
  ['LCVL 俱樂部', '賽嘉降落場'],
  ['LCVL', '賽嘉'],
  ['Queimado', '賽嘉']
];
let n = 0;
for (const f of fs.readdirSync(DIR)) {
  if (!f.endsWith('.js')) continue;
  const p = `${DIR}/${f}`;
  let t = fs.readFileSync(p, 'utf8');
  const before = t;
  for (const [a, b] of REPS) t = t.split(a).join(b);
  if (t !== before) { fs.writeFileSync(p, t, 'utf8'); n++; console.log(f); }
}
console.log(`改名 ${n} 個檔`);
