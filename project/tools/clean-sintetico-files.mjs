// clean-sintetico-files.mjs — 刪除 sintetico 路徑下未被 catalog 引用的檔案（只刪硬連結名）
import fs from 'node:fs';
import path from 'node:path';

const ROOT = path.resolve(import.meta.dirname, '..', '..');
const SITE = path.join(ROOT, 'site');
const NEW = 'research/sintetico';

// 收集所有 sintetico catalog 引用的 (hash, logical)
const referenced = new Set();
const catRoot = `${SITE}/_data`;
function walkCats(dir, out = []) {
  if (!fs.existsSync(dir)) return out;
  for (const f of fs.readdirSync(dir, { withFileTypes: true })) {
    const p = path.join(dir, f.name);
    if (f.isDirectory()) walkCats(p, out); else if (f.name.endsWith('.json')) out.push(p);
  }
  return out;
}
for (const dir of fs.readdirSync(catRoot)) {
  const base = `${catRoot}/${dir}/catalog/${NEW}`;
  if (!fs.existsSync(base) && !fs.existsSync(`${base}.json`)) continue;
  for (const catFile of walkCats(base)) {
    let cat;
    try { cat = JSON.parse(fs.readFileSync(catFile, 'utf8')); } catch { continue; }
    for (const [logical, h] of Object.entries(cat.files || {})) referenced.add(`${h}/${logical}`);
  }
}

// 走訪 sintetico 資料目錄，刪除未引用者
let removed = 0, kept = 0;
for (const dir of fs.readdirSync(catRoot)) {
  const pkg = `${catRoot}/${dir}/${NEW}`;
  if (!fs.existsSync(pkg)) continue;
  const walk = (d) => {
    for (const f of fs.readdirSync(d, { withFileTypes: true })) {
      const p = path.join(d, f.name);
      if (f.isDirectory()) { walk(p); continue; }
      const logical = path.relative(pkg, p).replace(/\\/g, '/');
      if (referenced.has(`${dir}/${logical}`)) kept++;
      else { fs.unlinkSync(p); removed++; }
    }
  };
  walk(pkg);
}
console.log(`保留 ${kept}、刪除 ${removed} 個未引用硬連結`);
