// mapas-saijia.mjs — 把 santa-catarina 的 mapas 換成只有賽嘉一個起飛場（移除巴西的 Canelinha/Lagoa/Praia Mole）
import fs from 'node:fs';
const P = 'D:/GliderXC/site/assets/santa-catarina-D9mumDs3.js';
if (!fs.existsSync(`${P}.bak`)) fs.copyFileSync(P, `${P}.bak`);
const content =
  'var e={versao:1,regiao:`santa-catarina`,mapas:[' +
  '{id:`saijia`,nome:`mapas.florianopolis.nome`,sub:`mapas.florianopolis.sub`,' +
  'rampas:[`rampa`],dias:[`2026-09-16`],padrao:`2026-09-16`,' +
  'padraoPorRampa:{"rampa":`2026-09-16`}}' +
  ']};export{e as default};\n';
fs.writeFileSync(P, content, 'utf8');
console.log('已改寫 santa-catarina-D9mumDs3.js（單一起飛場 rampa）');
console.log(content);
