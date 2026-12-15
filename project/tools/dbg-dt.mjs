// dbg-dt.mjs — 比對目前 bundle 與 APK 原始檔在 Dt 附近的差異
import fs from 'node:fs';
const A = fs.readFileSync('D:/GliderXC/build/jogo-comum-restore.js', 'utf8');
const B = fs.readFileSync('D:/GliderXC/site/assets/jogo-comum-cjBvasPn.js', 'utf8');
const iA = A.indexOf('var Et=');
const iB = B.indexOf('var Et=');
console.log('原始長度', A.length, '目前長度', B.length);
// 找第一個差異
let i = 0;
while (i < Math.min(A.length, B.length) && A[i] === B[i]) i++;
console.log('第一個差異位置', i);
console.log('原始:', JSON.stringify(A.slice(i - 40, i + 120)));
console.log('目前:', JSON.stringify(B.slice(i - 40, i + 120)));
// Dt 區塊
const mB = B.match(/Dt=\{[\s\S]{0,4000}?\},Ot=/);
console.log('--- 目前 Dt 開頭 ---');
console.log(mB ? mB[0].slice(0, 600) : '(找不到)');
