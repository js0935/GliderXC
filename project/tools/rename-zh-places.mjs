// rename-zh-places.mjs — 把 zh-Hant 裡殘留的巴西地名換成賽嘉一帶的名字（只改翻譯值，不動 key）
import fs from 'node:fs';
const P = 'D:/GliderXC/site/assets/zh-Hant-XDKf3Hzw.js';
let t = fs.readFileSync(P, 'utf8');
const MAP = [
  ['Canelinha', '賽嘉北嶺'],
  ['Lagoa da Conceição', '賽嘉東谷'],
  ['Cambirela', '賽嘉主峰'],
  ['Falso Cume', '賽嘉假峰'],
  ['Tabuleiro', '賽嘉台地'],
  ['Jomar', '賽嘉西坡'],
  ['Morro Agudo', '大武山'],
  ['AGUDO', '大武山'],
  ['LCVL', '賽嘉'],
  ['Queimado', '賽嘉'],
  ['Florianópolis', '賽嘉']
];
let n = 0;
for (const [a, b] of MAP) {
  const before = t;
  t = t.split(a).join(b);
  if (t !== before) { n++; console.log(`${a} → ${b}`); }
}
fs.writeFileSync(P, t, 'utf8');
console.log(`共 ${n} 組替換`);
