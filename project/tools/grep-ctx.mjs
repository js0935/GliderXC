// grep-ctx.mjs — 在 bundle 中找某個識別字並印出上下文（node tools/grep-ctx.mjs <file> <needle> [before] [after])
import fs from 'node:fs';
const [file, needle, before = '200', after = '400'] = process.argv.slice(2);
const t = fs.readFileSync(file, 'utf8');
let i = t.indexOf(needle), n = 0;
while (i >= 0 && n < 4) {
  console.log(`--- @${i} ---`);
  console.log(t.slice(Math.max(0, i - +before), i + +after));
  i = t.indexOf(needle, i + 1); n++;
}
if (n === 0) console.log('(找不到)');
