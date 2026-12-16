// cmp-days.mjs — 比較 sc 與 sintetico 的 2026-09-16 day 套件是否共用相同檔案內容
import fs from 'node:fs';
import path from 'node:path';
const ROOT = path.resolve(import.meta.dirname, '..', '..');
const SITE = path.join(ROOT, 'site');
const js = fs.readFileSync(`${SITE}/assets/jogo-comum-Cd-_07wP.js`, 'utf8');
const dt = js.match(/Dt=\{([^}]*)\}/)[1];
const get = k => {
  const m = dt.match(new RegExp('[`"]' + k.replace(/\//g, '\\/') + '[`"]:\\s*[`"]([0-9a-f]{64})[`"]'));
  return m ? m[1] : null;
};
const A = JSON.parse(fs.readFileSync(`${SITE}/_data/${get('research/sc/days/2026-09-16').slice(0, 20)}/catalog/research/sc/days/2026-09-16.json`, 'utf8')).files;
const B = JSON.parse(fs.readFileSync(`${SITE}/_data/${get('research/sintetico/days/2026-09-16').slice(0, 20)}/catalog/research/sintetico/days/2026-09-16.json`, 'utf8')).files;
let same = 0, diff = 0, sameB = 0, diffB = 0;
const diffList = [];
for (const k of Object.keys(A)) {
  if (!(k in B)) { diffList.push('only-A ' + k); continue; }
  const pa = `${SITE}/_data/${A[k]}/research/sc/days/2026-09-16/${k}`;
  const sz = fs.existsSync(pa) ? fs.statSync(pa).size : 0;
  if (A[k] === B[k]) { same++; sameB += sz; } else { diff++; diffB += sz; if (diffList.length < 5) diffList.push(`diff ${k} ${A[k].slice(0,8)} vs ${B[k].slice(0,8)}`); }
}
console.log(`相同內容 ${same} 檔 ${(sameB / 1e9).toFixed(3)} GB`);
console.log(`不同內容 ${diff} 檔 ${(diffB / 1e9).toFixed(3)} GB`);
console.log(diffList.join('\n'));
