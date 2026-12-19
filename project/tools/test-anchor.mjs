import fs from 'node:fs';
const c = fs.readFileSync('D:/GliderXC/site/assets/jogo-menu-AUj1-XpC.js', 'utf8');
const a = 'destaques:{"pt-BR":[`Voo muito mais liso no celular`,`Menu mais rapido, e o celular em pe`],en:';
console.log('index:', c.indexOf(a));
const i = c.indexOf('Voo muito mais liso');
console.log('實際片段:', JSON.stringify(c.slice(i - 40, i + 130)));
