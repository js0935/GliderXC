// share-air-context.mjs — 讓台灣站點的空氣套件 context 對得上
// 空氣資料共用 research/sc/days/2026-09-16，其 package.json 的 context.regionId 是 santa-catarina；
// 若站點 game.json 的 regionId 不同，引擎建立「地區套件」時會失敗並回退到 santa-catarina 的任務表。
// 作法：把站點 game.json / map-descriptors 的 regionId 統一成 santa-catarina（地形仍走各自的 height/region/relief 路徑）。
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';

const ROOT = path.resolve(import.meta.dirname, '..', '..');
const SITE = path.join(ROOT, 'site');
const DATA = `${SITE}/_data`;
const BUNDLE = `${SITE}/assets/jogo-comum-j7IBJ6-F.js`;
const AB = `${SITE}/assets/abertura-A0GX5AKb.js`;
const sha256 = b => crypto.createHash('sha256').update(b).digest('hex');
const H20 = h => h.slice(0, 20);
const ONLY = process.argv.slice(2);

let js = fs.readFileSync(BUNDLE, 'utf8');
let ab = fs.readFileSync(AB, 'utf8');
const dtBody = () => js.match(/Dt=\{([^}]*)\}/)[1];
const dtOf = k => {
  const m = dtBody().match(new RegExp('[`"]' + k.replace(/\//g, '\\/') + '[`"]:`([0-9a-f]{64})`'));
  return m ? m[1] : null;
};
const setDt = (k, h) => {
  const re = new RegExp('([`"]' + k.replace(/\//g, '\\/') + '[`"]:\\s*[`"])[0-9a-f]{64}(`)');
  if (re.test(js)) js = js.replace(re, `$1${h}$2`);
};
const write = (bucket, logical, buf) => {
  const h = sha256(buf);
  const dir = `${DATA}/${H20(h)}/${bucket}`;
  fs.mkdirSync(path.dirname(`${dir}/${logical}`), { recursive: true });
  fs.writeFileSync(`${dir}/${logical}`, buf);
  return { h, bytes: buf.length };
};

const maps = [];
for (const m of ab.matchAll(/"([a-z0-9-]+)\.json":\{\.\.\.Fp([\s\S]*?)launches:\[([\s\S]*?)\]\}/g)) {
  const p = (m[2].match(/research:\{path:`([^`]+)`/) || [])[1];
  const name = (m[2].match(/name:`([^`]+)`/) || [])[1];
  if (!p || p === 'research/sc' || !p.startsWith('research/')) continue;
  if (ONLY.length && !ONLY.includes(m[1])) continue;
  maps.push({ id: m[1], name, path: p });
}

for (const mp of maps) {
  const topHash = dtOf(mp.path);
  if (!topHash) { console.log(`跳過 ${mp.id}`); continue; }
  const cat = JSON.parse(fs.readFileSync(`${DATA}/${H20(topHash)}/catalog/${mp.path}.json`, 'utf8'));
  const game = JSON.parse(fs.readFileSync(`${DATA}/${cat.files['game.json']}/${mp.path}/game.json`, 'utf8'));
  const desc = JSON.parse(fs.readFileSync(`${DATA}/${cat.files['map-descriptors.json']}/${mp.path}/map-descriptors.json`, 'utf8'));

  game.regionId = 'santa-catarina';
  const g = write(mp.path, 'game.json', Buffer.from(JSON.stringify(game)));

  for (const d of desc) d.regional.regionId = 'santa-catarina';
  desc[0].regional.deployment = { path: `${mp.path}/game.json`, bytes: g.bytes, sha256: g.h };
  const md = write(mp.path, 'map-descriptors.json', Buffer.from(JSON.stringify(desc)));

  const files = { ...cat.files, 'game.json': H20(g.h), 'map-descriptors.json': H20(md.h) };
  const catBuf = Buffer.from(JSON.stringify({ format: 1, files }));
  const nh = sha256(catBuf);
  const dir = `${DATA}/${H20(nh)}/catalog/${mp.path}`;
  fs.mkdirSync(dir, { recursive: true });
  fs.writeFileSync(`${dir}.json`, catBuf);
  setDt(mp.path, nh);
  const re = new RegExp('(legacyParam:`pesquisa-' + mp.id + '`[^}]*?catalogSHA256:`)[0-9a-f]{64}(`,filesSHA256:`)[0-9a-f]{64}');
  if (re.test(ab)) ab = ab.replace(re, `$1${nh}$2${nh}`);
  console.log(`${mp.id.padEnd(12)} game=${H20(g.h)} desc=${H20(md.h)} cat=${H20(nh)}`);
}

fs.writeFileSync(BUNDLE, js, 'utf8');
fs.writeFileSync(AB, ab, 'utf8');
console.log('已寫回');
