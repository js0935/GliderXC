// merge-region-catalog.mjs — 把磁碟上實際存在的區域檔案全部併進 region catalog
//
// 背景：gen-site-fino / gen-site-distant / gen-site-visual-* 會把檔案寫進
// _data/<hash>/research/<site>/regions/<site>/…，但只註冊自己那一部分（或註冊到別的
// bucket key）。遊戲實際讀的是 research/<site>/regions/<site> 這一本 catalog，
// 少一筆就會 404。本工具掃描磁碟，把缺的補齊並重算 catalog sha256 + Dt。
//
// 用法：
//   node merge-region-catalog.mjs               # 全部站點
//   node merge-region-catalog.mjs dulan hehuanshan
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';

const ROOT = path.resolve(import.meta.dirname, '..', '..');
const SITE_DIR = path.join(ROOT, 'site');
const DATA = path.join(SITE_DIR, '_data');
const BUNDLE = path.join(SITE_DIR, 'assets', fs.readdirSync(path.join(SITE_DIR, 'assets')).find((f) => /^jogo-comum-.*\.js$/.test(f)));
const sha256 = (b) => crypto.createHash('sha256').update(b).digest('hex');

function readDt() {
  const s = fs.readFileSync(BUNDLE, 'utf8');
  const body = s.match(/Dt=\{([^}]*)\}/)[1];
  const map = {};
  for (const m of body.matchAll(/[`"]([^`"]+)[`"]:\s*`([0-9a-f]{64})`/g)) map[m[1]] = m[2];
  return map;
}
function setDt(key, hash) {
  let s = fs.readFileSync(BUNDLE, 'utf8');
  const re = new RegExp(`(["{])${key.replace(/[/.]/g, '\\$&')}(["{]?)\\s*:\\s*\`[0-9a-f]{64}\``);
  if (!re.test(s)) throw new Error('Dt key not found: ' + key);
  s = s.replace(re, (full) => full.replace(/`[0-9a-f]{64}`$/, '`' + hash + '`'));
  fs.writeFileSync(BUNDLE, s, 'utf8');
}

const ALL = ['dulan', 'hehuanshan', 'lalashan', 'wuzhishan', 'liushishan', 'chikeshan', 'longpan', 'dagangshan', 'baguashan', 'mingde', 'taimali', 'luye', 'puli', 'waiao', 'wanli'];
const only = process.argv.slice(2).filter((a) => !a.startsWith('--'));
const sites = only.length ? only : ALL;

let grandAdded = 0;
for (const site of sites) {
  const key = `research/${site}/regions/${site}`;
  const dt = readDt();
  const h = dt[key];
  if (!h) { console.log(`${site}: 沒有 Dt key，跳過`); continue; }
  const catPath = path.join(DATA, h.slice(0, 20), 'catalog', `${key}.json`);
  if (!fs.existsSync(catPath)) { console.log(`${site}: catalog 缺失，跳過`); continue; }
  const cat = JSON.parse(fs.readFileSync(catPath, 'utf8'));
  cat.files = cat.files || {};

  // 掃描磁碟：_data/<hash>/research/<site>/regions/<site>/** → rel => hash
  const seen = new Map();
  for (const hashDir of fs.readdirSync(DATA)) {
    if (hashDir === 'ee864532555238e0c644') continue;
    const base = path.join(DATA, hashDir, key);
    if (!fs.existsSync(base)) continue;
    const walk = (d, rel) => {
      for (const e of fs.readdirSync(d, { withFileTypes: true })) {
        const q = path.join(d, e.name);
        const r = rel ? rel + '/' + e.name : e.name;
        if (e.isDirectory()) { walk(q, r); continue; }
        if (!seen.has(r)) seen.set(r, hashDir);
      }
    };
    walk(base, '');
  }

  let added = 0;
  for (const [rel, hash] of seen) {
    if (!cat.files[rel]) { cat.files[rel] = hash; added++; }
  }
  if (!added) { console.log(`${site}: 已是最新（${Object.keys(cat.files).length} 筆）`); continue; }

  const buf = Buffer.from(JSON.stringify(cat));
  const newHash = sha256(buf);
  const outPath = path.join(DATA, newHash.slice(0, 20), 'catalog', `${key}.json`);
  fs.mkdirSync(path.dirname(outPath), { recursive: true });
  fs.writeFileSync(outPath, buf);
  setDt(key, newHash);
  grandAdded += added;
  console.log(`${site}: +${added} 筆 → ${Object.keys(cat.files).length} 筆，catalog ${newHash.slice(0, 12)}`);
}
console.log(`\n合計補 ${grandAdded} 筆`);
