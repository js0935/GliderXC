// peek-fino-sections.mjs — 看原塊 B/C/D 段的統計，推用途
import fs from 'node:fs';
const DATA = 'D:/GliderXC/site/_data';
const js = fs.readFileSync('D:/GliderXC/site/assets/jogo-comum-Z7LvalcD.js', 'utf8');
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
console.log(`size=${buf.length}  A@${oA} B@${oB} C@${oC} D@${oD}  D 結束=${oD + N * N * 2}`);

const stat = (label, get, n) => {
  const hist = new Map();
  let mn = 1e9, mx = -1e9;
  for (let i = 0; i < n; i++) {
    const v = get(i);
    if (v < mn) mn = v; if (v > mx) mx = v;
    hist.set(v, (hist.get(v) || 0) + 1);
  }
  const top = [...hist.entries()].sort((a, b) => b[1] - a[1]).slice(0, 6);
  console.log(`${label}: 範圍 ${mn}–${mx}，最常見 ${top.map(([v, c]) => `${v}×${c}`).join(' ')}`);
};
stat('A 高度', i => buf.readInt16LE(oA + i * 2), N * N);
stat('B 覆蓋', i => buf[oB + i], CN * CN);
stat('C 地形', i => buf.readInt16LE(oC + i * 2), RN * RN);
stat('D 接觸', i => buf.readInt16LE(oD + i * 2), N * N);

// A 與 D 是否相同
let same = 0;
for (let i = 0; i < N * N; i++) if (buf.readInt16LE(oA + i * 2) === buf.readInt16LE(oD + i * 2)) same++;
console.log(`A 與 D 相同的節點：${same}/${N * N} (${(same / (N * N) * 100).toFixed(1)}%)`);
// C 是否為 A 的 2 倍降採樣
let cSame = 0;
for (let j = 0; j < RN; j++) for (let i = 0; i < RN; i++) {
  if (buf.readInt16LE(oC + (j * RN + i) * 2) === buf.readInt16LE(oA + ((j * 2) * N + i * 2) * 2)) cSame++;
}
console.log(`C 與 A 每隔 2 節點相同：${cSame}/${RN * RN} (${(cSame / (RN * RN) * 100).toFixed(1)}%)`);
