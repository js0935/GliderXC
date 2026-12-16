// peek-legacy.mjs — 看 legacy regions/queimado 套件的結構
import fs from 'node:fs';
const DATA = 'D:/GliderXC/site/_data';
const js = fs.readFileSync('D:/GliderXC/site/assets/jogo-comum-Cd-_07wP.js', 'utf8');
const dtBody = js.match(/Dt=\{([^}]*)\}/)[1];
const dtOf = k => {
  const m = dtBody.match(new RegExp('[`"]' + k.replace(/\//g, '\\/') + '[`"]:`([0-9a-f]{64})`'));
  return m ? m[1] : null;
};
const B = 'regions/queimado';
const h = dtOf(B);
console.log('catalog', h ? h.slice(0, 20) : 'none');
if (!h) process.exit(0);
const cat = JSON.parse(fs.readFileSync(`${DATA}/${h.slice(0, 20)}/catalog/${B}.json`, 'utf8')).files;
const keys = Object.keys(cat);
console.log('檔數', keys.length);
console.log('非 world/ 的檔:', keys.filter(k => !k.startsWith('world/')).join(', '));
console.log('world 子目錄:', [...new Set(keys.filter(k => k.startsWith('world/')).map(k => k.split('/')[1]))].join(', '));
for (const k of ['region.json', 'relief-wind.bin']) {
  if (!cat[k]) continue;
  const f = `${DATA}/${cat[k]}/${B}/${k}`;
  const buf = fs.readFileSync(f);
  console.log(`\n=== ${k} (${buf.length} B)`);
  if (k.endsWith('.json')) console.log(buf.toString('utf8').slice(0, 900));
  else console.log('前 32 bytes:', buf.subarray(0, 32).toString('hex'));
}
for (const k of keys.filter(x => x.startsWith('map/'))) {
  const f = `${DATA}/${cat[k]}/${B}/${k}`;
  const buf = fs.readFileSync(f);
  console.log(`\n=== ${k} (${buf.length} B)`);
  console.log(buf.toString('utf8').slice(0, 500));
}
