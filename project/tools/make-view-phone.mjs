// make-view-phone.mjs — emu-shots 裡所有 phone-*.png 都包成可檢視 HTML
import fs from 'node:fs';
for (const f of fs.readdirSync('emu-shots')) {
  if (!/^phone-.+\.png$/.test(f)) continue;
  const b64 = fs.readFileSync(`emu-shots/${f}`).toString('base64');
  const out = `emu-shots/view-${f.replace('.png', '.html')}`;
  fs.writeFileSync(out,
    `<html><body style="margin:0;background:#333"><img src="data:image/png;base64,${b64}" style="width:340px;display:block;margin:8px"></body></html>`);
  console.log(out + ' OK');
}
