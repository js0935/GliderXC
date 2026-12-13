// png-check.mjs — 解碼 PNG，判斷是否黑屏、統計特徵色
import fs from 'node:fs';
import zlib from 'node:zlib';

function decode(file) {
  const buf = fs.readFileSync(file);
  let pos = 8, w = 0, h = 0, bitDepth = 0, colorType = 0;
  const idat = [];
  while (pos < buf.length) {
    const len = buf.readUInt32BE(pos);
    const type = buf.toString('ascii', pos + 4, pos + 8);
    const data = buf.subarray(pos + 8, pos + 8 + len);
    if (type === 'IHDR') { w = data.readUInt32BE(0); h = data.readUInt32BE(4); bitDepth = data[8]; colorType = data[9]; }
    if (type === 'IDAT') idat.push(data);
    if (type === 'IEND') break;
    pos += 12 + len;
  }
  if (bitDepth !== 8 || (colorType !== 6 && colorType !== 2)) throw new Error(`不支援的格式: depth=${bitDepth} color=${colorType}`);
  const bpp = colorType === 6 ? 4 : 3;
  const raw = zlib.inflateSync(Buffer.concat(idat));
  const stride = w * bpp;
  const out = Buffer.alloc(h * stride);
  for (let y = 0; y < h; y++) {
    const f = raw[y * (stride + 1)];
    const line = raw.subarray(y * (stride + 1) + 1, (y + 1) * (stride + 1));
    const prev = y > 0 ? out.subarray((y - 1) * stride, y * stride) : null;
    const cur = out.subarray(y * stride, (y + 1) * stride);
    for (let x = 0; x < stride; x++) {
      const a = x >= bpp ? cur[x - bpp] : 0;
      const b = prev ? prev[x] : 0;
      const c = x >= bpp && prev ? prev[x - bpp] : 0;
      let v = line[x];
      if (f === 1) v = (v + a) & 255;
      else if (f === 2) v = (v + b) & 255;
      else if (f === 3) v = (v + ((a + b) >> 1)) & 255;
      else if (f === 4) {
        const p = a + b - c, pa = Math.abs(p - a), pb = Math.abs(p - b), pc = Math.abs(p - c);
        v = (v + (pa <= pb && pa <= pc ? a : pb <= pc ? b : c)) & 255;
      }
      cur[x] = v;
    }
  }
  return { w, h, bpp, out };
}

for (const file of process.argv.slice(2)) {
  const { w, h, bpp, out } = decode(file);
  let black = 0, navy = 0, orange = 0, total = w * h;
  const px = new Set();
  for (let i = 0; i < out.length; i += bpp * 97) {  // 抽樣
    const r = out[i], g = out[i + 1], b = out[i + 2];
    if (r < 8 && g < 8 && b < 8) black++;
    else if (Math.abs(r - 11) < 14 && Math.abs(g - 16) < 14 && Math.abs(b - 34) < 16) navy++;
    else if (r > 200 && g > 70 && g < 160 && b < 80) orange++;
    if (px.size < 50000) px.add(((r >> 3) << 10) | ((g >> 3) << 5) | (b >> 3));
  }
  const sampled = Math.ceil(total / 97);
  console.log(`${file.split('/').pop()}  ${w}x${h}  黑:${(black / sampled * 100).toFixed(1)}%  深藍底:${(navy / sampled * 100).toFixed(1)}%  橘UI:${(orange / sampled * 100).toFixed(1)}%  不同色數(抽樣):${px.size}`);
}
