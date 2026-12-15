// i18n-polish2.mjs — 新聞 destaques 補 zh（用內容比對，避開重音差異）
import fs from 'node:fs';
const JM = 'D:/GliderXC/site/assets/jogo-menu-yoPJTj7U.js';
let c = fs.readFileSync(JM, 'utf8');

const ZH = {
  'Voo muito mais liso': 'zh:[`手機上飛行更順暢`,`選單更快，手機直放也能用`],',
  'Lagoa da Conceição vira rampa': 'zh:[`Lagoa da Conceição 開放為起飛場`,`新天空、原生鳥類與降落輔助`],',
  'Modo foto e câmera': 'zh:[`飛行中的拍照模式與座艙視角`,`每週挑戰與落地動畫勝利`],'
};

let n = 0;
c = c.replace(/destaques:\{"pt-BR":\[[^\]]*\],/g, (m) => {
  if (m.includes('zh:[')) return m;                       // 已補過
  for (const [key, zh] of Object.entries(ZH)) {
    if (m.includes(key)) { n++; return m + zh; }
  }
  return m;
});
fs.writeFileSync(JM, c, 'utf8');
console.log(`新聞：已補 ${n} 則`);
