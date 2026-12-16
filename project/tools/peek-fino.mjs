// peek-fino.mjs — 看 world/fino 的結構（fino.json + .mgf/.mgv 標頭）
import fs from 'node:fs';
const DATA = 'D:/GliderXC/site/_data';
const js = fs.readFileSync('D:/GliderXC/site/assets/jogo-comum-4y-ItrbV.js', 'utf8');
const dt = js.match(/Dt=\{([^}]*)\}/)[1];
const dtOf = k => {
  const m = dt.match(new RegExp('[`"]' + k.replace(/\//g, '\\/') + '[`"]:`([0-9a-f]{64})`'));
  return m ? m[1] : null;
};
const B = 'regions/queimado';
const cat = JSON.parse(fs.readFileSync(`${DATA}/${dtOf(B).slice(0, 20)}/catalog/${B}.json`, 'utf8')).files;
const finoKeys = Object.keys(cat).filter(k => k.startsWith('world/fino/'));
console.log('fino 檔數', finoKeys.length);
const idxKey = finoKeys.find(k => k.endsWith('.json'));
console.log('索引檔:', idxKey);
const idx = JSON.parse(fs.readFileSync(`${DATA}/${cat[idxKey]}/${B}/${idxKey}`, 'utf8'));
console.log('索引鍵:', Object.keys(idx));
const s = JSON.stringify(idx);
console.log('索引前 1200 字:', s.slice(0, 1200));
for (const ext of ['.mgf', '.mgv']) {
  const k = finoKeys.find(x => x.endsWith(ext));
  if (!k) continue;
  const buf = fs.readFileSync(`${DATA}/${cat[k]}/${B}/${k}`);
  console.log(`\n${k}  ${buf.length} bytes`);
  console.log('前 64 bytes hex:', buf.subarray(0, 64).toString('hex'));
  console.log('前 16 bytes ascii:', buf.subarray(0, 16).toString('latin1'));
}
