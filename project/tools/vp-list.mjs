// vp-list.mjs — 列出 Vp 條目
import fs from 'node:fs';
const t = fs.readFileSync('D:/GliderXC/site/assets/abertura-4gjVubLe.js', 'utf8');
const i = t.indexOf('Vp={');
let d = 0, end = -1;
for (let k = i + 3; k < t.length; k++) {
  if (t[k] === '{') d++;
  else if (t[k] === '}') { d--; if (d === 0) { end = k + 1; break; } }
}
const body = t.slice(i + 3, end);
const keys = body.match(/"[a-z0-9-]+\.json":/g) || [];
console.log('Vp 條目數', keys.length);
console.log(keys.join(' '));
