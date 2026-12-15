// drop-missing.mjs — 移除 catalog 中指向不存在檔案的條目（修掉 prune 造成的斷鏈）
import fs from 'node:fs';
import crypto from 'node:crypto';
import path from 'node:path';
const ROOT = path.resolve(import.meta.dirname, '..', '..');
const SITE = path.join(ROOT, 'site');
const DATA = `${SITE}/_data`;
const BUNDLE = `${SITE}/assets/jogo-comum-Z7LvalcD.js`;
const sha256 = b => crypto.createHash('sha256').update(b).digest('hex');
const H20 = h => h.slice(0, 20);

let js = fs.readFileSync(BUNDLE, 'utf8');
const dtBody = () => js.match(/Dt=\{([^}]*)\}/)[1];
const entries = {};
for (const p of dtBody().split(',')) {
  const m = p.match(/^[`"]([^`"]+)[`"]:\s*[`"]([0-9a-f]{64})[`"]$/);
  if (m) entries[m[1]] = m[2];
}

let total = 0;
for (const [bucket, h] of Object.entries(entries)) {
  const catPath = `${DATA}/${H20(h)}/catalog/${bucket}.json`;
  if (!fs.existsSync(catPath)) continue;
  const cat = JSON.parse(fs.readFileSync(catPath, 'utf8'));
  let dropped = 0;
  for (const [logical, fh] of Object.entries(cat.files || {})) {
    const p = `${DATA}/${fh}/${bucket}/${logical}`;
    if (!fs.existsSync(p)) { delete cat.files[logical]; dropped++; }
  }
  if (!dropped) continue;
  const buf = Buffer.from(JSON.stringify(cat));
  const nh = sha256(buf);
  const dir = `${DATA}/${H20(nh)}/catalog/${bucket}`;
  fs.mkdirSync(dir, { recursive: true });
  fs.writeFileSync(`${dir}.json`, buf);
  const re = new RegExp('([`"]' + bucket.replace(/\//g, '\\/') + '[`"]:\\s*[`"])[0-9a-f]{64}(`)');
  js = js.replace(re, `$1${nh}$2`);
  console.log(`${bucket}: 移除 ${dropped} 個缺檔條目`);
  total += dropped;
}
fs.writeFileSync(BUNDLE, js, 'utf8');
console.log(`共移除 ${total} 個條目`);
