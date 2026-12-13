// synth-height.mjs — 產生合成高度圖（Int16 公寸）
// 用法：node synth-height.mjs <nx> <ny> <baseM> <peakM> <out.bin>
import fs from 'node:fs';

const [nx, ny, baseM, peakM, out] = process.argv.slice(2).map((v, i) => i < 2 || i > 1 ? (i < 4 ? Number(v) : v) : v);
const NX = Number(nx), NY = Number(ny), BASE = Number(baseM), PEAK = Number(peakM);
const buf = Buffer.alloc(NX * NY * 2);

// 中心高斯山丘 + 一點起伏
const cx = NX / 2, cy = NY / 2;
const sx = NX / 4, sy = NY / 4;
for (let y = 0; y < NY; y++) {
  for (let x = 0; x < NX; x++) {
    const dx = (x - cx) / sx, dy = (y - cy) / sy;
    const g = Math.exp(-(dx * dx + dy * dy) * 1.5);            // 主峰
    const ripple = 3 * Math.sin(x / 9) * Math.cos(y / 7);      // 小起伏（公尺）
    const h = BASE + (PEAK - BASE) * g + ripple;
    const dm = Math.round(h * 10);                              // 公尺 → 公寸
    buf.writeInt16LE(Math.max(-32768, Math.min(32767, dm)), (y * NX + x) * 2);
  }
}
fs.writeFileSync(out, buf);
console.log(`已生成 ${out}：${NX}x${NY}，基底 ${BASE}m，峰值 ${PEAK}m，${buf.length} bytes`);
