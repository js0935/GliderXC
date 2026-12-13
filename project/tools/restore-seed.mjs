// restore-seed.mjs — 把 Release 的種子包還原到 site/_data
// 用法：node restore-seed.mjs <gliderxc-seed.tar.gz>
// 內容：一份 day payload（15 站共用）、賽嘉主地圖 regions/queimado（不含 world/ar）、models/
import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';

const tar = process.argv[2];
if (!tar || !fs.existsSync(tar)) {
  console.error('usage: node restore-seed.mjs <gliderxc-seed.tar.gz>');
  process.exit(2);
}
const root = path.resolve(import.meta.dirname, '..', '..');
const tmp = path.join(root, 'build', 'seed-restore');
fs.rmSync(tmp, { recursive: true, force: true });
fs.mkdirSync(tmp, { recursive: true });
execFileSync('tar', ['-xzf', tar, '-C', tmp], { stdio: 'inherit' });

const data = path.join(root, 'site', '_data');
let n = 0;
const walk = (d, rel) => {
  for (const e of fs.readdirSync(d, { withFileTypes: true })) {
    const q = path.join(d, e.name);
    const r = rel ? rel + '/' + e.name : e.name;
    if (e.isDirectory()) { walk(q, r); continue; }
    const dst = path.join(data, r);
    fs.mkdirSync(path.dirname(dst), { recursive: true });
    if (!fs.existsSync(dst)) fs.copyFileSync(q, dst);
    n++;
  }
};
walk(path.join(tmp, '_data'), '');
console.log('restored ' + n + ' files into site/_data');
console.log('next: node project/tools/build-taiwan-maps.mjs  (重建 15 站地形)');
console.log('      powershell -File project/apk-project/build-apk.ps1');
