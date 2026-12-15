// clone-research-package.mjs — 複製 research/sc 為新的 research 套件（相同內容、新路徑）
// 產出：_data/<hash>/catalog/research/<newName>/… 的各 bucket catalog，並在 Dt 註冊
// 由於檔案內容相同 → 所有檔案 hash 不變 → 不需要複製任何資料檔
import fs from 'node:fs';
import crypto from 'node:crypto';
import path from 'node:path';

const ROOT = path.resolve(import.meta.dirname, '..', '..');
const SITE = path.join(ROOT, 'site');
const BUNDLE = `${SITE}/assets/jogo-comum-Z7LvalcD.js`;
const NEW = process.argv[2] || 'research/sintetico';   // 新套件名（bucket 前綴）
const SRC = 'research/sc';

// 原始 Dt（從 bundle 讀）
let js = fs.readFileSync(BUNDLE, 'utf8');
const m = js.match(/var Et=`[^`]*`,Dt=\{([\s\S]*?)\},Ot=/);
if (!m) throw new Error('找不到 Dt');
const dtSrc = m[1];
const entries = [...dtSrc.matchAll(/(?:(\w+)|"([^"]+)"):`([0-9a-f]{64})`/g)].map(x => ({ key: x[1] || x[2], hash: x[3] }));
console.log(`原始 Dt 共 ${entries.length} 個 bucket`);

const sha256 = b => crypto.createHash('sha256').update(b).digest('hex');

let added = 0;
const newDt = [];
for (const e of entries) {
  if (!e.key.startsWith(SRC)) continue;
  const rel = e.key === SRC ? '' : e.key.slice(SRC.length + 1);          // 例如 regions/queimado
  const newKey = rel ? `${NEW}/${rel}` : NEW;
  const oldCat = `${SITE}/_data/${e.hash.slice(0, 20)}/catalog/${e.key}.json`;
  if (!fs.existsSync(oldCat)) { console.log(`缺 catalog: ${e.key}`); continue; }
  const catBytes = fs.readFileSync(oldCat);
  const catHash = sha256(catBytes);            // 與 Dt 的 64-hex 相同（驗證）
  if (catHash !== e.hash) console.log(`警告：${e.key} catalog hash 不符`);
  const destDir = `${SITE}/_data/${catHash.slice(0, 20)}/catalog/${NEW}${rel ? '/' + rel : ''}`;
  fs.mkdirSync(destDir, { recursive: true });
  fs.writeFileSync(`${destDir}.json`, catBytes);
  newDt.push({ key: newKey, hash: catHash });
  added++;
}
console.log(`已複製 ${added} 個 bucket catalog → research/${NEW}`);

// 在 Dt 加入新 bucket（若尚未存在）
const ins = newDt
  .filter(e => !dtSrc.includes(`\`${e.key}\``))
  .map(e => `${JSON.stringify(e.key)}:\`${e.hash}\``)
  .join(',');
if (ins) {
  js = js.replace(/(var Et=`[^`]*`,Dt=\{)/, `$1${ins},`);
  fs.writeFileSync(BUNDLE, js, 'utf8');
  console.log(`Dt 已加入 ${newDt.length} 個新 bucket`);
} else console.log('Dt 已是最新');
