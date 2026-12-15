// prune-site.mjs — 刪掉 site/_data 裡沒被任何 catalog 引用的 hash 目錄（釋放磁碟）
// 保留：Dt 每個 bucket 的 catalog 目錄、catalog 內所有檔案的 hash 目錄、manifest 根目錄。
import fs from 'node:fs';
import path from 'node:path';
const ROOT = path.resolve(import.meta.dirname, '..', '..');
const SITE = path.join(ROOT, 'site');
const DATA = `${SITE}/_data`;
const BUNDLE = `${SITE}/assets/jogo-comum-cjBvasPn.js`;
const KEEP_EXTRA = ['ee864532555238e0c644', 'acef862c112de3aa0b68'];
const DRY = process.argv.includes('--dry');

const js = fs.readFileSync(BUNDLE, 'utf8');
const dt = {};
for (const p of js.match(/Dt=\{([^}]*)\}/)[1].split(',')) {
  const m = p.match(/^[`"]([^`"]+)[`"]:\s*[`"]([0-9a-f]{64})[`"]$/);
  if (m) dt[m[1]] = m[2];
}
const keep = new Set(KEEP_EXTRA);
for (const [bucket, h] of Object.entries(dt)) {
  keep.add(h.slice(0, 20));
  const catPath = `${DATA}/${h.slice(0, 20)}/catalog/${bucket}.json`;
  if (!fs.existsSync(catPath)) continue;
  const cat = JSON.parse(fs.readFileSync(catPath, 'utf8'));
  for (const v of Object.values(cat.files || {})) keep.add(v);
}
let removed = 0, bytes = 0;
const walk = (dir) => {
  for (const e of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, e.name);
    if (e.isDirectory()) walk(full); else bytes += fs.statSync(full).size;
  }
};
for (const d of fs.readdirSync(DATA)) {
  const full = path.join(DATA, d);
  if (!fs.statSync(full).isDirectory()) continue;
  if (keep.has(d)) continue;
  let b = 0;
  const size = (dir) => { for (const e of fs.readdirSync(dir, { withFileTypes: true })) { const f = path.join(dir, e.name); if (e.isDirectory()) size(f); else b += fs.statSync(f).size; } };
  size(full);
  bytes += b;
  if (!DRY) fs.rmSync(full, { recursive: true, force: true });
  removed++;
}
console.log(`保留 ${keep.size} 個 hash 目錄；${DRY ? '可移除' : '已移除'} ${removed} 個，釋放 ${(bytes / 1e9).toFixed(2)} GB`);
