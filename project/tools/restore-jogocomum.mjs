// restore-jogocomum.mjs — 還原 jogo-comum 並重新套用賽嘉變更（oq 任務＋Dt 條目）
import fs from 'node:fs';
import path from 'node:path';

const ROOT = path.resolve(import.meta.dirname, '..', '..');
const SITE = path.join(ROOT, 'site');
const TARGET = `${SITE}/assets/jogo-comum-4y-ItrbV.js`;
const RESTORE = 'D:/GliderXC/build/jogo-comum-restore.js';

let js = fs.readFileSync(RESTORE, 'utf8');

// 1) oq 賽嘉任務
if (!js.includes('saijia-livre')) {
  const task = '{id:`saijia-livre`,name:`Voo em Sai Jia`,region:`sintetico`,description:``,steps:[{kind:`launch`,id:`sintetico-rampa`,name:`Rampa Sai Jia`,lat:22.785,lon:120.655,source:``,action:`Decolar`,elevation:825},{kind:`landing`,id:`saijia-campo`,name:`Campo de Sai Jia`,lat:22.775,lon:120.648,source:``,action:`Pousar`,elevation:324}]}';
  js = js.replace('var oq=[', 'var oq=[' + task + ',');
  console.log('oq：已加 saijia-livre');
}

// 2) Dt 條目（sintetico 三個 bucket，hash 取自 rebuild-sintetico 產物）
const entries = {
  'research/sintetico': '11eab83bba72f2642b72cb6c9d9ff83fb635d0d7713740923f8cea99d08fc024',
  'research/sintetico/regions/queimado': 'd71dfc7d7e947370fbcb17752c47773aae191304c671d908f7599f074cc9dc6f',
  'research/sintetico/days/2026-09-16': '5e6ad40fe33ec471da615f1dd10077abac1d406cbe5443ed71669b12359e49f5'
};
// 驗證 catalog 存在
for (const [k, h] of Object.entries(entries)) {
  const p = `${SITE}/_data/${h.slice(0, 20)}/catalog/${k}.json`;
  if (!fs.existsSync(p)) console.log(`警告：catalog 不存在 ${k}`);
}
const ins = Object.entries(entries)
  .filter(([k]) => !js.includes('`' + k + '`') && !js.includes('"' + k + '"'))
  .map(([k, h]) => `\`${k}\`:\`${h}\``)
  .join(',');
if (ins) {
  js = js.replace(/(var Et=`[^`]*`,Dt=\{)/, `$1${ins},`);
  console.log('Dt：已加 sintetico 條目');
} else console.log('Dt：已有');

fs.writeFileSync(TARGET, js, 'utf8');
console.log('已寫回 jogo-comum');
