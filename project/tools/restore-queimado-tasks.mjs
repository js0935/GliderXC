// restore-queimado-tasks.mjs — 把 3 個 region:queimado 的舊任務放回 oq
// 原因：jogo-menu 的「Metas」表仍以 queimado-falso-cume 等作為 prova 參照，移除後啟動就報
// `Metas queimado[0]: prova "queimado-falso-cume" não existe neste mapa`。
import fs from 'node:fs';
const ORIG = 'D:/GliderXC/build/jogo-comum-restore.js';
const BUNDLE = 'D:/GliderXC/site/assets/jogo-comum-jEr9RU_W.js';
const orig = fs.readFileSync(ORIG, 'utf8');
let js = fs.readFileSync(BUNDLE, 'utf8');

// 從原始 bundle 逐一抓出 queimado 任務物件（用 `{id:` 開頭做括號配對）
const wanted = [];
let from = 0;
for (;;) {
  const at = orig.indexOf('region:`queimado`', from);
  if (at < 0) break;
  let s = orig.lastIndexOf('{id:`', at);
  let d = 0, e = -1;
  for (let i = s; i < orig.length; i++) {
    if (orig[i] === '{') d++;
    else if (orig[i] === '}') { d--; if (d === 0) { e = i + 1; break; } }
  }
  wanted.push(orig.slice(s, e));
  from = at + 1;
}
console.log(`原始 queimado 任務 ${wanted.length} 個`);

let added = 0;
for (const t of wanted) {
  const id = (t.match(/id:`([^`]+)`/) || [])[1];
  if (!id) continue;
  if (js.includes('`' + id + '`')) { console.log(`  已有 ${id}`); continue; }
  js = js.replace('var oq=[', 'var oq=[' + t + ',');
  added++;
  console.log(`  已放回 ${id}`);
}
fs.writeFileSync(BUNDLE, js, 'utf8');
console.log(`共放回 ${added} 個`);
