// fix-regional-tests.mjs — 校正各站點 research 套件登錄（可重複執行）
//
// 引擎 mO() 要求 manifest.regionalTests 的條目為：
//   { version:1, mode:'research', catalogSHA256, files:{ <路徑>: {bytes, sha256} }, filesSHA256 }
// 且 filesSHA256 === sha256(JSON.stringify(files))、檔案數 === 地圖定義的 files。
// 本工具以 jogo-comum 的 Dt 表為準（站點 top catalog 的正確雜湊），重建完整清單，
// 再寫回 manifest.regionalTests 與 abertura 的 research:{...}。
import fs from 'node:fs';
import crypto from 'node:crypto';
import path from 'node:path';

const ROOT = path.resolve(import.meta.dirname, '..', '..');
const SITE = path.join(ROOT, 'site');
const DATA = `${SITE}/_data`;
const AB = `${SITE}/assets/abertura-A0GX5AKb.js`;
const JS = `${SITE}/assets/jogo-comum-Gy6qNQcZ.js`;

const sha256 = (b) => crypto.createHash('sha256').update(b).digest('hex');
const h20 = (h) => h.slice(0, 20);

let ab = fs.readFileSync(AB, 'utf8');
const js = fs.readFileSync(JS, 'utf8');
const dtBlock = js.match(/Dt=\{([^}]*)\}/)[1];
const dtOf = (key) => {
  const m = dtBlock.match(new RegExp('[`"]' + key.replace(/\//g, '\\/') + '[`"]:`([0-9a-f]{64})`'));
  return m ? m[1] : null;
};

// 找出所有站點地圖定義（以 legacyParam 為站點識別）
const reDef = /"([a-z0-9-]+)\.json":\{\.\.\.Fp[\s\S]*?research:\{path:`(research\/[a-z0-9-]+)`,legacyParam:`pesquisa-([a-z0-9-]+)`,catalogSHA256:`[0-9a-f]{64}`,filesSHA256:`[0-9a-f]{64}`,files:\d+\}/g;
const sites = [];
let m;
while ((m = reDef.exec(ab))) sites.push({ mapId: m[1], path: m[2], site: m[3] });
console.log(`找到 ${sites.length} 個站點定義`);

const built = [];
for (const s of sites) {
  const topHash = dtOf(s.path);
  if (!topHash) { console.log(`  [SKIP] ${s.site}: Dt 無 ${s.path}`); continue; }
  const catFile = `${DATA}/${h20(topHash)}/catalog/${s.path}.json`;
  if (!fs.existsSync(catFile)) { console.log(`  [SKIP] ${s.site}: 缺少 ${catFile}`); continue; }
  const cat = JSON.parse(fs.readFileSync(catFile, 'utf8'));
  const names = Object.keys(cat.files || {});
  const files = {};
  let missing = 0;
  for (const name of names) {
    const short = cat.files[name];
    const file = `${DATA}/${short}/${s.path}/${name}`;
    if (!fs.existsSync(file)) { console.log(`  [MISS] ${s.site}: ${s.path}/${name}`); missing++; continue; }
    const buf = fs.readFileSync(file);
    const h = sha256(buf);
    if (h.slice(0, 20) !== short) console.log(`  [WARN] ${s.site}: ${name} 雜湊不符`);
    files[`${s.path}/${name}`] = { bytes: buf.length, sha256: h };
  }
  if (missing) { console.log(`  [SKIP] ${s.site}: ${missing} 個檔案缺失`); continue; }
  const filesSHA256 = sha256(Buffer.from(JSON.stringify(files)));
  built.push({ ...s, topHash, files, filesCount: names.length, filesSHA256 });
  console.log(`  ${s.site}: top=${h20(topHash)} ${names.length} 檔 filesSHA=${filesSHA256.slice(0, 12)}`);
}

if (!built.length) { console.log('沒有可更新的站點'); process.exit(0); }

// 更新 abertura
let changed = 0;
const B = '\x60';
for (const b of built) {
  const rx = new RegExp(
    `(research:\\{path:${B}${b.path}${B},legacyParam:${B}pesquisa-${b.site}${B},catalogSHA256:${B})[0-9a-f]{64}` +
    `(${B},filesSHA256:${B})[0-9a-f]{64}(${B},files:)\\d+(\\})`
  );
  if (!rx.test(ab)) { console.log(`  [WARN] abertura 找不到 ${b.site} 區塊`); continue; }
  ab = ab.replace(rx, `$1${b.topHash}$2${b.filesSHA256}$3${b.filesCount}$4`);
  changed++;
}
fs.writeFileSync(AB, ab, 'utf8');
console.log(`abertura 更新 ${changed} 個 research 區塊`);

// 更新所有 manifest 的 regionalTests
const byCat = new Map(built.map((b) => [b.topHash, b]));

let manCount = 0;
for (const dir of fs.readdirSync(DATA, { withFileTypes: true })) {
  if (!dir.isDirectory()) continue;
  const mp = `${DATA}/${dir.name}/manifest.json`;
  if (!fs.existsSync(mp)) continue;
  let man;
  try { man = JSON.parse(fs.readFileSync(mp, 'utf8')); } catch { continue; }
  if (!man.regionalTests) continue;
  const arr = Array.isArray(man.regionalTests) ? man.regionalTests : [man.regionalTests];
  let hits = 0;
  // 丟棄舊版格式（files 是數字、沒有 version/mode）的站點條目
  const next = arr
    .filter((entry) => {
      if (entry && typeof entry.files === 'object') return true;
      hits++; // 計入變更
      return false;
    })
    .map((entry) => {
      const b = byCat.get(entry.catalogSHA256);
      if (!b) return entry;
      hits++;
      return { version: 1, mode: 'research', catalogSHA256: b.topHash, files: b.files, filesSHA256: b.filesSHA256 };
    });
  // 補上缺少的站點（以 catalogSHA256 判斷）
  for (const b of built) {
    if (!next.some((e) => e.catalogSHA256 === b.topHash)) {
      next.push({ version: 1, mode: 'research', catalogSHA256: b.topHash, files: b.files, filesSHA256: b.filesSHA256 });
      hits++;
    }
  }
  if (hits) { fs.writeFileSync(mp, JSON.stringify({ ...man, regionalTests: next })); manCount++; console.log(`  manifest ${dir.name}: 更新 ${hits} 條`); }
}
console.log(`manifest 更新 ${manCount} 個`);
