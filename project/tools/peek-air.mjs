// peek-air.mjs — 看空氣圖磚的結構
import fs from 'node:fs';
import zlib from 'node:zlib';
const DATA = 'D:/GliderXC/site/_data';
const js = fs.readFileSync('D:/GliderXC/site/assets/jogo-comum-jEr9RU_W.js', 'utf8');
const dtBody = js.match(/Dt=\{([^}]*)\}/)[1];
const dtOf = k => {
  const m = dtBody.match(new RegExp('[`"]' + k.replace(/\//g, '\\/') + '[`"]:`([0-9a-f]{64})`'));
  return m ? m[1] : null;
};
const B = 'research/sc/days/2026-09-16';
const cat = JSON.parse(fs.readFileSync(`${DATA}/${dtOf(B).slice(0, 20)}/catalog/${B}.json`, 'utf8')).files;
const names = Object.keys(cat).filter(k => k.startsWith('air/'));
console.log('air 檔數', names.length, '例:', names.slice(0, 4).join(', '));
const k = names[0];
const raw = zlib.gunzipSync(fs.readFileSync(`${DATA}/${cat[k]}/${B}/${k}`));
const j = JSON.parse(raw.toString('utf8'));
console.log('頂層鍵:', Object.keys(j));
const shallow = {};
for (const [kk, vv] of Object.entries(j)) {
  shallow[kk] = Array.isArray(vv) ? `array(${vv.length})` : (vv && typeof vv === 'object' ? `object(${Object.keys(vv).slice(0, 8).join(',')})` : vv);
}
console.log(JSON.stringify(shallow, null, 1).slice(0, 1500));
const ck = j.contextKey ?? j.contexto ?? j.context;
console.log('contextKey:', typeof ck === 'string' ? ck.slice(0, 260) : JSON.stringify(ck).slice(0, 260));
console.log('未壓縮 bytes', raw.length);
