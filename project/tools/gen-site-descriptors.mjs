// gen-site-descriptors.mjs — 為每個台灣飛行場產生自己的 accepted.json / visual.json / map-descriptors.json
// （原本共用 santa-catarina 的檔案，導致「即將推出，目前無法使用」與巴西任務出現在台灣場地）
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';

const ROOT = path.resolve(import.meta.dirname, '..', '..');
const SITE = path.join(ROOT, 'site');
const DATA = `${SITE}/_data`;
const BUNDLE = `${SITE}/assets/jogo-comum-CwYuAyj0.js`;
const AB = `${SITE}/assets/abertura-4JUVf9UJ.js`;
const sha256 = b => crypto.createHash('sha256').update(b).digest('hex');
const H20 = h => h.slice(0, 20);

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
  else js = js.replace(/Dt=\{([^}]*)\}/, () => `Dt={${dtBody()},${JSON.stringify(k)}:\`${h}\`}`);
};
const write = (bucket, logical, buf) => {
  const h = sha256(buf);
  const dir = `${DATA}/${H20(h)}/${bucket}`;
  fs.mkdirSync(path.dirname(`${dir}/${logical}`), { recursive: true });
  fs.writeFileSync(`${dir}/${logical}`, buf);
  return { h, bytes: buf.length };
};

// 取得地圖清單（Vp 內有 research.path 的條目）
const maps = [];
for (const m of ab.matchAll(/"([a-z0-9-]+)\.json":\{\.\.\.Fp([\s\S]*?)launches:\[([\s\S]*?)\]\}/g)) {
  const id = m[1];
  const p = (m[2].match(/research:\{path:`([^`]+)`/) || [])[1];
  const name = (m[2].match(/name:`([^`]+)`/) || [])[1];
  if (!p || !p.startsWith('research/') || p === 'research/sc') continue;
  maps.push({ id, path: p, name });
}
console.log(`處理 ${maps.length} 個地圖`);

for (const mp of maps) {
  const REGION = `${mp.path}/regions/queimado`;
  const topHash = dtOf(mp.path);
  if (!topHash) { console.log(`跳過 ${mp.id}（Dt 無 ${mp.path}）`); continue; }
  const catPath = `${DATA}/${H20(topHash)}/catalog/${mp.path}.json`;
  const cat = JSON.parse(fs.readFileSync(catPath, 'utf8'));

  // 讀目前 game.json 取得 terrain / relief 雜湊
  const gPath = `${DATA}/${cat.files['game.json']}/${mp.path}/game.json`;
  const game = JSON.parse(fs.readFileSync(gPath, 'utf8'));
  const terrain = game.contact.terrainSha256;
  const reliefSha = game.contact.relief.sha256;

  // 1) accepted.json
  const accepted = Buffer.from(JSON.stringify({
    status: 'accepted', scope: 'private-research-contact-final-B',
    terrainSha256: terrain, reliefSha256: reliefSha,
    authority: 'Taiwan SRTM 30m (skadi) derived terrain', production: false, competitive: false,
    visualAccepted: false, supplementAccepted: false, calibrationAccepted: false
  }));
  const acc = write(mp.path, 'accepted.json', accepted);

  // 2) game.json（更新 acceptance 指向）
  game.contact.acceptance = { path: `${mp.path}/accepted.json`, bytes: acc.bytes, sha256: acc.h };
  const gBuf = Buffer.from(JSON.stringify(game));
  const g = write(mp.path, 'game.json', gBuf);

  // 3) visual.json（沿用 sc 的視覺層索引：manifest/overview 為共用檔案、雜湊相符；
  //    supplement 已從 catalog 移除故不列）
  const scVis = JSON.parse(fs.readFileSync(`${DATA}/85732b8ca86554f9d8d0/research/sc/visual.json`, 'utf8'));
  const visualObj = {
    version: 1, kind: 'regional-visual-deployment', status: 'research',
    regionId: mp.id, terrainSha256: terrain, physicalSHA256: reliefSha
  };
  if (scVis.manifest) visualObj.manifest = scVis.manifest;
  if (scVis.overview) visualObj.overview = scVis.overview;
  const visual = Buffer.from(JSON.stringify(visualObj));
  const vis = write(mp.path, 'visual.json', visual);

  // 4) map-descriptors.json（只宣告本站起飛場）
  const desc = Buffer.from(JSON.stringify([{
    id: mp.id, name: mp.name, path: REGION,
    regional: {
      regionId: mp.id, terrainSha256: terrain,
      deployment: { path: `${mp.path}/game.json`, bytes: g.bytes, sha256: g.h },
      visual: { path: `${mp.path}/visual.json`, bytes: vis.bytes, sha256: vis.h }
    }
  }]));
  const md = write(mp.path, 'map-descriptors.json', desc);

  // 5) 重寫 top catalog + Dt + Vp
  const files = { 'game.json': H20(g.h), 'accepted.json': H20(acc.h), 'visual.json': H20(vis.h), 'map-descriptors.json': H20(md.h) };
  const catBuf = Buffer.from(JSON.stringify({ format: 1, files }));
  const nh = sha256(catBuf);
  const cdir = `${DATA}/${H20(nh)}/catalog/${mp.path}`;
  fs.mkdirSync(cdir, { recursive: true });
  fs.writeFileSync(`${cdir}.json`, catBuf);
  setDt(mp.path, nh);

  const re = new RegExp('(legacyParam:`pesquisa-' + mp.id + '`[^}]*?catalogSHA256:`)[0-9a-f]{64}(`,filesSHA256:`)[0-9a-f]{64}');
  if (re.test(ab)) ab = ab.replace(re, `$1${nh}$2${nh}`);
  console.log(`${mp.id.padEnd(12)} accepted=${H20(acc.h)} game=${H20(g.h)} visual=${H20(vis.h)} desc=${H20(md.h)} cat=${H20(nh)}`);
}

fs.writeFileSync(BUNDLE, js, 'utf8');
fs.writeFileSync(AB, ab, 'utf8');
console.log('已寫回 jogo-comum / abertura');
