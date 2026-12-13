// make-view.mjs — 把模擬器截圖包成可檢視的 HTML（資料 URI）
import fs from 'node:fs';
for (const n of [1, 2, 3]) {
  const f = `emu-shots/emu2-shot-${n}.png`;
  if (!fs.existsSync(f)) continue;
  const b64 = fs.readFileSync(f).toString('base64');
  fs.writeFileSync(`emu-shots/view-${n}.html`,
    `<html><body style="margin:0;background:#333"><img src="data:image/png;base64,${b64}" style="width:360px;display:block;margin:8px"></body></html>`);
  console.log(`view-${n}.html OK`);
}
