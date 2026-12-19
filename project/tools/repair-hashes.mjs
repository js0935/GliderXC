// repair-hashes.mjs — 修正 catalog 內「目錄名 ≠ 內容雜湊」的條目，並從線上取回被污染的原始檔
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';

const ROOT = path.resolve(import.meta.dirname, '..', '..');
const SITE = path.join(ROOT, 'site');
const DATA = `${SITE}/_data`;
const BUNDLE = `${SITE}/assets/jogo-comum-_YuizaTG.js`;
const AB = `${SITE}/assets/abertura-o7pBDO5F.js`;
const sha256 = b => crypto.createHash('sha256').update(b).digest('hex');
const H20 = h => h.slice(0, 20);
const EXCLUDE_DAYS = ['2024-10-31', '2024-10-13', '2024-04-06', '2022-09-24', '2021-10-25'];

let js = fs.readFileSync(BUNDLE, 'utf8');
const dt = {};
for (const pair of js.match(/Dt=\{([^}]*)\}/)[1].split(',')) {
  const m = pair.match(/^[`"]([^`"]+)[`"]:\s*[`"]([0-9a-f]{64})[`"]$/);
  if (m) dt[m[1]] = m[2];
}

// ---- 1) 從線上取回 sc 的 4 個頂層檔（被硬連結污染）----
const ORIGINALS = [
  ['game.json', '9652a34f52fdd8a95efb'],
  ['accepted.json', '3b0b3705bda2345b6261'],
  ['visual.json', '050e84a9b8a00c457e4d'],
  ['map-descriptors.json', 'fd854fa1150b306b07db'],
];
const fetched = {};
for (const [name, h] of ORIGINALS) {
  const resp = await fetch(`https://gliderxc.com/_data/${h}/research/sc/${name}`, { redirect: 'follow' }).catch(() => null);
  if (!resp || !resp.ok) { console.log(`取回 ${name} 失敗（${resp ? resp.status : 'no net'}）`); continue; }
  const buf = Buffer.from(await resp.arrayBuffer());
  if (buf.length < 50) { console.log(`取回 ${name} 內容過短，略過`); continue; }
  const rh = sha256(buf);
  const dir = `${DATA}/${H20(rh)}/research/sc`;
  fs.mkdirSync(dir, { recursive: true });
  fs.writeFileSync(`${dir}/${name}`, buf);
  fetched[name] = rh;
  console.log(`取回 research/sc/${name} → ${H20(rh)} (${buf.length} B)  ${name === 'game.json' ? buf.toString('utf8').slice(0, 160).replace(/\n/g, ' ') : ''}`);
}

// ---- 2) 掃描每個 bucket 的檔案位置索引 ----
const index = new Map();   // `${bucket}/${logical}` -> 實際檔案路徑
for (const d of fs.readdirSync(DATA)) {
  const dp = path.join(DATA, d);
  if (!fs.statSync(dp).isDirectory()) continue;
  const walk = (dir, rel) => {
    for (const e of fs.readdirSync(dir, { withFileTypes: true })) {
      const full = path.join(dir, e.name);
      const r = rel ? `${rel}/${e.name}` : e.name;
      if (e.isDirectory()) { if (e.name !== 'catalog') walk(full, r); }
      else index.set(r, full);
    }
  };
  walk(dp, '');
}

let fixed = 0, missing = 0, bucketsChanged = 0;
const newBucketHash = {};

for (const bucket of Object.keys(dt)) {
  const day = bucket.match(/\/days\/(\d{4}-\d{2}-\d{2})$/);
  if (day && EXCLUDE_DAYS.includes(day[1])) continue;
  const catPath = `${DATA}/${H20(dt[bucket])}/catalog/${bucket}.json`;
  if (!fs.existsSync(catPath)) { console.log(`跳過（無 catalog）${bucket}`); continue; }
  const cat = JSON.parse(fs.readFileSync(catPath, 'utf8'));
  let changed = 0;
  for (const [logical, h] of Object.entries(cat.files || {})) {
    // 優先：catalog 指的路徑；否則掃描索引
    let src = `${DATA}/${h}/${bucket}/${logical}`;
    if (!fs.existsSync(src)) src = index.get(`${bucket}/${logical}`) || null;
    if (!src || !fs.existsSync(src)) {
      if (bucket === 'research/sc' && fetched[logical]) {
        cat.files[logical] = fetched[logical]; changed++; fixed++;
      } else { if (missing < 8) console.log(`  ✗ 找不到 ${bucket}/${logical}`); missing++; }
      continue;
    }
    const buf = fs.readFileSync(src);
    const real = sha256(buf);
    if (H20(real) === h) continue;
    const dstDir = `${DATA}/${H20(real)}/${bucket}`;
    fs.mkdirSync(path.dirname(`${dstDir}/${logical}`), { recursive: true });
    const dst = `${dstDir}/${logical}`;
    if (dst !== src) {
      if (!fs.existsSync(dst)) fs.copyFileSync(src, dst);
    }
    cat.files[logical] = H20(real);
    changed++; fixed++;
  }
  // 對 sc 的頂層 4 檔強制採用線上版本
  if (bucket === 'research/sc') {
    for (const [name, h] of Object.entries(fetched)) {
      if (cat.files[name] !== H20(h)) { cat.files[name] = H20(h); changed++; }
    }
  }
  if (changed) {
    const buf = Buffer.from(JSON.stringify({ format: 1, files: cat.files }));
    const nh = sha256(buf);
    const dir = `${DATA}/${H20(nh)}/catalog/${bucket}`;
    fs.mkdirSync(dir, { recursive: true });
    fs.writeFileSync(`${dir}.json`, buf);
    newBucketHash[bucket] = nh;
    bucketsChanged++;
    console.log(`${bucket}: 修正 ${changed} 個條目 → ${H20(nh)}`);
  }
}

// ---- 3) 更新 Dt 與 Vp ----
for (const [bucket, nh] of Object.entries(newBucketHash)) {
  const re = new RegExp('([`"]' + bucket.replace(/\//g, '\\/') + '[`"]:\\s*[`"])[0-9a-f]{64}(`)');
  if (!re.test(js)) { console.log(`Dt 無此鍵 ${bucket}`); continue; }
  js = js.replace(re, `$1${nh}$2`);
}
fs.writeFileSync(BUNDLE, js, 'utf8');

let ab = fs.readFileSync(AB, 'utf8');
for (const [bucket, nh] of Object.entries(newBucketHash)) {
  if (!/^research\/[^/]+$/.test(bucket)) continue;
  const region = bucket.split('/')[1];
  const re = new RegExp('(legacyParam:`pesquisa-' + region + '`[^}]*?catalogSHA256:`)[0-9a-f]{64}(`,filesSHA256:`)[0-9a-f]{64}');
  if (re.test(ab)) { ab = ab.replace(re, `$1${nh}$2${nh}`); }
}
fs.writeFileSync(AB, ab, 'utf8');

console.log(`\n修正 ${fixed} 個條目，${bucketsChanged} 個 bucket 更新，缺檔 ${missing}`);
