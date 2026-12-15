// repair-sintetico-files.mjs — 重建 sintetico 的客製 region.json 與 game.json（正確內容、正確 hash）
import fs from 'node:fs';
import crypto from 'node:crypto';
import path from 'node:path';
const ROOT = path.resolve(import.meta.dirname, '..', '..');
const SITE = path.join(ROOT, 'site');
const sha256 = b => crypto.createHash('sha256').update(b).digest('hex');
const H20 = h => h.slice(0, 20);

// 1) region.json：原始（b242ff35）→ 賽嘉覆寫 → 應得 639b5bd6…
const origR = fs.readFileSync(`${SITE}/_data/b242ff35a38b8eb6351e/research/sc/regions/queimado/region.json`, 'utf8');
const region = JSON.parse(origR);
region.origin = { lat: 22.785, lon: 120.655 };
region.id = 'sintetico';
region.name = 'Sai Jia, Pingtung (TW)';
const rBuf = Buffer.from(JSON.stringify(region));
const rHash = sha256(rBuf);
console.log('region.json →', H20(rHash), rHash === '639b5bd65aac25c13d94' + '' ? '(與參考一致)' : '');
const rDir = `${SITE}/_data/${H20(rHash)}/research/sintetico/regions/queimado`;
fs.mkdirSync(rDir, { recursive: true });
fs.writeFileSync(`${rDir}/region.json`, rBuf);

// 2) game.json：原始（9652a34f）→ 賽嘉覆寫
const origG = fs.readFileSync(`${SITE}/_data/9652a34f52fdd8a95efb/research/sc/game.json`, 'utf8');
const game = JSON.parse(origG);
game.map.defaults.taskId = 'saijia-livre';
game.map.defaults.missions = [{ id: 'livre', taskId: 'saijia-livre' }];
game.map.defaults.offeredDistances = ['livre'];
game.map.origin = { lat: 22.785, lon: 120.655 };
game.map.id = 'sintetico';
game.map.name = 'Sai Jia, Pingtung (TW)';
const gBuf = Buffer.from(JSON.stringify(game));
const gHash = sha256(gBuf);
console.log('game.json →', H20(gHash));
const gDir = `${SITE}/_data/${H20(gHash)}/research/sintetico`;
fs.mkdirSync(gDir, { recursive: true });
fs.writeFileSync(`${gDir}/game.json`, gBuf);

// 3) 檢查 sintetico 三個 catalog 引用的 hash 與實際檔案一致
const js = fs.readFileSync(`${SITE}/assets/jogo-comum-0JzNk2bE.js`, 'utf8');
for (const bucket of ['research/sintetico', 'research/sintetico/regions/queimado', 'research/sintetico/days/2026-09-16']) {
  const m = js.match(new RegExp('(?:`|")' + bucket.replace(/\//g, '\\/') + '(?:`|"):`([0-9a-f]{64})`'));
  if (!m) { console.log('缺 Dt: ' + bucket); continue; }
  const cat = JSON.parse(fs.readFileSync(`${SITE}/_data/${H20(m[1])}/catalog/${bucket}.json`, 'utf8'));
  let missing = 0;
  for (const [logical, h] of Object.entries(cat.files || {})) {
    if (!fs.existsSync(`${SITE}/_data/${h}/${bucket}/${logical}`)) missing++;
  }
  console.log(`${bucket}: ${Object.keys(cat.files).length} 檔，缺 ${missing}`);
}
