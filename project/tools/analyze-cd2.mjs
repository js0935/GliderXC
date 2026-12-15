// analyze-cd2.mjs — 進一步驗證 C/D 的編碼假設
import fs from 'node:fs';
const DATA = 'D:/GliderXC/site/_data';
const js = fs.readFileSync('D:/GliderXC/site/assets/jogo-comum-0JzNk2bE.js', 'utf8');
const dt = js.match(/Dt=\{([^}]*)\}/)[1];
const dtOf = k => {
  const m = dt.match(new RegExp('[`"]' + k.replace(/\//g, '\\/') + '[`"]:`([0-9a-f]{64})`'));
  return m ? m[1] : null;
};
const B = 'regions/queimado';
const cat = JSON.parse(fs.readFileSync(`${DATA}/${dtOf(B).slice(0, 20)}/catalog/${B}.json`, 'utf8')).files;
const key = 'world/fino/blocos/1_1.mgf';
const buf = fs.readFileSync(`${DATA}/${cat[key]}/${B}/${key}`);
const N = 733, CN = 247, RN = 361;
const oA = 88, oB = oA + N * N * 2, oC = oB + CN * CN, oD = oC + RN * RN * 2;

// 1) C 是否為「高度差」：C 與相鄰節點差分比較
const C = (i, j) => buf.readInt16LE(oC + (j * RN + i) * 2);
console.log('C 前 12 值（第一列）:', Array.from({ length: 12 }, (_, i) => C(i, 0)).join(' '));
console.log('C 第一欄:', Array.from({ length: 12 }, (_, j) => C(0, j)).join(' '));
let cMin = 1e9, cMax = -1e9;
for (let k = 0; k < RN * RN; k++) { const v = buf.readInt16LE(oC + k * 2); if (v < cMin) cMin = v; if (v > cMax) cMax = v; }
console.log(`C 全域範圍 ${cMin}–${cMax}`);

// 2) C 是否為「高度 / 某常數」
const A = (i, j) => buf.readInt16LE(oA + (j * N + i) * 2);
let best = null;
for (const k of [1, 2, 4, 8, 16, 32, 64, 128, 256]) {
  let err = 0, n = 0;
  for (let j = 0; j < RN; j += 7) for (let i = 0; i < RN; i += 7) { err += Math.abs(C(i, j) - Math.round(A(i * 2, j * 2) / k)); n++; }
  const avg = err / n;
  if (!best || avg < best.avg) best = { k, avg };
  console.log(`A/${k} vs C：平均誤差 ${avg.toFixed(1)}`);
}
console.log('最佳比例:', JSON.stringify(best));

// 3) D 段以兩個 int8 解讀
const D = (i, j) => buf.readInt16LE(oD + (j * N + i) * 2);
const pairs = [];
for (let j = 0; j < 40; j += 4) for (let i = 0; i < 40; i += 4) {
  const v = D(i, j);
  pairs.push(`(${v & 0xff},${(v >> 8) & 0xff})`);
}
console.log('D 以 (lo,hi) uint8 解讀:', pairs.slice(0, 16).join(' '));

// 4) D 是否為法線：檢查是否有 |n| 固定的結構
let near = 0, tot = 0;
for (let k = 0; k < N * N; k += 37) {
  const v = buf.readInt16LE(oD + k * 2);
  const lo = v & 0xff, hi = (v >> 8) & 0xff;
  const nx = (lo - 128) / 127, ny = (hi - 128) / 127;
  const len = Math.hypot(nx, ny);
  if (len <= 1.01) near++;
  tot++;
}
console.log(`D 解為 (int8-128)/127 的 2D 法線：|n|<=1 的比例 ${(near / tot * 100).toFixed(1)}%`);
