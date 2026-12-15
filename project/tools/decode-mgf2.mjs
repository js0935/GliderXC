// decode-mgf2.mjs — 續解 MGF1：印出 64..256 的欄位，並找出可能的資料段
import fs from 'node:fs';
const DATA = 'D:/GliderXC/site/_data';
const js = fs.readFileSync('D:/GliderXC/site/assets/jogo-comum-jEr9RU_W.js', 'utf8');
const dt = js.match(/Dt=\{([^}]*)\}/)[1];
const dtOf = k => {
  const m = dt.match(new RegExp('[`"]' + k.replace(/\//g, '\\/') + '[`"]:`([0-9a-f]{64})`'));
  return m ? m[1] : null;
};
const B = 'regions/queimado';
const cat = JSON.parse(fs.readFileSync(`${DATA}/${dtOf(B).slice(0, 20)}/catalog/${B}.json`, 'utf8')).files;
const key = 'world/fino/blocos/1_2.mgf';
const buf = fs.readFileSync(`${DATA}/${cat[key]}/${B}/${key}`);
console.log('size', buf.length);
console.log('--- u32 @4..96 ---');
const u32s = [];
for (let o = 4; o < 96; o += 4) u32s.push(`${o}:${buf.readUInt32LE(o)}`);
console.log(u32s.join(' '));
console.log('--- f64 @16..160 ---');
const ds = [];
for (let o = 16; o <= 160; o += 8) ds.push(`${o}:${buf.readDoubleLE(o).toFixed(3)}`);
console.log(ds.join(' '));
// 找 float32 高度陣列：掃描 offset，看是否為連續合理高程
const N = 732;
for (const off of [64, 72, 80, 88, 96, 104, 112, 120, 128, 136, 144, 152, 160, 168, 176, 192, 208, 224, 256]) {
  let ok = 0, mn = 1e9, mx = -1e9;
  for (let i = 0; i < 400; i++) {
    const v = buf.readFloatLE(off + i * 4);
    if (Number.isFinite(v) && v > -200 && v < 4000) { ok++; if (v < mn) mn = v; if (v > mx) mx = v; }
  }
  if (ok > 380) console.log(`offset ${off}: 看起來像 float32 高度（${mn.toFixed(1)}–${mx.toFixed(1)}）`);
}
console.log('預期節點數', N * N, '→ float32', N * N * 4, 'bytes；檔案剩餘', buf.length - 64);
