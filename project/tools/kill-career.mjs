// kill-career.mjs — 移除「巴西橫越」職涯模組（它在模組初始化時硬要 rampa queimado/canelinha）
// 使用者只要飛賽嘉，這個職涯表用不到；留著會在啟動時丟 `Rampa regional desconhecida`。
import fs from 'node:fs';
const P = 'D:/GliderXC/site/assets/jogo-menu-uMYaKk92.js';
let t = fs.readFileSync(P, 'utf8');
const at = t.indexOf('cM=Object.freeze({id:`brasil`');
if (at < 0) { console.log('找不到 cM（可能已處理）'); process.exit(0); }
let i = t.indexOf('{', at), d = 0, end = -1;
for (; i < t.length; i++) {
  if (t[i] === '{') d++;
  else if (t[i] === '}') { d--; if (d === 0) { end = i + 1; break; } }
}
// 連同後面的 ) 一起吃掉（Object.freeze( ... )）
let after = end;
while (after < t.length && t[after] !== ')') after++;
after++;
const repl = 'cM=Object.freeze({id:`brasil`,stages:Object.freeze([])})';
t = t.slice(0, at) + repl + t.slice(after);
fs.writeFileSync(P, t, 'utf8');
console.log('cM 已清空（職涯模組停用）');
