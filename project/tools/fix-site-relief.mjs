// fix-site-relief.mjs — 修正站點 world/fisico/relevo/index.json 的雜湊
//
// build-taiwan-maps.mjs 早期把區塊 sha256 寫成 20 碼前綴，但引擎要求
// arquivos[].sha256 為完整 64 碼，否則 block world 會以
// 「Relevo físico: bloco X sem arquivo conferível」拒絕載入。
//
// 本工具會：
//   - 重新計算 12 塊 MGR1 的完整 sha256
//   - 重寫 relevo/index.json 與區域 catalog
//   - 同步 game.contact.relief
//   - 更新 accepted.json 的 reliefSha256 與 game.contact.acceptance
//   - 重寫 game.json / map-descriptors / top catalog
// 之後再執行 publish-site-game.mjs 更新 abertura 與 manifest。
import fs from 'node:fs';
import crypto from 'node:crypto';
import path from 'node:path';

const ROOT = path.resolve(import.meta.dirname, '..', '..');
const SITE = path.join(ROOT, 'site');
const DATA = `${SITE}/_data`;
const JS = `${SITE}/assets/jogo-comum-j7IBJ6-F.js`;
const AB = `${SITE}/assets/abertura-A0GX5AKb.js`;

const sha256 = (b) => crypto.createHash('sha256').update(b).digest('hex');
const h20 = (h) => h.slice(0, 20);

let js = fs.readFileSync(JS, 'utf8');
const dtBody = () => js.match(/Dt=\{([^}]*)\}/)[1];
const dtOf = (key) => {
  const m = dtBody().match(new RegExp('[`"]' + key.replace(/\//g, '\\/') + '[`"]:`([0-9a-f]{64})`'));
  return m ? m[1] : null;
};
const setDt = (key, hash) => {
  const re = new RegExp('([`"]' + key.replace(/\//g, '\\/') + '[`"]:\\s*[`"])[0-9a-f]{64}(`)');
  if (re.test(js)) js = js.replace(re, `$1${hash}$2`);
  else js = js.replace(/Dt=\{([^}]*)\}/, (_, body) => `Dt={${body},${JSON.stringify(key)}:\`${hash}\`}`);
};
const put = (bucket, logical, buf) => {
  const h = sha256(buf);
  const dir = `${DATA}/${h20(h)}/${bucket}`;
  fs.mkdirSync(dir.slice(0, dir.lastIndexOf('/')), { recursive: true });
  fs.mkdirSync(`${dir}/${logical.slice(0, logical.lastIndexOf('/'))}`, { recursive: true });
  fs.writeFileSync(`${dir}/${logical}`, buf);
  return { h, bytes: buf.length };
};

const ab = fs.readFileSync(AB, 'utf8');
const reDef = /"([a-z0-9-]+)\.json":\{\.\.\.Fp[\s\S]*?research:\{path:`(research\/[a-z0-9-]+)`,legacyParam:`pesquisa-([a-z0-9-]+)`/g;
const sites = [];
let m;
while ((m = reDef.exec(ab))) {
  if (!m[2].endsWith('/sintetico')) sites.push({ site: m[3], path: m[2] });
}

let fixed = 0;
for (const s of sites) {
  const topHash = dtOf(s.path);
  if (!topHash) { console.log(`[SKIP] ${s.site}: 無 top catalog`); continue; }
  const tcFile = `${DATA}/${h20(topHash)}/catalog/${s.path}.json`;
  const topCat = JSON.parse(fs.readFileSync(tcFile, 'utf8'));
  const game = JSON.parse(fs.readFileSync(`${DATA}/${topCat.files['game.json']}/${s.path}/game.json`, 'utf8'));
  const regionPath = game.map.assets.region;
  const regionCatHash = dtOf(regionPath);
  if (!regionCatHash) { console.log(`[SKIP] ${s.site}: 無 region catalog`); continue; }
  const regionCat = JSON.parse(fs.readFileSync(`${DATA}/${h20(regionCatHash)}/catalog/${regionPath}.json`, 'utf8'));

  const relKey = 'world/fisico/relevo/index.json';
  const relShort = regionCat.files[relKey];
  if (!relShort) { console.log(`[SKIP] ${s.site}: 無 relevo index`); continue; }
  const relFile = `${DATA}/${relShort}/${regionPath}/${relKey}`;
  const idx = JSON.parse(fs.readFileSync(relFile, 'utf8'));

  let changed = 0;
  for (const b of idx.identidade.blocos) {
    const desc = idx.arquivos[`${b}.bin`];
    if (!desc) { console.log(`[WARN] ${s.site}: 缺 ${b}`); continue; }
    const blockPath = `${DATA}/${h20(desc.sha256)}/${regionPath}/world/fisico/relevo/${b}.bin`;
    if (!fs.existsSync(blockPath)) { console.log(`[WARN] ${s.site}: 找不到 ${blockPath}`); continue; }
    const buf = fs.readFileSync(blockPath);
    const full = sha256(buf);
    if (desc.sha256 !== full || desc.bytes !== buf.length) {
      desc.sha256 = full;
      desc.bytes = buf.length;
      changed++;
    }
  }
  const idxBuf = Buffer.from(JSON.stringify(idx));
  const idxHash = sha256(idxBuf);
  const idxDst = `${DATA}/${h20(idxHash)}/${regionPath}/${relKey}`;
  fs.mkdirSync(idxDst.slice(0, idxDst.lastIndexOf('/')), { recursive: true });
  fs.writeFileSync(idxDst, idxBuf);

  const regionFiles = { ...regionCat.files, [relKey]: h20(idxHash) };
  const rcBuf = Buffer.from(JSON.stringify({ format: 1, files: regionFiles }));
  const rcHash = sha256(rcBuf);
  const rcDst = `${DATA}/${h20(rcHash)}/catalog/${regionPath}.json`;
  fs.mkdirSync(rcDst.slice(0, rcDst.lastIndexOf('/')), { recursive: true });
  fs.writeFileSync(rcDst, rcBuf);
  setDt(regionPath, rcHash);

  game.contact.relief = {
    path: `${regionPath}/${relKey}`,
    bytes: idxBuf.length,
    sha256: idxHash,
  };

  // accepted.json 內的 reliefSha256 必須同步
  const acc = game.contact.acceptance;
  if (acc?.path && /^[0-9a-f]{64}$/.test(acc.sha256 ?? '')) {
    const accFile = `${DATA}/${h20(acc.sha256)}/${acc.path}`;
    if (fs.existsSync(accFile)) {
      const accJson = JSON.parse(fs.readFileSync(accFile, 'utf8'));
      accJson.reliefSha256 = idxHash;
      const accBuf = Buffer.from(JSON.stringify(accJson));
      const accHash = sha256(accBuf);
      const accDst = `${DATA}/${h20(accHash)}/${acc.path}`;
      fs.mkdirSync(accDst.slice(0, accDst.lastIndexOf('/')), { recursive: true });
      fs.writeFileSync(accDst, accBuf);
      game.contact.acceptance = { path: acc.path, bytes: accBuf.length, sha256: accHash };
    }
  }

  const gBuf = Buffer.from(JSON.stringify(game));
  const gHash = sha256(gBuf);
  const gDst = `${DATA}/${h20(gHash)}/${s.path}/game.json`;
  fs.mkdirSync(gDst.slice(0, gDst.lastIndexOf('/')), { recursive: true });
  fs.writeFileSync(gDst, gBuf);

  const mdKey = 'map-descriptors.json';
  const md = JSON.parse(fs.readFileSync(`${DATA}/${topCat.files[mdKey]}/${s.path}/${mdKey}`, 'utf8'));
  for (const d of md) {
    if (d.regional?.deployment?.path === `${s.path}/game.json`) {
      d.regional.deployment.bytes = gBuf.length;
      d.regional.deployment.sha256 = gHash;
    }
  }
  const mdBuf = Buffer.from(JSON.stringify(md));
  const mdHash = sha256(mdBuf);
  const mdDst = `${DATA}/${h20(mdHash)}/${s.path}/${mdKey}`;
  fs.mkdirSync(mdDst.slice(0, mdDst.lastIndexOf('/')), { recursive: true });
  fs.writeFileSync(mdDst, mdBuf);

  const topFiles = {
    ...topCat.files,
    'game.json': h20(gHash),
    [mdKey]: h20(mdHash),
  };
  if (game.contact.acceptance?.sha256) topFiles['accepted.json'] = h20(game.contact.acceptance.sha256);
  const tcBuf = Buffer.from(JSON.stringify({ format: 1, files: topFiles }));
  const newTop = sha256(tcBuf);
  const tcDst = `${DATA}/${h20(newTop)}/catalog/${s.path}.json`;
  fs.mkdirSync(tcDst.slice(0, tcDst.lastIndexOf('/')), { recursive: true });
  fs.writeFileSync(tcDst, tcBuf);
  setDt(s.path, newTop);

  fixed++;
  console.log(`${s.site}: relevo=${h20(idxHash)} blocks=${changed} top=${h20(newTop)}`);
}

fs.writeFileSync(JS, js, 'utf8');
console.log(`已修正 ${fixed} 個站點；請接著執行 publish-site-game.mjs`);
