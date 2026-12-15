// fix-dt.mjs — 把 Dt 的 sintetico 條目更新為新 catalog hash
import fs from 'node:fs';
const P = 'D:/GliderXC/site/assets/jogo-comum-0JzNk2bE.js';
let js = fs.readFileSync(P, 'utf8');
const map = {
  'research/sintetico': '11eab83bba72f2642b72cb6c9d9ff83fb635d0d7713740923f8cea99d08fc024',
  'research/sintetico/regions/queimado': 'd71dfc7d7e947370fbcb17752c47773aae191304c671d908f7599f074cc9dc6f'
};
for (const [k, h] of Object.entries(map)) {
  const re = new RegExp('([`"]' + k.replace(/\//g, '\\/') + '[`"]:`)[0-9a-f]{64}(`)');
  if (!re.test(js)) { console.log('缺條目: ' + k); continue; }
  js = js.replace(re, `$1${h}$2`);
  console.log('已更新: ' + k);
}
fs.writeFileSync(P, js, 'utf8');
