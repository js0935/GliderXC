// audit-assets.mjs — 掃描所有引用，列出本地缺少的靜態資產
import fs from 'node:fs';
import path from 'node:path';

const ROOT = path.resolve(import.meta.dirname, '..', '..');
const SITE = path.join(ROOT, 'site');
const missing = new Set();

function walk(dir, out = []) {
  for (const f of fs.readdirSync(dir, { withFileTypes: true })) {
    const p = path.join(dir, f.name);
    if (f.isDirectory()) {
      if (f.name === '_data' || f.name === 'node_modules') continue;
      walk(p, out);
    } else if (/\.(js|html|css|json)$/.test(f.name)) out.push(p);
  }
  return out;
}

const files = walk(SITE);
for (const f of files) {
  const c = fs.readFileSync(f, 'utf8');
  // 1) /assets/<name> 絕對引用
  for (const m of c.matchAll(/\/assets\/([A-Za-z0-9._\-]+)/g)) {
    const p = path.join(SITE, 'assets', m[1]);
    if (!fs.existsSync(p)) missing.add(`assets/${m[1]}`);
  }
  // 2) CSS url(...)
  for (const m of c.matchAll(/url\((?:"|')?(\/?[A-Za-z0-9._\/\-]+)(?:"|')?\)/g)) {
    let u = m[1];
    if (u.startsWith('data:')) continue;
    const rel = u.startsWith('/') ? u.slice(1) : u;
    if (!rel.startsWith('assets') && !rel.startsWith('_site') && !rel.startsWith('_data')) continue;
    if (!fs.existsSync(path.join(SITE, rel))) missing.add(rel);
  }
  // 3) 動態 chunk 名稱（hash 樣式）
  for (const m of c.matchAll(/`\.\/([a-z0-9][a-z0-9\-]*-[A-Za-z0-9_\-]{8}\.(?:js|css))`/g)) {
    if (!fs.existsSync(path.join(SITE, 'assets', m[1]))) missing.add(`assets/${m[1]}`);
  }
}

const list = [...missing].sort();
console.log(`引用掃描: ${files.length} 個檔案, 缺少 ${list.length} 個`);
for (const m of list) console.log('MISS ' + m);
fs.writeFileSync('D:/GliderXC/project/audit-missing.txt', list.join('\n'), 'utf8');
