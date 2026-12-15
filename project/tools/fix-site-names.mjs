// fix-site-names.mjs — 用每站 game.json 的 labels.shortSteps 取出真正的起飛場名稱，
// 重建 jogo-menu 裡的 __SITE_NAMES（站點偵測用）
import fs from 'node:fs';
import path from 'node:path';

const ROOT = path.resolve(import.meta.dirname, '..', '..');
const SITE = path.join(ROOT, 'site');
const DATA = `${SITE}/_data`;
const JOGO = `${SITE}/assets/jogo-menu-WZlzL_YG.js`;

const js = fs.readFileSync(`${SITE}/assets/jogo-comum-0JzNk2bE.js`, 'utf8');
const dt = {};
for (const pair of js.match(/Dt=\{([^}]*)\}/)[1].split(',')) {
  const m = pair.match(/^\s*[`"]([^`"]+)[`"]\s*:\s*[`"]([0-9a-f]{64})[`"]\s*$/);
  if (m) dt[m[1]] = m[2];
}
const H20 = h => h.slice(0, 20);

const pairs = [['賽嘉起飛場', 'sintetico']];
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
  const keys = Object.keys(g?.map?.labels?.shortSteps ?? {});
  // 起飛場名稱 = shortSteps 裡不是地名的那個 key
  const place = g?.map?.name ?? '';
  const ramp = keys.find(x => x.includes('起飛場') || x.includes('起飛')) ?? keys[0];
  if (ramp) pairs.push([ramp, site]);
  else console.log('✗ 取不到起飛場名稱', site, keys.join('/'));
}

console.log('名稱表：');
for (const [n, s] of pairs) console.log('  ', s.padEnd(12), n);

const literal = '[' + pairs.map(([n, s]) => `[${JSON.stringify(n)},${JSON.stringify(s)}]`).join(',') + ']';
let t = fs.readFileSync(JOGO, 'utf8');
const start = t.indexOf('var __SITE_NAMES=[');
if (start < 0) { console.log('✗ 找不到 __SITE_NAMES'); process.exit(1); }
const end = t.indexOf('],__curSite=', start);
if (end < 0) { console.log('✗ 找不到結尾'); process.exit(1); }
t = t.slice(0, start) + 'var __SITE_NAMES=' + literal + t.slice(end + 1);
// 比對方式改成整串名稱
t = t.replace('if(txt.indexOf(nm+`起飛場`)>=0){v=id;break}', 'if(txt.indexOf(nm)>=0){v=id;break}');
fs.writeFileSync(JOGO, t, 'utf8');
console.log('已更新 __SITE_NAMES（' + pairs.length + ' 組）');
