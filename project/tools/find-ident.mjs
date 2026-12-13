// find-ident.mjs — 在多個 bundle 檔中找識別字出現位置（node tools/find-ident.mjs <needle>）
import fs from 'node:fs';
import path from 'node:path';
const DIR = 'D:/GliderXC/site/assets';
const needle = process.argv[2];
if (!needle) { console.log('用法: node tools/find-ident.mjs <needle>'); process.exit(1); }
for (const f of fs.readdirSync(DIR)) {
  if (!f.endsWith('.js')) continue;
  const t = fs.readFileSync(path.join(DIR, f), 'utf8');
  let i = t.indexOf(needle), n = 0;
  while (i >= 0 && n < 2) {
    console.log(`=== ${f} @${i}`);
    console.log(t.slice(Math.max(0, i - 160), i + 260).replace(/\n/g, ' '));
    i = t.indexOf(needle, i + 1); n++;
  }
}
