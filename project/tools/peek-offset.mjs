// peek-offset.mjs — 印出檔案中某個偏移附近的程式碼
import fs from 'node:fs';
const [file, off, before = '1200', after = '1200'] = process.argv.slice(2);
const t = fs.readFileSync(file, 'utf8');
const o = +off;
console.log(t.slice(Math.max(0, o - +before), o + +after));
