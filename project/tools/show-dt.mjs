// show-dt.mjs — 印出指定 Dt 鍵的 hash
import fs from 'node:fs';
const js = fs.readFileSync('D:/GliderXC/site/assets/jogo-comum-Cd-_07wP.js', 'utf8');
const dt = js.match(/Dt=\{([^}]*)\}/)[1];
for (const k of process.argv.slice(2)) {
  const m = dt.match(new RegExp('[`"]' + k.replace(/\//g, '\\/') + '[`"]:`([0-9a-f]{64})`'));
  console.log(k, '=', m ? m[1] : '缺');
}
