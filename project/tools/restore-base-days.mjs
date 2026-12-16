// restore-base-days.mjs — 把 days/ 與 models/ 條目補回 base catalog（從磁碟上找得到的檔案）
import fs from 'node:fs';
import crypto from 'node:crypto';
import path from 'node:path';
const ROOT = path.resolve(import.meta.dirname, '..', '..');
const SITE = path.join(ROOT, 'site');
const DATA = `${SITE}/_data`;
const BUNDLE = `${SITE}/assets/jogo-comum-4y-ItrbV.js`;
const sha256 = b => crypto.createHash('sha256').update(b).digest('hex');
const H20 = h => h.slice(0, 20);

let js = fs.readFileSync(BUNDLE, 'utf8');
const dtBody = () => js.match(/Dt=\{([^}]*)\}/)[1];
const dtOf = k => {
  const m = dtBody().match(new RegExp('[`"]' + k.replace(/\//g, '\\/') + '[`"]:`([0-9a-f]{64})`'));
  return m ? m[1] : null;
};
const cat = JSON.parse(fs.readFileSync(`${DATA}/${H20(dtOf('base'))}/catalog/base.json`, 'utf8')).files;

// 掃描所有 _data/<h>/days/** 與 models/**
const found = new Map();
for (const d of fs.readdirSync(DATA)) {
  const dp = `${DATA}/${d}`;
  if (!fs.statSync(dp).isDirectory()) continue;
  for (const sub of ['days', 'models']) {
    const root = `${dp}/${sub}`;
    if (!fs.existsSync(root)) continue;
    const walk = (dir, rel) => {
      for (const e of fs.readdirSync(dir, { withFileTypes: true })) {
        const full = `${dir}/${e.name}`;
        const r = rel ? `${rel}/${e.name}` : e.name;
        if (e.isDirectory()) walk(full, r);
        else found.set(`${sub}/${r}`, d);
      }
    };
    walk(root, '');
  }
}
console.log(`磁碟上找到 ${found.size} 個 days/models 檔案`);

let added = 0;
for (const [logical, h20] of found) {
  if (cat[logical]) continue;
  cat[logical] = h20;
  added++;
}
console.log(`補回 ${added} 個條目`);

const catBuf = Buffer.from(JSON.stringify({ format: 1, files: cat }));
const nh = sha256(catBuf);
const cdir = `${DATA}/${H20(nh)}/catalog/base`;
fs.mkdirSync(cdir, { recursive: true });
fs.writeFileSync(`${cdir}.json`, catBuf);
js = js.replace(/([`"]base[`"]:\s*[`"])[0-9a-f]{64}(`)/, `$1${nh}$2`);
fs.writeFileSync(BUNDLE, js, 'utf8');
console.log(`base catalog → ${H20(nh)}（${Object.keys(cat).length} 檔）`);
