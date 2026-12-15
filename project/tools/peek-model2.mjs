// peek-model2.mjs — 深入看 2026-09-16 的當日模型：observed.thermals 的位置/時間/強度
import fs from 'node:fs';
import path from 'node:path';
const ROOT = path.resolve(import.meta.dirname, '..', '..');
const SITE = path.join(ROOT, 'site');
const DATA = `${SITE}/_data`;
const js = fs.readFileSync(`${SITE}/assets/jogo-comum-jEr9RU_W.js`, 'utf8');
const dtBody = js.match(/Dt=\{([^}]*)\}/)[1];
const H20 = h => h.slice(0, 20);
const dtOf = k => {
  const m = dtBody.match(new RegExp('[`"]' + k.replace(/\//g, '\\/') + '[`"]:`([0-9a-f]{64})`'));
  return m ? m[1] : null;
};
const cat = JSON.parse(fs.readFileSync(`${DATA}/${H20(dtOf('base'))}/catalog/base.json`, 'utf8')).files;
function pathOf(k) {
  for (const c of [`${DATA}/${cat[k]}/base/${k}`, `${DATA}/${cat[k]}/${k}`, `${DATA}/${H20(cat[k])}/base/${k}`]) if (fs.existsSync(c)) return c;
  return null;
}
const m = JSON.parse(fs.readFileSync(pathOf('models/2026-09-16/model.json'), 'utf8'));
console.log('keys:', Object.keys(m).join(','));
console.log('thermalScale:', m.thermalScale, 'seed:', m.seed, 'thermalWidth:', m.thermalWidth);
console.log('calibration:', JSON.stringify(m.calibration).slice(0, 300));
console.log('day keys:', Object.keys(m.day).join(','));
console.log('day.label:', m.day.label, 'hours:', m.day.hours.length, 'first hour time:', m.day.hours[0].time);
const h0 = m.day.hours[0];
console.log('hour0:', JSON.stringify(h0).slice(0, 300));
const ob = m.observed;
console.log('observed keys:', Object.keys(ob).join(','));
const th = ob.thermals || [];
console.log('thermals:', th.length);
if (th.length) {
  console.log('t[0]:', JSON.stringify(th[0]).slice(0, 400));
  const xs = th.map(t => t.x ?? t[0]), ys = th.map(t => t.y ?? t[1]);
  console.log('x range:', Math.min(...xs), Math.max(...xs), ' y range:', Math.min(...ys), Math.max(...ys));
  const near = th.filter(t => Math.hypot(t.x ?? 0, t.y ?? 0) < 3000);
  console.log('距原點 3 km 內的熱氣流:', near.length);
  console.log('birth 範圍:', Math.min(...th.map(t => t.birth ?? t.time ?? 0)), Math.max(...th.map(t => t.birth ?? t.time ?? 0)));
}
if (ob.tracks) console.log('tracks:', ob.tracks.length);
if (m.air) console.log('air:', JSON.stringify(m.air).slice(0, 300));
