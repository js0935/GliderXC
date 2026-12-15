// analyze-cd.mjs — 分析 C / D 段與 A 段的數值關係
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
const A = (i, j) => buf.readInt16LE(oA + (j * N + i) * 2);
const C = (i, j) => buf.readInt16LE(oC + (j * RN + i) * 2);
const D = (i, j) => buf.readInt16LE(oD + (j * N + i) * 2);

console.log('  i   j |    A(2i,2j)   C(i,j)   D(2i,2j) | A/256  C-A');
for (const [i, j] of [[0,0],[10,10],[50,50],[100,100],[180,180],[200,150],[300,300],[360,360],[50,300],[300,50],[120,240],[240,120]]) {
  const a = A(i * 2, j * 2), c = C(i, j), d = D(i * 2, j * 2);
  console.log(`${String(i).padStart(3)} ${String(j).padStart(3)} | ${String(a).padStart(11)} ${String(c).padStart(8)} ${String(d).padStart(10)} | ${(a / 256).toFixed(2).padStart(7)} ${String(c - a).padStart(7)}`);
}

// 檢驗假設：C = A 的某種量化
let eq = 0, c256 = 0, cMinusA = new Map();
for (let j = 0; j < RN; j++) for (let i = 0; i < RN; i++) {
  const a = A(i * 2, j * 2), c = C(i, j);
  if (c === a) eq++;
  if (c === (a >> 8) << 8) c256++;
  const d = c - a;
  cMinusA.set(d, (cMinusA.get(d) || 0) + 1);
}
console.log(`\nC===A: ${eq}/${RN * RN}   C===(A>>8)<<8: ${c256}/${RN * RN}`);
const top = [...cMinusA.entries()].sort((a, b) => b[1] - a[1]).slice(0, 8);
console.log('C-A 最常見差值:', top.map(([v, n]) => `${v}×${n}`).join(' '));

// D 段：與 A 的差
const dStat = new Map();
let dZero = 0;
for (let j = 0; j < N; j += 3) for (let i = 0; i < N; i += 3) {
  const a = A(i, j), d = D(i, j);
  if (d === 0) dZero++;
  const k = d - a;
  dStat.set(k, (dStat.get(k) || 0) + 1);
}
const dTop = [...dStat.entries()].sort((a, b) => b[1] - a[1]).slice(0, 8);
console.log('D-A 最常見差值:', dTop.map(([v, n]) => `${v}×${n}`).join(' '));
console.log('D 為 0 的比例（抽樣）:', (dZero / (Math.ceil(N / 3) * Math.ceil(N / 3)) * 100).toFixed(1) + '%');
