// fix-site-final.mjs — 站點偵測最終版
// 表：[分頁名稱(map.name), 起飛場名稱(ramp), 站點 id]
// click 比對分頁名稱（點下去就知道是哪一站）；DOM 只在地一次載入時用起飛場名稱比對。
import fs from 'node:fs';
import path from 'node:path';

const ROOT = path.resolve(import.meta.dirname, '..', '..');
const SITE = path.join(ROOT, 'site');
const DATA = `${SITE}/_data`;
const JOGO = `${SITE}/assets/jogo-menu-WZlzL_YG.js`;

const js = fs.readFileSync(`${SITE}/assets/jogo-comum-Z7LvalcD.js`, 'utf8');
const dt = {};
for (const pair of js.match(/Dt=\{([^}]*)\}/)[1].split(',')) {
  const m = pair.match(/^\s*[`"]([^`"]+)[`"]\s*:\s*[`"]([0-9a-f]{64})[`"]\s*$/);
  if (m) dt[m[1]] = m[2];
}
const H20 = h => h.slice(0, 20);

const rows = [['賽嘉飛行場', '賽嘉起飛場', 'sintetico']];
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
  const mapName = g?.map?.name ?? site;
  const keys = Object.keys(g?.map?.labels?.shortSteps ?? {});
  const ramp = keys.find(x => x.includes('起飛')) ?? '';
  rows.push([mapName, ramp, g?.map?.id ?? site]);
}

console.log('分頁 / 起飛場 / id');
for (const r of rows) console.log('  ', r[2].padEnd(12), r[0], '|', r[1]);

const literal = '[' + rows.map(r => '[' + r.map(x => JSON.stringify(x)).join(',') + ']').join(',') + ']';
let t = fs.readFileSync(JOGO, 'utf8');

const start = t.indexOf('var __SITE_NAMES=[');
if (start < 0) { console.log('✗ 找不到 __SITE_NAMES'); process.exit(1); }
const end = t.indexOf('],__curSite=', start);
if (end < 0) { console.log('✗ 找不到結尾'); process.exit(1); }
t = t.slice(0, start) + 'var __SITE_NAMES=' + literal + t.slice(end + 1);

// click：比對分頁名稱（第 0 欄）
t = t.replace('for(const [nm,id] of __SITE_NAMES){if(tx===nm){window.__csVal=id;window.__csAt=0;return}}',
              'for(const r of __SITE_NAMES){if(tx===r[0]){window.__csVal=r[2];window.__csAt=0;return}}');

// DOM 偵測：只在沒有 click 記錄時，比對起飛場名稱（第 1 欄）
const oldDom = 'const txt=(document.body&&document.body.innerText)||``;let v=window.__csVal||``;for(const [nm,id] of __SITE_NAMES){if(txt.indexOf(nm)>=0){v=id;break}}window.__csVal=v;';
const newDom = 'if(window.__csVal)return window.__csVal;const txt=(document.body&&document.body.innerText)||``;let v=``;for(const r of __SITE_NAMES){if(r[1]&&txt.indexOf(r[1])>=0){v=r[2];break}}if(v)window.__csVal=v;';
if (t.includes(oldDom)) t = t.replace(oldDom, newDom);
else console.log('⚠ DOM 偵測樣式不符（稍後手動確認）');

fs.writeFileSync(JOGO, t, 'utf8');
console.log('已更新（' + rows.length + ' 組，click 優先）');
