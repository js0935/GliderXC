// dbg-dt2.mjs — 單獨驗證 Dt 物件字面值的語法
import fs from 'node:fs';
const B = fs.readFileSync('D:/GliderXC/site/assets/jogo-comum-4y-ItrbV.js', 'utf8');
const start = B.indexOf('Dt={') + 3;
// 手動配對大括號
let depth = 0, end = -1;
for (let i = start; i < B.length; i++) {
  const c = B[i];
  if (c === '{') depth++;
  else if (c === '}') { depth--; if (depth === 0) { end = i + 1; break; } }
}
const lit = B.slice(start, end);
console.log('Dt 長度', lit.length, '結尾', JSON.stringify(lit.slice(-80)));
try {
  const obj = eval('(' + lit + ')');
  console.log('eval OK，鍵數', Object.keys(obj).length);
} catch (e) {
  console.log('eval 失敗:', e.message);
}
