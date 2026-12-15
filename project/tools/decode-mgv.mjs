// decode-mgv.mjs — 解析 MGV1 標頭與分段邊界（驗證假設）
import fs from 'node:fs';
const DATA = 'D:/GliderXC/site/_data';
const js = fs.readFileSync('D:/GliderXC/site/assets/jogo-comum-Gy6qNQcZ.js', 'utf8');
const dt = js.match(/Dt=\{([^}]*)\}/)[1];
const dtOf = k => {
  const m = dt.match(new RegExp('[`"]' + k.replace(/\//g, '\\/') + '[`"]:`([0-9a-f]{64})`'));
  return m ? m[1] : null;
};
const B = 'regions/queimado';
const cat = JSON.parse(fs.readFileSync(`${DATA}/${dtOf(B).slice(0, 20)}/catalog/${B}.json`, 'utf8')).files;
const fino = JSON.parse(fs.readFileSync(`${DATA}/${cat['world/fino/fino.json']}/${B}/world/fino/fino.json`, 'utf8'));

for (const t of fino.tiles.slice(0, 5)) {
  const k = `world/fino/${t.vectors.path}`;
  const buf = fs.readFileSync(`${DATA}/${cat[k]}/${B}/${k}`);
  const h = {
    magic: buf.toString('ascii', 0, 4),
    version: buf.readUInt32LE(4),
    ix: buf.readInt32LE(8),
    iy: buf.readInt32LE(12),
    a: buf.readUInt32LE(16),
    b: buf.readUInt32LE(20),
    c: buf.readUInt32LE(24),
    d: buf.readUInt32LE(28),
    e: buf.readUInt32LE(32)
  };
  const rest = buf.length - 36;
  console.log(`${t.ix}_${t.iy}: size=${buf.length} decoded=${t.vectors.decodedBytes} | ${JSON.stringify(h)} | a+? =${h.a + h.b} | size-a=${buf.length - h.a}`);
}

// 檢視第一個檔的 u32 陣列
const t0 = fino.tiles[0];
const k0 = `world/fino/${t0.vectors.path}`;
const buf0 = fs.readFileSync(`${DATA}/${cat[k0]}/${B}/${k0}`);
const arr = [];
for (let o = 28; o < 28 + 40; o += 4) arr.push(buf0.readUInt32LE(o));
console.log('u32 @28..68:', arr.join(' '));
const head = [];
for (let o = 0; o < 28; o += 4) head.push(buf0.readUInt32LE(o));
console.log('u32 @0..24:', head.join(' '));
console.log('a 附近 hex:', buf0.subarray(t0.vectors.bytes ? 0 : 0, 0).toString('hex'));
