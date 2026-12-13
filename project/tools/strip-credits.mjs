// strip-credits.mjs — 移除所有版權/授權/出處資訊
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';

const ROOT = path.resolve(import.meta.dirname, '..', '..');
const SITE = path.join(ROOT, 'site');
const LICENSE_RE = /copyright|licen[çc]a|licen[cs]e|©|CC BY|Open-Meteo/i;
let changed = 0;

function walk(dir, out = []) {
  for (const f of fs.readdirSync(dir, { withFileTypes: true })) {
    const p = path.join(dir, f.name);
    if (f.isDirectory()) { if (f.name !== '_data') walk(p, out); }
    else out.push(p);
  }
  return out;
}

function stripComments(src) {
  return src.replace(/\/\*[\s\S]*?\*\//g, (m) => (LICENSE_RE.test(m) ? '' : m));
}

function stripStrings(src) {
  src = src.replace(/("(?:creditos|opcoes\.creditos)[A-Za-z0-9.\-]*":)`[^`]*`/g, '$1``');
  src = src.replace(/Open-Meteo \(CC BY 4\.0\)\.?/g, '')
           .replace(/\(CC BY 4\.0\)/g, '')
           .replace(/CC BY 4\.0/g, '')
           .replace(/Open-Meteo/g, '');
  // 資料欄位型授權資訊（OSM 等）
  src = src.replace(/(license|credit|via):`[^`]*`/g, '$1:``')
         .replace(/https?:\/\/www\.openstreetmap\.org\/copyright/g, '')
         .replace(/OpenStreetMap/g, '')
         .replace(/Overpass( API)?/g, '')
         .replace(/ODbL( 1\.0)?/g, '');  return src;
}

for (const f of walk(SITE)) {
  if (!/\.(js|html|css)$/.test(f)) continue;
  const orig = fs.readFileSync(f, 'utf8');
  let s = stripComments(orig);
  s = stripStrings(s);
  if (s !== orig) { fs.writeFileSync(f, s, 'utf8'); changed++; console.log('清理 ' + path.basename(f)); }
}

function scrubJson(obj) {
  if (Array.isArray(obj)) return obj.map(scrubJson);
  if (obj && typeof obj === 'object') {
    const out = {};
    for (const [k, v] of Object.entries(obj)) {
      if (/^(provenance|license|licenca|licença|credits)$/i.test(k)) continue;
      if (typeof v === 'string' && /Lucca|Meshy|director-approved|não aprovado|nao aprovado/i.test(v)) continue;
      out[k] = scrubJson(v);
    }
    return out;
  }
  return obj;
}
for (const name of ['assets.manifest-BoCTNAj_.json', 'source-manifest-CH71HXuY.json']) {
  const f = path.join(SITE, 'assets', name);
  if (!fs.existsSync(f)) continue;
  const j = JSON.parse(fs.readFileSync(f, 'utf8'));
  fs.writeFileSync(f, JSON.stringify(scrubJson(j)), 'utf8');
  changed++; console.log('清理 ' + name);
}

const GAME = path.join(SITE, '_data/9652a34f52fdd8a95efb/research/sc/game.json');
const DESC = path.join(SITE, '_data/fd854fa1150b306b07db/research/sc/map-descriptors.json');
if (fs.existsSync(GAME)) {
  let g = fs.readFileSync(GAME, 'utf8');
  g = g.replace(/"credits":\{[^}]*\},?/g, '').replace(/Open-Meteo \(CC BY 4\.0\)\.?/g, '');
  const buf = Buffer.from(g, 'utf8');
  fs.writeFileSync(GAME, buf);
  const sha = crypto.createHash('sha256').update(buf).digest('hex');
  if (fs.existsSync(DESC)) {
    let d = fs.readFileSync(DESC, 'utf8');
    d = d.replace(/"deployment":\{[^}]*\}/g, `"deployment":{"path":"research/sc/game.json","bytes":${buf.length},"sha256":"${sha}"}`);
    fs.writeFileSync(DESC, d, 'utf8');
    console.log(`game.json 已清理並同步雜湊 (bytes=${buf.length}, sha=${sha.slice(0, 16)}…)`);
    changed++;
  }
}
console.log(`完成：${changed} 個檔案`);
