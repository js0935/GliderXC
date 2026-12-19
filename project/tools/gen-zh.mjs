// gen-zh.mjs — 合併 i18n/zh-parts\*.json → 檢查覆蓋率 → 產生 site/assets/zh-Hant-UcaAhqU5.js
import fs from 'node:fs';
import path from 'node:path';

const en = JSON.parse(fs.readFileSync('i18n/en.json', 'utf8'));
const enKeys = Object.keys(en).sort();

const partsDir = 'i18n/zh-parts';
const zh = Object.create(null);
for (const f of fs.readdirSync(partsDir).filter(f => f.endsWith('.json')).sort()) {
  const part = JSON.parse(fs.readFileSync(path.join(partsDir, f), 'utf8'));
  for (const [k, v] of Object.entries(part)) {
    if (zh[k]) throw new Error(`重複 key ${k}（${f}）`);
    zh[k] = v;
  }
}

// 驗證：key 集合需與 en 完全一致；複數值只能放 other
const zhKeys = Object.keys(zh).sort();
const missing = enKeys.filter(k => !(k in zh));
const extra = zhKeys.filter(k => !(k in en));
for (const [k, v] of Object.entries(zh)) {
  const cats = v && typeof v === 'object' ? Object.keys(v) : null;
  if (cats && cats.some(c => c !== 'other')) throw new Error(`${k}：繁中只能有 other 類別（得：${cats}）`);
  if (cats === null && typeof v !== 'string') throw new Error(`${k}：值型態錯誤`);
  // 佔位符檢查：與 en 相同集合
  const ph = s => [...String(s).matchAll(/\{[a-zA-Z0-9.:_]+\}/g)].map(x => x[0]).sort().join('|');
  if (cats === null && ph(en[k]) !== ph(v)) throw new Error(`${k}：佔位符不一致\n  en: ${ph(en[k])}\n  zh: ${ph(v)}`);
}
if (missing.length) console.log(`缺 ${missing.length} 個 key（會退回葡文）：\n` + missing.slice(0, 20).join('\n'));
if (extra.length) throw new Error(`多出 ${extra.length} 個 en 沒有的 key：${extra.slice(0, 10).join(', ')}`);

const js = 'var J=' + JSON.stringify(zh) + ';export{J as default};\n';
fs.writeFileSync('site/assets/zh-Hant-UcaAhqU5.js', js, 'utf8');
console.log(`zh-Hant-UcaAhqU5.js 已產生：${zhKeys.length} keys（en 共 ${enKeys.length}），大小 ${(js.length / 1024).toFixed(0)} KB`);
