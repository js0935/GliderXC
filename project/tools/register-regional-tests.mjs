// register-regional-tests.mjs — 把每個站點的 catalog 雜湊登錄進 manifest 的 regionalTests
// 引擎的可用地區清單 dO() 只認 manifest.regionalTests 裡列出的 catalogSHA256（santa-catarina 另有硬編碼的 pinned 雜湊）。
import fs from 'node:fs';
import path from 'node:path';
const ROOT = path.resolve(import.meta.dirname, '..', '..');
const SITE = path.join(ROOT, 'site');
const DATA = `${SITE}/_data`;
const MAN = `${DATA}/ee864532555238e0c644/manifest.json`;
const js = fs.readFileSync(`${SITE}/assets/jogo-comum-Gy6qNQcZ.js`, 'utf8');
const ab = fs.readFileSync(`${SITE}/assets/abertura-A0GX5AKb.js`, 'utf8');
const dtBody = js.match(/Dt=\{([^}]*)\}/)[1];
const dtOf = k => {
  const m = dtBody.match(new RegExp('[`"]' + k.replace(/\//g, '\\/') + '[`"]:`([0-9a-f]{64})`'));
  return m ? m[1] : null;
};
const man = JSON.parse(fs.readFileSync(MAN, 'utf8'));
const cur = Array.isArray(man.regionalTests) ? man.regionalTests : (man.regionalTests ? [man.regionalTests] : []);
console.log('現有 regionalTests:', cur.length, cur.map(t => (t.catalogSHA256 || '').slice(0, 8)).join(', '));

const maps = [];
for (const m of ab.matchAll(/"([a-z0-9-]+)\.json":\{\.\.\.Fp([\s\S]*?)launches:\[([\s\S]*?)\]\}/g)) {
  const p = (m[2].match(/research:\{path:`([^`]+)`/) || [])[1];
  if (!p || !p.startsWith('research/')) continue;
  const h = dtOf(p);
  if (!h) continue;
  const cat = JSON.parse(fs.readFileSync(`${DATA}/${h.slice(0, 20)}/catalog/${p}.json`, 'utf8'));
  maps.push({ id: m[1], path: p, hash: h, files: Object.keys(cat.files).length });
}
console.log(`站點 ${maps.length} 個`);

const have = new Set(cur.map(t => t.catalogSHA256));
const added = [];
for (const mp of maps) {
  if (have.has(mp.hash)) continue;
  cur.push({ catalogSHA256: mp.hash, filesSHA256: mp.hash, files: mp.files });
  added.push(mp.id);
}
man.regionalTests = cur;
fs.writeFileSync(MAN, JSON.stringify(man));
console.log(`已登錄 ${added.length} 個：${added.join(', ')}`);
console.log('regionalTests 總數', cur.length);
