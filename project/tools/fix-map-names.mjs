// fix-map-names.mjs — 用每站 game.json 的 map.name 建「分頁標籤 → 站點」對照，
// 並在 capture 階段攔 click，先把站點記下來（面板重繪時才讀得到）
import fs from 'node:fs';
import path from 'node:path';

const ROOT = path.resolve(import.meta.dirname, '..', '..');
const SITE = path.join(ROOT, 'site');
const DATA = `${SITE}/_data`;
const JOGO = `${SITE}/assets/jogo-menu-WZlzL_YG.js`;

const js = fs.readFileSync(`${SITE}/assets/jogo-comum-j7IBJ6-F.js`, 'utf8');
const dt = {};
for (const pair of js.match(/Dt=\{([^}]*)\}/)[1].split(',')) {
  const m = pair.match(/^\s*[`"]([^`"]+)[`"]\s*:\s*[`"]([0-9a-f]{64})[`"]\s*$/);
  if (m) dt[m[1]] = m[2];
}
const H20 = h => h.slice(0, 20);

const pairs = [['賽嘉飛行場', 'sintetico']];
for (const k of Object.keys(dt)) {
  if (!k.startsWith('research/') || k.includes('/days/') || k.includes('/regions/')) continue;
  const site = k.split('/')[1];
  if (site === 'sc' || site === 'sintetico') continue;
  const catPath = `${DATA}/${H20(dt[k])}/catalog/${k}.json`;
  if (!fs.existsSync(catPath)) continue;
  const files = JSON.parse(fs.readFileSync(catPath, 'utf8')).files;
  const p = `${DATA}/${files['game.json']}/${k}/game.json`;
  if (!fs.existsSync(p)) continue;
  const g = JSON.parse(fs.readFileSync(p, 'utf8'));
  const nm = g?.map?.name;
  const id = g?.map?.id ?? site;
  if (nm) pairs.push([nm, id]);
}

console.log('分頁名稱 → 站點：');
for (const [n, s] of pairs) console.log('  ', s.padEnd(12), n);

const literal = '[' + pairs.map(([n, s]) => `[${JSON.stringify(n)},${JSON.stringify(s)}]`).join(',') + ']';
let t = fs.readFileSync(JOGO, 'utf8');
const start = t.indexOf('var __SITE_NAMES=[');
if (start < 0) { console.log('✗ 找不到 __SITE_NAMES'); process.exit(1); }
const end = t.indexOf('],__curSite=', start);
if (end < 0) { console.log('✗ 找不到結尾'); process.exit(1); }
t = t.slice(0, start) + 'var __SITE_NAMES=' + literal + t.slice(end + 1);

// 在 __curSite 定義之後安裝 capture click
const anchor = 'catch(__e){return ``}}';
const i = t.indexOf(anchor, t.indexOf('__curSite='));
if (i < 0) { console.log('✗ 找不到 __curSite 結尾'); process.exit(1); }
const listener = `,__siteClick=()=>{if(window.__siteClickOn)return;window.__siteClickOn=!0;document.addEventListener(\`click\`,e=>{try{const b=e.target&&e.target.closest?e.target.closest(\`button\`):null;if(!b)return;const tx=(b.textContent||\`\`).trim();for(const [nm,id] of __SITE_NAMES){if(tx===nm){window.__csVal=id;window.__csAt=0;return}}}catch(__e){}},!0)}`;
t = t.slice(0, i + anchor.length) + listener + t.slice(i + anchor.length);
// 立即安裝
t = t.replace(listener, listener + ';try{__siteClick()}catch(__e){}');

fs.writeFileSync(JOGO, t, 'utf8');
console.log('已更新 __SITE_NAMES（' + pairs.length + ' 組）＋ capture click');
