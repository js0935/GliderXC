// drop-cambirela.mjs — 移除 cambirela 條目
// cambirela 是 `{...Fp, ...}` 展開出來的第二個巴西起飛場；Fp 改成賽嘉（台灣範圍）後，
// 它的巴西座標就落在範圍外，引擎在啟動時驗證所有地區 → `rampa fora da região`，整個 App 卡在載入畫面。
import fs from 'node:fs';
const P = 'D:/GliderXC/site/assets/abertura-4JUVf9UJ.js';
let t = fs.readFileSync(P, 'utf8');
const key = '"cambirela.json":';
const i = t.indexOf(key);
if (i < 0) { console.log('沒有 cambirela 條目'); process.exit(0); }
let d = 0, j = t.indexOf('{', i), end = -1;
for (; j < t.length; j++) {
  if (t[j] === '{') d++;
  else if (t[j] === '}') { d--; if (d === 0) { end = j + 1; break; } }
}
const start = i > 0 && t[i - 1] === ',' ? i - 1 : i;
t = t.slice(0, start) + t.slice(end);
fs.writeFileSync(P, t, 'utf8');
console.log('已移除 cambirela 條目');
