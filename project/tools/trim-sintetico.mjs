// trim-sintetico.mjs — 精簡 sintetico 套件：只保留飛行必要檔案
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';

const ROOT = path.resolve(import.meta.dirname, '..', '..');
const SITE = path.join(ROOT, 'site');
const BUNDLE = `${SITE}/assets/jogo-comum-N6X5D4u0.js`;
const NEW = 'research/sintetico';
const sha256 = b => crypto.createHash('sha256').update(b).digest('hex');
const H20 = h => h.slice(0, 20);

// 每個 bucket 的保留規則
const KEEP = {
  'research/sintetico': /^(game\.json|accepted\.json|visual\.json|map-descriptors\.json)$/,
  'research/sintetico/regions/queimado': /^(region\.json|height\.bin|landcover\.bin|world\/fisico\/relevo\/index\.json|world\/fisico\/relevo\/\d+_-?\d+\.bin|world\/ar\/.*|world\/overview\.bin|world\/distant\.json)$/,
  'research/sintetico/days/2026-09-16': /^(package\.json|weather\.json\.gz|air\/.*)$/
};
const DROP_ALL_OTHER_DAYS = true;

let js = fs.readFileSync(BUNDLE, 'utf8');

// 逐一處理 sintetico 的所有 bucket catalog
const catRoot = `${SITE}/_data`;
function walkCats(dir, out = []) {
  if (!fs.existsSync(dir)) return out;
  for (const f of fs.readdirSync(dir, { withFileTypes: true })) {
    const p = path.join(dir, f.name);
    if (f.isDirectory()) walkCats(p, out); else if (f.name.endsWith('.json')) out.push(p);
  }
  return out;
}

const processed = new Set();
for (const dir of fs.readdirSync(catRoot)) {
  const base = `${catRoot}/${dir}/catalog/${NEW}`;
  if (!fs.existsSync(base) && !fs.existsSync(`${base}.json`)) continue;
  for (const catFile of walkCats(base)) {
    const rel = path.relative(`${catRoot}/${dir}/catalog`, catFile).replace(/\\/g, '/').replace(/\.json$/, '');
    if (processed.has(rel)) continue;
    processed.add(rel);
    const cat = JSON.parse(fs.readFileSync(catFile, 'utf8'));
    const rule = KEEP[rel];
    let dropped = 0, kept = 0;
    for (const logical of Object.keys(cat.files || {})) {
      const keep = rule ? rule.test(logical) : false;
      if (!keep) { delete cat.files[logical]; dropped++; } else kept++;
    }
    const buf = Buffer.from(JSON.stringify(cat));
    const hash = sha256(buf);
    const dir2 = `${catRoot}/${H20(hash)}/catalog/${rel}`;
    fs.mkdirSync(dir2, { recursive: true });
    fs.writeFileSync(`${dir2}.json`, buf);
    js = js.replace(new RegExp('((?:`|")' + rel.replace(/\//g, '\\/') + '(?:`|"):`)[0-9a-f]{64}(`)'), `$1${hash}$2`);
    console.log(`${rel}: 保留 ${kept}、移除 ${dropped}`);
  }
}
fs.writeFileSync(BUNDLE, js, 'utf8');
console.log('Dt 已更新');
