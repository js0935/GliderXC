// extract-i18n.mjs — 從 en chunk 抽出 i18n 字典 → en.json
// 複數值（{one:..,other:..}）保留為物件；其餘為字串
import fs from 'node:fs';

const src = fs.readFileSync('site/assets/en-CNPzdLpQ.js', 'utf8');
const dict = Object.create(null);
const reObj = /"([A-Za-z0-9.\-]+)":\{((?:\w+:`(?:[^`\\])*`)(?:,\w+:`(?:[^`\\])*`)*)\}/g;
const reStr = /"([A-Za-z0-9.\-]+)":`((?:[^`\\])*)`/g;

let m, objKeys = 0;
while ((m = reObj.exec(src))) {
  const key = m[1], inner = m[2];
  const cats = {};
  for (const cm of inner.matchAll(/(\w+):`((?:[^`\\])*)`/g)) cats[cm[1]] = cm[2];
  dict[key] = cats; objKeys++;
}
let strKeys = 0, dup = 0;
while ((m = reStr.exec(src))) {
  const key = m[1];
  if (dict[key]) { dup++; continue }   // 複數物件的內層不會被 match（內層鍵沒引號），保險起見跳過
  dict[key] = m[2]; strKeys++;
}

const keys = Object.keys(dict).sort();
const leftover = [...src.matchAll(/"[A-Za-z0-9.\-]+":(?!\s*`|\s*\{)/g)].length;
fs.writeFileSync('i18n/en.json', JSON.stringify(dict, null, 1), 'utf8');
console.log(`字串值: ${strKeys}  複數物件: ${objKeys}  合計: ${keys.length}  重複略過: ${dup}  未解析型態: ${leftover}`);
