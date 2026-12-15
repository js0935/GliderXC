// vp-only-saijia.mjs — 把 Vp 只留賽嘉一個條目（其他目錄項目會一起被驗證，缺 grid 就炸）
import fs from 'node:fs';
const P = 'D:/GliderXC/site/assets/abertura-By0yitNT.js';
let t = fs.readFileSync(P, 'utf8');

const start = t.indexOf('Vp={');
if (start < 0) throw new Error('找不到 Vp');
let d = 0, end = -1;
for (let i = start + 3; i < t.length; i++) {
  if (t[i] === '{') d++;
  else if (t[i] === '}') { d--; if (d === 0) { end = i + 1; break; } }
}
const body = t.slice(start + 3, end);
console.log('原 Vp 條目:', (body.match(/"[a-z0-9-]+\.json":/g) || []).join(', '));

// 抓出 sintetico 條目
const key = '"sintetico.json":';
const at = body.indexOf(key);
if (at < 0) throw new Error('找不到 sintetico 條目');
let s = body.indexOf('{', at), dd = 0, e2 = -1;
for (let i = s; i < body.length; i++) {
  if (body[i] === '{') dd++;
  else if (body[i] === '}') { dd--; if (dd === 0) { e2 = i + 1; break; } }
}
const entry = body.slice(s, e2);
console.log('保留 sintetico 條目', entry.length, 'B');

const newVp = `Vp={${key}${entry}}`;
t = t.slice(0, start) + newVp + t.slice(end);
fs.writeFileSync(P, t, 'utf8');
console.log('Vp 已精簡為單一條目');
