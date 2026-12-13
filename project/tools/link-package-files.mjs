// link-package-files.mjs — 把 research/sc 的資料檔硬連結到 research/sintetico 路徑（含 bucket 前綴）
import fs from 'node:fs';
import path from 'node:path';

const ROOT = path.resolve(import.meta.dirname, '..', '..');
const SITE = path.join(ROOT, 'site');
const NEW = 'research/sintetico';
const OLD = 'research/sc';

function walkCats(dir, out = []) {
  for (const f of fs.readdirSync(dir, { withFileTypes: true })) {
    const p = path.join(dir, f.name);
    if (f.isDirectory()) walkCats(p, out);
    else if (f.name.endsWith('.json')) out.push(p);
  }
  return out;
}
const catRoot = `${SITE}/_data`;
let linked = 0, missing = 0;
for (const dir of fs.readdirSync(catRoot)) {
  const catDir = `${catRoot}/${dir}/catalog/${NEW}`;
  if (!fs.existsSync(catDir)) continue;
  for (const catFile of walkCats(catDir)) {
    let cat;
    try { cat = JSON.parse(fs.readFileSync(catFile, 'utf8')); } catch { continue; }
    // 相對 bucket 名稱（catalog 路徑中 NEW/ 之後的部分）
    const rel = path.relative(`${catRoot}/${dir}/catalog`, catFile).replace(/\\/g, '/').replace(/\.json$/, '');
    const relBucket = rel.slice(NEW.length).replace(/^\//, '');   // '' 或 'regions/queimado' 等
    const oldBase = OLD + (relBucket ? '/' + relBucket : '');
    const newBase = NEW + (relBucket ? '/' + relBucket : '');
    for (const [logical, hash20] of Object.entries(cat.files || {})) {
      const src = `${catRoot}/${hash20}/${oldBase}/${logical}`;
      const dst = `${catRoot}/${hash20}/${newBase}/${logical}`;
      if (!fs.existsSync(src)) { missing++; continue; }
      if (fs.existsSync(dst)) continue;
      fs.mkdirSync(path.dirname(dst), { recursive: true });
      try { fs.linkSync(src, dst); } catch { fs.copyFileSync(src, dst); }
      linked++;
    }
  }
}
console.log(`已連結 ${linked} 個檔案，來源缺失 ${missing} 個`);
