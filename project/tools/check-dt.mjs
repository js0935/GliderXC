// check-dt.mjs — 檢查 Dt 的 sintetico hash 是否對應新 catalog
import fs from 'node:fs';
const js = fs.readFileSync('D:/GliderXC/site/assets/jogo-comum-Z7LvalcD.js', 'utf8');
const want = {
  'research/sintetico': '11eab83bba72f2642b72',
  'research/sintetico/regions/queimado': 'd71dfc7d7e947370fbcb',
  'research/sintetico/days/2026-09-16': '5e6ad40fe33ec471da61'
};
for (const [k, w] of Object.entries(want)) {
  const re = new RegExp('[`"]' + k.replace(/\//g, '\\/') + '[`"]:`([0-9a-f]{20})');
  const m = js.match(re);
  console.log(k, '→', m ? m[1] : '缺', '期望', w, m && m[1] === w ? 'OK' : '需更新');
}
