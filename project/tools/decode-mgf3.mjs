// decode-mgf3.mjs — 找出 MGF1 資料段起點與型別
import fs from 'node:fs';
const DATA = 'D:/GliderXC/site/_data';
const js = fs.readFileSync('D:/GliderXC/site/assets/jogo-comum-CwYuAyj0.js', 'utf8');
const dt = js.match(/Dt=\{([^}]*)\}/)[1];
const dtOf = k => {
  const m = dt.match(new RegExp('[`"]' + k.replace(/\//g, '\\/') + '[`"]:`([0-9a-f]{64})`'));
  return m ? m[1] : null;
};
const B = 'regions/queimado';
const cat = JSON.parse(fs.readFileSync(`${DATA}/${dtOf(B).slice(0, 20)}/catalog/${B}.json`, 'utf8')).files;
const key = 'world/fino/blocos/1_2.mgf';
const buf = fs.readFileSync(`${DATA}/${cat[key]}/${B}/${key}`);

// 找第一個非零位元組的位置（標頭結束）
let firstNZ = -1;
for (let i = 96; i < 4096; i++) if (buf[i] !== 0) { firstNZ = i; break; }
console.log('第一個非零位元組 @', firstNZ);
for (const off of [firstNZ, firstNZ + 4, firstNZ + 8]) {
  const f = [];
  for (let i = 0; i < 8; i++) f.push(buf.readFloatLE(off + i * 4).toFixed(2));
  const i16 = [];
  for (let i = 0; i < 8; i++) i16.push(buf.readInt16LE(off + i * 2));
  console.log(`@${off} f32: ${f.join(' ')}  |  i16: ${i16.join(' ')}`);
}
// 以 float32 檢視 733*733 的高度範圍
const N = 733;
for (const start of [firstNZ, 96, 100, 104, 112, 128]) {
  if (start + N * N * 4 > buf.length) continue;
  let mn = 1e9, mx = -1e9, bad = 0;
  for (let i = 0; i < N * N; i++) {
    const v = buf.readFloatLE(start + i * 4);
    if (!Number.isFinite(v) || v < -500 || v > 9000) bad++;
    else { if (v < mn) mn = v; if (v > mx) mx = v; }
  }
  console.log(`float32 @${start}: 範圍 ${mn.toFixed(1)}–${mx.toFixed(1)}，異常 ${bad}/${N * N}`);
}
// 以 int16 檢視
for (const start of [firstNZ, 96, 100, 104, 112, 128]) {
  if (start + N * N * 2 > buf.length) continue;
  let mn = 1e9, mx = -1e9;
  for (let i = 0; i < N * N; i++) { const v = buf.readInt16LE(start + i * 2); if (v < mn) mn = v; if (v > mx) mx = v; }
  console.log(`int16 @${start}: 範圍 ${mn}–${mx}`);
}
console.log('剩餘可容納:', (buf.length - firstNZ));
console.log('733²×4 =', N * N * 4, ' 733²×2 =', N * N * 2, ' 247² =', 247 * 247, ' 361²×2 =', 361 * 361 * 2);
