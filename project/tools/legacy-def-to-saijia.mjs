// legacy-def-to-saijia.mjs — 改寫 abertura 裡硬編碼的 legacy 地圖定義 wl（App 真正載入的那張）
import fs from 'node:fs';

const AB = 'D:/GliderXC/site/assets/abertura-A0GX5AKb.js';
const BUNDLE = 'D:/GliderXC/site/assets/jogo-comum-jEr9RU_W.js';
let ab = fs.readFileSync(AB, 'utf8');
let js = fs.readFileSync(BUNDLE, 'utf8');

// ---- 1) wl：硬編碼的 legacy 地圖定義 ----
const at = ab.indexOf('var wl={');
if (at < 0) throw new Error('找不到 var wl=');
let d = 0, end = -1;
for (let i = at + 7; i < ab.length; i++) {
  if (ab[i] === '{') d++;
  else if (ab[i] === '}') { d--; if (d === 0) { end = i + 1; break; } }
}
let wl = ab.slice(at + 7, end);
const before = wl;
const rep = (from, to, tag) => {
  if (!wl.includes(from)) { console.log(`  ⚠ 找不到 ${tag}`); return; }
  wl = wl.replace(from, to);
  console.log(`  ✓ ${tag}`);
};
rep('name:`Morro do Queimado, Santo Amaro da Imperatriz (SC)`', 'name:`賽嘉飛行場`', 'name');
rep('origin:{lat:-27.7175,lon:-48.78}', 'origin:{lat:22.785,lon:120.655}', 'origin');
rep('extentM:{west:-12e3,south:-12e3,east:18400,north:12e3}', 'extentM:{west:-12e3,south:-12e3,east:16800,north:9600}', 'extentM');
rep('timezone:`America/Sao_Paulo`', 'timezone:`Asia/Taipei`', 'timezone');
rep('landing:{lat:-27.6983,lon:-48.7524}', 'landing:{lat:22.7912,lon:120.61758}', 'landing');
rep('defaults:{day:`2022-09-24`,weather:`gfs_seamless`,taskId:`queimado-falso-cume`,missions:[{id:`curta`,taskId:`queimado-morro-agudo`},{id:`media`,taskId:`queimado-morro-dos-quadros`},{id:`inteira`,taskId:`queimado-falso-cume`}],offeredDistances:[`inteira`]}',
  'defaults:{day:`2026-09-16`,weather:`gfs_seamless`,taskId:`queimado-saijia`,missions:[{id:`livre`,taskId:`queimado-saijia`}],offeredDistances:[`livre`]}', 'defaults');
if (wl === before) throw new Error('wl 未變更');
ab = ab.slice(0, at + 7) + wl + ab.slice(end);

// ---- 2) oq：移除所有 region:`queimado` 的任務，換成賽嘉 ----
const removeTask = (src, marker) => {
  let i = src.indexOf(marker);
  while (i >= 0) {
    let depth = 0, j = i;
    for (; j < src.length; j++) {
      if (src[j] === '{') depth++;
      else if (src[j] === '}') { depth--; if (depth === 0) { j++; break; } }
    }
    let cut = j;
    if (src[cut] === ',') cut++;
    src = src.slice(0, i) + src.slice(cut);
    i = src.indexOf(marker);
  }
  return src;
};
let removed = 0;
while (js.includes('region:`queimado`')) {
  const idx = js.indexOf('region:`queimado`');
  // 往前找到這個物件的開頭 `{id:`
  let s = js.lastIndexOf('{id:`', idx);
  let depth = 0, e = -1;
  for (let i = s; i < js.length; i++) {
    if (js[i] === '{') depth++;
    else if (js[i] === '}') { depth--; if (depth === 0) { e = i + 1; break; } }
  }
  let cut = e;
  if (js[cut] === ',') cut++;
  js = js.slice(0, s) + js.slice(cut);
  removed++;
}
console.log(`移除 ${removed} 個 region:queimado 任務`);

const task = '{id:`queimado-saijia`,name:`賽嘉飛行場`,region:`queimado`,description:``,steps:[' +
  '{kind:`launch`,id:`rampa`,name:`賽嘉起飛場`,lat:22.78581,lon:120.65705,source:``,action:`Decolar`,elevation:890},' +
  '{kind:`landing`,id:`saijia-campo`,name:`賽嘉降落場`,lat:22.7912,lon:120.61758,source:``,action:`Pousar`,elevation:64}]}';
if (!js.includes('`queimado-saijia`')) js = js.replace('var oq=[', 'var oq=[' + task + ',');
console.log('已加入 queimado-saijia 任務');

fs.writeFileSync(AB, ab, 'utf8');
fs.writeFileSync(BUNDLE, js, 'utf8');
console.log('已寫回');
