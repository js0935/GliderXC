// rebuild-sintetico.mjs — 重建 sintetico 套件：只保留必要檔案，乾淨的 catalog 與 Dt
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';

const ROOT = path.resolve(import.meta.dirname, '..', '..');
const SITE = path.join(ROOT, 'site');
const BUNDLE = `${SITE}/assets/jogo-comum-Z7LvalcD.js`;
const NEW = 'research/sintetico';
const sha256 = b => crypto.createHash('sha256').update(b).digest('hex');
const H20 = h => h.slice(0, 20);
const catRoot = `${SITE}/_data`;

// ---------- 1) 清掉所有舊 sintetico 目錄與 catalog ----------
function walkAll(dir, fn) {
  if (!fs.existsSync(dir)) return;
  for (const f of fs.readdirSync(dir, { withFileTypes: true })) {
    const p = path.join(dir, f.name);
    if (f.isDirectory()) walkAll(p, fn); else fn(p);
  }
}
let removed = 0;
for (const d of fs.readdirSync(catRoot)) {
  const pkg = `${catRoot}/${d}/${NEW}`;
  if (fs.existsSync(pkg)) { fs.rmSync(pkg, { recursive: true, force: true }); removed++; }
  const catDir = `${catRoot}/${d}/catalog/${NEW}`;
  const catFile = `${catDir}.json`;
  if (fs.existsSync(catDir)) fs.rmSync(catDir, { recursive: true, force: true });
  if (fs.existsSync(catFile)) fs.rmSync(catFile, { force: true });
}
console.log(`清除 ${removed} 個舊 sintetico 資料目錄`);

// ---------- 2) 必要檔案清單（來源 research/sc 的原始 catalog）----------
const SRC_CATS = {
  'research/sc': `${catRoot}/6cee85e27f13897b18e1/catalog/research/sc.json`,
  'research/sc/regions/queimado': `${catRoot}/47cbb8a26588414fc18d/catalog/research/sc/regions/queimado.json`,
  'research/sc/days/2026-09-16': `${catRoot}/5e6ad40fe33ec471da61/catalog/research/sc/days/2026-09-16.json`
};
const NEED = {
  'research/sc': /^(game\.json|accepted\.json|visual\.json|map-descriptors\.json)$/,
  'research/sc/regions/queimado': /^(region\.json|height\.bin|landcover\.bin|world\/fisico\/relevo\/(index\.json|\d+_-?\d+\.bin)|world\/ar\/.*|world\/overview\.bin|world\/distant\.json)$/,
  'research/sc/days/2026-09-16': /^(package\.json|weather\.json\.gz|air\/.*)$/
};

// 客製檔（已存在於 sintetico 專用 hash 目錄）
const CUSTOM = {
  'research/sintetico': {
    'game.json': '8522607f01611662a58a',
    'accepted.json': null, 'visual.json': null, 'map-descriptors.json': null
  },
  'research/sintetico/regions/queimado': {
    'region.json': '639b5bd65aac25c13d94',
    'height.bin': '1484296a978175f500cc'
  }
};

let linked = 0;
const cats = {};
for (const [srcBucket, catPath] of Object.entries(SRC_CATS)) {
  if (!fs.existsSync(catPath)) { console.log('缺來源 catalog: ' + srcBucket); continue; }
  const cat = JSON.parse(fs.readFileSync(catPath, 'utf8'));
  const rule = NEED[srcBucket];
  const newBucket = srcBucket.replace('research/sc', NEW);
  cats[newBucket] = {};
  for (const [logical, h] of Object.entries(cat.files || {})) {
    if (!rule.test(logical)) continue;
    cats[newBucket][logical] = h;
    // 客製檔覆寫
    const custom = CUSTOM[newBucket] && CUSTOM[newBucket][logical];
    const finalHash = custom || h;
    if (custom) cats[newBucket][logical] = custom;
    const src = `${catRoot}/${finalHash}/${NEW}/${logical}`;
    if (!fs.existsSync(src)) {
      // 嘗試從 research/sc 來源
      const s2 = `${catRoot}/${h}/${srcBucket}/${logical}`;
      if (fs.existsSync(s2)) {
        fs.mkdirSync(path.dirname(src), { recursive: true });
        try { fs.linkSync(s2, src); } catch { fs.copyFileSync(s2, src); }
        linked++;
      } else console.log('來源缺失: ' + logical);
    } else linked++;
  }
}
// 客製檔也要有實體（region.json/height.bin/game.json 已在專用 hash 目錄）
console.log(`連結/確認 ${linked} 個檔案`);

// ---------- 3) 寫 catalogs + Dt ----------
let js = fs.readFileSync(BUNDLE, 'utf8');
for (const [bucket, files] of Object.entries(cats)) {
  const catBuf = Buffer.from(JSON.stringify({ format: 1, files }));
  const catHash = sha256(catBuf);
  const dir = `${catRoot}/${H20(catHash)}/catalog/${bucket}`;
  fs.mkdirSync(dir, { recursive: true });
  fs.writeFileSync(`${dir}.json`, catBuf);
  const re = new RegExp('(?:`|")' + bucket.replace(/\//g, '\\/') + '(?:`|"):`[0-9a-f]{64}`');
  if (re.test(js)) js = js.replace(re, '`' + bucket + '`:`' + catHash + '`');
  else js = js.replace(/(var Et=`[^`]*`,Dt=\{)/, `$1\`${bucket}\`:\`${catHash}\`,`);
  console.log(`${bucket}: ${Object.keys(files).length} 檔 → ${H20(catHash)}`);
}
fs.writeFileSync(BUNDLE, js, 'utf8');
console.log('Dt 完成');
