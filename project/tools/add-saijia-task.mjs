// add-saijia-task.mjs — 賽嘉任務：oq 新任務 + sintetico 專屬 game.json（新 taskId/missions）
import fs from 'node:fs';
import crypto from 'node:crypto';
import path from 'node:path';

const ROOT = path.resolve(import.meta.dirname, '..', '..');
const SITE = path.join(ROOT, 'site');
const A = `${SITE}/assets`;
const BUNDLE = `${A}/jogo-comum-CwYuAyj0.js`;
const BUCKET = 'research/sintetico/regions/queimado';
const TOPBUCKET = 'research/sintetico';
const sha256 = b => crypto.createHash('sha256').update(b).digest('hex');
const H20 = h => h.slice(0, 20);

// ---------- 1) oq 新任務 ----------
let js = fs.readFileSync(BUNDLE, 'utf8');
if (!js.includes('saijia-livre')) {
  const task = '{id:`saijia-livre`,name:`Voo em Sai Jia`,region:`sintetico`,description:``,steps:[{kind:`launch`,id:`sintetico-rampa`,name:`Rampa Sai Jia`,lat:22.785,lon:120.655,source:``,action:`Decolar`,elevation:825},{kind:`landing`,id:`saijia-campo`,name:`Campo de Sai Jia`,lat:22.775,lon:120.648,source:``,action:`Pousar`,elevation:324}]}';
  // 插在 oq 陣列開頭
  const anchor = 'var oq=[';
  if (!js.includes(anchor)) throw new Error('oq 錨點不符');
  js = js.replace(anchor, anchor + task + ',');
  fs.writeFileSync(BUNDLE, js, 'utf8');
  console.log('oq：已加入 saijia-livre 任務');
} else console.log('oq：已有 saijia-livre');

// ---------- 2) sintetico 專屬 game.json ----------
let js2 = fs.readFileSync(BUNDLE, 'utf8');
const m = js2.match(new RegExp('(?:`|")' + BUCKET.replace(/\//g, '\\/') + '(?:`|"):`([0-9a-f]{64})`'));
const cat = JSON.parse(fs.readFileSync(`${SITE}/_data/${H20(m[1])}/catalog/${BUCKET}.json`, 'utf8'));
// 目前 sintetico 套件的 game.json（在 top bucket）
const mTop = js2.match(new RegExp('(?:`|")' + TOPBUCKET.replace(/\//g, '\\/') + '(?:`|"):`([0-9a-f]{64})`'));
const topCat = JSON.parse(fs.readFileSync(`${SITE}/_data/${H20(mTop[1])}/catalog/${TOPBUCKET}.json`, 'utf8'));
const gameHash = topCat.files['game.json'];
const gamePath = `${SITE}/_data/${H20(gameHash)}/${TOPBUCKET}/game.json`;
const game = JSON.parse(fs.readFileSync(gamePath, 'utf8'));

// 改任務/座標
game.map.defaults.taskId = 'saijia-livre';
game.map.defaults.missions = [{ id: 'livre', taskId: 'saijia-livre' }];
game.map.defaults.offeredDistances = ['livre'];
if (game.map) {
  game.map.origin = { lat: 22.785, lon: 120.655 };
  game.map.id = 'sintetico';
  game.map.name = 'Sai Jia, Pingtung (TW)';
}
// 寫新檔
const gBuf = Buffer.from(JSON.stringify(game));
const gHash = sha256(gBuf);
const gDir = `${SITE}/_data/${H20(gHash)}/${TOPBUCKET}`;
fs.mkdirSync(gDir, { recursive: true });
fs.writeFileSync(`${gDir}/game.json`, gBuf);
topCat.files['game.json'] = H20(gHash);
const topBuf = Buffer.from(JSON.stringify(topCat));
const topHash = sha256(topBuf);
const topDir = `${SITE}/_data/${H20(topHash)}/catalog/${TOPBUCKET}`;
fs.mkdirSync(topDir, { recursive: true });
fs.writeFileSync(`${topDir}.json`, topBuf);
js2 = js2.replace(new RegExp('((?:`|")' + TOPBUCKET.replace(/\//g, '\\/') + '(?:`|"):`)[0-9a-f]{64}(`)'), `$1${topHash}$2`);
fs.writeFileSync(BUNDLE, js2, 'utf8');
console.log(`game.json → ${H20(gHash)}，top catalog → ${H20(topHash)}，Dt 同步`);
