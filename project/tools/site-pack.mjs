// site-pack.mjs — 把 16 個台灣站點的地形檔打包成 App 內可切換的目錄
// 來源 bucket：research/<site>/regions/queimado（Dt 表）
// 目的：site/_sites/<site>/<logical>（height.bin / landcover.bin / world/fisico/relevo/*）
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';

const ROOT = path.resolve(import.meta.dirname, '..', '..');
const SITE = path.join(ROOT, 'site');
const DATA = `${SITE}/_data`;
const OUT = `${SITE}/_sites`;
const js = fs.readFileSync(`${SITE}/assets/jogo-comum-4y-ItrbV.js`, 'utf8');
const dt = {};
for (const pair of js.match(/Dt=\{([^}]*)\}/)[1].split(',')) {
  const m = pair.match(/^\s*[`"]([^`"]+)[`"]\s*:\s*[`"]([0-9a-f]{64})[`"]\s*$/);
  if (m) dt[m[1]] = m[2];
}
const H20 = h => h.slice(0, 20);
const sha256 = b => crypto.createHash('sha256').update(b).digest('hex');
const SWAP = k => k === 'height.bin' || k === 'landcover.bin' || k.startsWith('world/fisico/relevo/');

const buckets = Object.keys(dt).filter(k => k.startsWith('research/') && k.endsWith('/regions/queimado'));
const sites = buckets.map(k => k.split('/')[1]).filter(s => s !== 'sc');
console.log('站點:', sites.length, sites.join(','));

let total = 0, copied = 0, bad = 0;
for (const bucket of buckets) {
  const site = bucket.split('/')[1];
  if (site === 'sc') continue;
  const catPath = `${DATA}/${H20(dt[bucket])}/catalog/${bucket}.json`;
  if (!fs.existsSync(catPath)) { console.log('✗ catalog 缺', bucket); bad++; continue; }
  const files = JSON.parse(fs.readFileSync(catPath, 'utf8')).files;
  const keys = Object.keys(files).filter(SWAP);
  const dest = `${OUT}/${site}`;
  fs.mkdirSync(dest, { recursive: true });
  let n = 0, bytes = 0;
  for (const k of keys) {
    const cands = [
      `${DATA}/${files[k]}/${bucket}/${k}`,
      `${DATA}/${files[k]}/${k}`,
      `${DATA}/${H20(files[k])}/${bucket}/${k}`
    ];
    const src = cands.find(c => fs.existsSync(c));
    if (!src) { console.log('  ✗ 缺檔', site, k); bad++; continue; }
    const buf = fs.readFileSync(src);
    if (sha256(buf).slice(0, 20) !== files[k]) { console.log('  ✗ 雜湊不符', site, k); bad++; continue; }
    const to = `${dest}/${k}`;
    fs.mkdirSync(path.dirname(to), { recursive: true });
    fs.writeFileSync(to, buf);
    n++; bytes += buf.length;
  }
  total += bytes; copied += n;
  console.log(`✓ ${site.padEnd(12)} ${n} 檔 ${(bytes / 1048576).toFixed(1)} MB`);
}
console.log(`合計 ${copied} 檔 ${(total / 1048576).toFixed(1)} MB → ${OUT}`);
console.log(`問題 ${bad} 個`);
