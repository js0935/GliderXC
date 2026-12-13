// i18n-polish.mjs — 補齊介面中文化：新聞、升降儀模式、部分翻譯提示
import fs from 'node:fs';

const JM = 'D:/GliderXC/site/assets/jogo-menu-BYlvFfzl.js';
let c = fs.readFileSync(JM, 'utf8');
let n = 0;

// ---------- 1) 新聞（3 則）：加 zh ----------
const news = [
  {
    anchor: 'destaques:{"pt-BR":[`Voo muito mais liso no celular`,`Menu mais rapido, e o celular em pe`],en:',
    zh: 'zh:[`手機上飛行更順暢`,`選單更快，手機直放也能用`],'
  },
  {
    anchor: 'destaques:{"pt-BR":[`Lagoa da Conceicao vira rampa`,`Ceu novo, aves nativas e ajuda de pouso`],en:',
    zh: 'zh:[`Lagoa da Conceição 開放為起飛場`,`新天空、原生鳥類與降落輔助`],'
  },
  {
    anchor: 'destaques:{"pt-BR":[`Modo foto e camera de cockpit no voo`,`Desafio da semana e vitoria animada no pouso`],en:',
    zh: 'zh:[`飛行中的拍照模式與座艙視角`,`每週挑戰與落地動畫勝利`],'
  }
];
for (const it of news) {
  if (!c.includes(it.anchor)) { console.log('新聞錨點不符：' + it.anchor.slice(0, 40)); continue; }
  if (c.includes(it.zh)) { console.log('新聞已補過'); continue; }
  c = c.replace(it.anchor, it.anchor.replace('en:', it.zh + 'en:'));
  n++; console.log('新聞：已加 zh');
}

// ---------- 2) 升降儀模式：加 zh + 條件 ----------
if (!c.includes('zh:{label:`升降儀模式`')) {
  const anchor = 'de:{label:`Variometermodell`';
  const i = c.indexOf(anchor);
  if (i >= 0) {
    // 找到 de 物件的結尾（} 後接 , 或 }）
    const zhEntry = 'zh:{label:`升降儀模式`,classic:`Flymaster`,musical:`音樂`,classicHelp:`經典：嗶聲、爬升前音與下沉警報。`,musicalHelp:`爬升時五聲音階，下沉時低音。`},';
    c = c.slice(0, i) + zhEntry + c.slice(i);
    n++; console.log('vario：已加 zh 字典');
  } else console.log('vario 錨點不符');
} else console.log('vario 已有 zh');

const condOld = 't===`en`||t===`es`||t===`fr`||t===`de`?dm[t]:dm[`pt-BR`]';
const condNew = 't===`en`||t===`es`||t===`fr`||t===`de`||t===`zh`?dm[t]:dm[`pt-BR`]';
if (c.includes(condOld)) { c = c.replace(condOld, condNew); n++; console.log('vario 條件：已含 zh'); }
else console.log('vario 條件錨點不符（可能已改）');

// ---------- 3) 部分翻譯提示：zh 已完整，不顯示 ----------
const parOld = 'e!==`pt-BR`&&e!==`ja`&&t.push(L(`idioma.parcial`';
const parNew = 'e!==`pt-BR`&&e!==`ja`&&e!==`zh`&&t.push(L(`idioma.parcial`';
if (c.includes(parOld)) { c = c.replace(parOld, parNew); n++; console.log('部分翻譯提示：zh 已排除'); }
else console.log('部分翻譯提示錨點不符（可能已改）');

fs.writeFileSync(JM, c, 'utf8');
console.log(`完成：${n} 處`);
