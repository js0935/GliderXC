// decode-mgf.mjs — 解析 MGF1 標頭（找出 cell/x0/y0/nx/ny 與高度陣列位置）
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
console.log('檔案', buf.length, 'bytes');
console.log('magic', buf.toString('ascii', 0, 4));
for (const off of [4, 8, 12, 16, 20, 24, 28, 32, 36, 40, 44, 48, 52, 56, 60]) {
  const u = buf.readUInt32LE(off);
  const i = buf.readInt32LE(off);
  let d = null;
  try { d = buf.readDoubleLE(off); } catch {}
  const f = (() => { try { return buf.readFloatLE(off); } catch { return null; } })();
  console.log(`@${off}  u32=${u}  i32=${i}  f32=${f?.toFixed?.(4)}  f64=${d?.toFixed?.(4)}`);
}
