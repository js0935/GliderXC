// sync-vp-hashes.mjs — Vp 條目的 catalogSHA256/filesSHA256 必須等於 Dt 內該 bucket 的實際雜湊
// 否則 km(Vp) 會把條目濾掉 → jm 空 → Nm() 拋「Rampa regional desconhecida」
import fs from 'node:fs';
import crypto from 'node:crypto';
const P = 'D:/GliderXC/site/assets/abertura-A0GX5AKb.js';
const BUNDLE = 'D:/GliderXC/site/assets/jogo-comum-0JzNk2bE.js';
const DATA = 'D:/GliderXC/site/_data';
const sha256 = b => crypto.createHash('sha256').update(b).digest('hex');
const H20 = h => h.slice(0, 20);

const js = fs.readFileSync(BUNDLE, 'utf8');
const dt = js.match(/Dt=\{([^}]*)\}/)[1];
const dtOf = k => {
  const m = dt.match(new RegExp('[`"]' + k.replace(/\//g, '\\/') + '[`"]:`([0-9a-f]{64})`'));
  return m ? m[1] : null;
};
let t = fs.readFileSync(P, 'utf8');

for (const path of ['research/sintetico']) {
  const h = dtOf(path);
  if (!h) { console.log('Dt 缺', path); continue; }
  const catPath = `${DATA}/${H20(h)}/catalog/${path}.json`;
  if (!fs.existsSync(catPath)) { console.log('跳過（catalog 已不存在）', path); continue; }
  const cat = JSON.parse(fs.readFileSync(catPath, 'utf8'));
  const n = Object.keys(cat.files).length;
  const re = new RegExp('(path:`' + path.replace(/\//g, '\\/') + '`,legacyParam:`pesquisa-[^`]+`,catalogSHA256:`)[0-9a-f]{64}(`,filesSHA256:`)[0-9a-f]{64}(`,files:)\\d+');
  if (!re.test(t)) { console.log('Vp 樣式未命中', path); continue; }
  t = t.replace(re, `$1${h}$2${h}$3${n}`);
  console.log(`${path}: catalogSHA256 → ${H20(h)}，files=${n}`);
}
fs.writeFileSync(P, t, 'utf8');
