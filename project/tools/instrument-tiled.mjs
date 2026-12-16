// instrument-tiled.mjs — 在地形分塊世界建立的 catch 裡印出真正的錯誤
import fs from 'node:fs';
const P = 'D:/GliderXC/site/assets/jogo-menu-uMYaKk92.js';
let t = fs.readFileSync(P, 'utf8');
const FROM = '}catch(e){throw d.dispose(),e}}constructor(';
const TO = '}catch(e){console.log(`[TILED] fail`,e&&e.message,e&&String(e.stack).slice(0,240));throw d.dispose(),e}}constructor(';
if (t.includes(FROM)) {
  t = t.split(FROM).join(TO);
  fs.writeFileSync(P, t, 'utf8');
  console.log('已插入 [TILED] 記錄點');
} else if (t.includes('[TILED] fail')) {
  console.log('已存在');
} else {
  console.log('找不到樣式，列出附近的 catch：');
  const i = t.indexOf('d.dispose()');
  console.log(t.slice(Math.max(0, i - 200), i + 120));
}
