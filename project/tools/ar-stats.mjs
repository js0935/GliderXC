// ar-stats.mjs — 統計 world/ar 各區塊的熱氣流資料量（events / cellsX）
import fs from 'node:fs';
import zlib from 'node:zlib';
const DATA = 'D:/GliderXC/site/_data';
const js = fs.readFileSync('D:/GliderXC/site/assets/jogo-comum-j7IBJ6-F.js', 'utf8');
const dt = js.match(/Dt=\{([^}]*)\}/)[1];
const dtOf = k => {
  const m = dt.match(new RegExp('[`"]' + k.replace(/\//g, '\\/') + '[`"]:`([0-9a-f]{64})`'));
  return m ? m[1] : null;
};
const B = 'regions/queimado';
const cat = JSON.parse(fs.readFileSync(`${DATA}/${dtOf(B).slice(0, 20)}/catalog/${B}.json`, 'utf8')).files;
const ids = Object.keys(cat).filter(k => k.startsWith('world/ar/') && k.endsWith('.mga')).map(k => k.split('/')[2].replace('.mga', ''));
console.log('區塊數', ids.length);
const rows = [];
for (const id of ids) {
  const k = `world/ar/${id}.mga`;
  const j = JSON.parse(zlib.gunzipSync(fs.readFileSync(`${DATA}/${cat[k]}/${B}/${k}`)).toString('utf8'));
  const th = j.value?.thermal;
  rows.push({
    id,
    events: Array.isArray(th?.events) ? th.events.length : -1,
    cx: th?.cellsX ?? -1,
    cy: th?.cellsY ?? -1,
    buckets: Array.isArray(th?.bucketStart) ? th.bucketStart.length : (th?.bucketStart?.length ?? -1),
    items: Array.isArray(th?.bucketItems) ? th.bucketItems.length : (th?.bucketItems?.length ?? -1),
    reach: Array.isArray(th?.reachByBucket) ? th.reachByBucket.length : (th?.reachByBucket?.length ?? -1)
  });
}
const withEvents = rows.filter(r => r.events > 0);
console.log(`有 events 的區塊：${withEvents.length}/${rows.length}`);
console.log('範例（前 8 個有 events 的）:', JSON.stringify(withEvents.slice(0, 8)));
console.log('1_1:', JSON.stringify(rows.find(r => r.id === '1_1')));
const buckets = new Set(rows.map(r => r.buckets));
console.log('bucketStart 長度種類:', [...buckets].join(','));
