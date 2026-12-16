// gen-site-objectives.mjs — 為 16 個起飛場各生一份 objectives（5 項），注入 bundle 的 Cx
// 資料來源：_sites/<site>/height.bin（主峰）＋ _data 的 region.json（origin）
import fs from 'node:fs';
import path from 'node:path';

const ROOT = path.resolve(import.meta.dirname, '..', '..');
const SITE = path.join(ROOT, 'site');
const DATA = `${SITE}/_data`;
const BUNDLE = `${SITE}/assets/jogo-comum-Cd-_07wP.js`;
const JOGO = `${SITE}/assets/jogo-menu-uMYaKk92.js`;

const NX = 961, NY = 721, CELL = 30, X0 = -12000, Y0 = -12000;
const LAT0 = -27.7175, LON0 = -48.78;          // 地圖 origin（Rt 換算用）
const M_PER_LAT = 111320;
const mPerLon = () => M_PER_LAT * Math.cos(LAT0 * Math.PI / 180);
const toLatLon = (x, y) => [
  +(LAT0 + y / M_PER_LAT).toFixed(6),
  +(LON0 + x / mPerLon()).toFixed(6)
];

const NAMES = {
  sintetico: '賽嘉飛行場', queimado: '賽嘉飛行場',
  hehuanshan: '合歡山武嶺', lalashan: '拉拉山', dulan: '都蘭山', wuzhishan: '五指山',
  liushishan: '六十石山', chikeshan: '赤科山', longpan: '龍磐公園', dagangshan: '大崗山',
  baguashan: '八卦山', mingde: '明德水庫', taimali: '太麻里金針山', luye: '鹿野高台',
  puli: '埔里虎頭山', waiao: '外澳飛行傘基地', wanli: '萬里翡翠灣'
};

// --- 讀 Dt → region.json（origin）---
const js = fs.readFileSync(BUNDLE, 'utf8');
const dt = {};
for (const pair of js.match(/Dt=\{([^}]*)\}/)[1].split(',')) {
  const m = pair.match(/^\s*[`"]([^`"]+)[`"]\s*:\s*[`"]([0-9a-f]{64})[`"]\s*$/);
  if (m) dt[m[1]] = m[2];
}
const H20 = h => h.slice(0, 20);
function regionOf(site) {
  const bucket = `research/${site}/regions/queimado`;
  const h = dt[bucket];
  if (!h) return null;
  const catPath = `${DATA}/${H20(h)}/catalog/${bucket}.json`;
  if (!fs.existsSync(catPath)) return null;
  const files = JSON.parse(fs.readFileSync(catPath, 'utf8')).files;
  const p = `${DATA}/${files['region.json']}/${bucket}/region.json`;
  return fs.existsSync(p) ? JSON.parse(fs.readFileSync(p, 'utf8')) : null;
}

const lit = o => '{' + Object.entries(o).map(([k, v]) => {
  if (typeof v === 'string') return `${k}:\`${v}\``;
  if (typeof v === 'number' || typeof v === 'boolean') return `${k}:${v}`;
  if (v && typeof v === 'object' && !Array.isArray(v)) return `${k}:${lit(v)}`;
  return `${k}:${JSON.stringify(v)}`;
}).join(',') + '}';

const sites = Object.keys(NAMES).filter(s => s !== 'queimado');
const defs = [];
for (const site of sites) {
  const hb = `${SITE}/_sites/${site}/height.bin`;
  if (!fs.existsSync(hb)) { console.log('✗ 缺地形', site); continue; }
  const buf = fs.readFileSync(hb);
  let best = -1e9, bi = 0, bj = 0;
  for (let j = 0; j < NY; j++) {
    for (let i = 0; i < NX; i++) {
      const v = buf.readInt16LE((j * NX + i) * 2);
      if (v > best) { best = v; bi = i; bj = j; }
    }
  }
  const maxM = best / 10;
  const px = X0 + bi * CELL, py = Y0 + bj * CELL;
  const [plat, plon] = toLatLon(px, py);
  const reg = regionOf(site);
  const org = reg?.origin ?? { lat: LAT0, lon: LON0 };
  const landLat = +(org.lat - 0.01).toFixed(6);
  const landLon = +(org.lon - 0.007).toFixed(6);
  const place = NAMES[site];

  const activities = [
    { id: 'em-pe', kind: 'em-pe', icon: '🦵', name: '站著降落', short: '站著', line: '落地那一刻是站著的' },
    { id: 'pouso-campo', kind: 'pouso', icon: '🏠', name: `降落在${place}降落場`, short: '降落場', line: '在降落場 100 m 內落地', target: { lat: landLat, lon: landLon, radius: 100 } },
    { id: 'acima-da-rampa', kind: 'altura', icon: '⛰️', name: '起飛場上空 100 m', short: '+100 m', line: '爬到起飛場上方 100 m', above: 100 },
    { id: 'pico', kind: 'ponto', icon: '🔺', name: `飛越${place}最高點`, short: '最高點', line: `進入最高點（${maxM.toFixed(0)} m）400 m 圓柱`, target: { lat: plat, lon: plon, radius: 400, elevation: +maxM.toFixed(1) } },
    { id: '15min', kind: 'duracao', icon: '⏱️', name: '留空 15 分鐘', short: '15 分', line: '在空中 15 分鐘', duration: 900 }
  ];
  defs.push({ site, place, maxM, px, py, plat, plon, landLat, landLon, activities });
  console.log(`${site.padEnd(12)} 主峰 ${maxM.toFixed(0).padStart(5)} m @ (${px},${py}) → ${plat},${plon}  降落場 ${landLat},${landLon}`);
}

// --- 產生 Cx 的完整字面值 ---
const entries = [];
for (const d of defs) {
  const body = lit({ map: d.site, place: d.place, activities: d.activities, distanceRecord: true });
  entries.push(`"../../config/activities/${d.site}.json":${body}`);
}
fs.writeFileSync('D:/GliderXC/project/build/site-objectives.txt', entries.join(',\n'), 'utf8');
console.log(`\n產生 ${entries.length} 份 objectives → build/site-objectives.txt`);

// --- 注入 jogo-menu 的 Cx ---
let jm = fs.readFileSync(JOGO, 'utf8');
const marker = '"../../config/activities/queimado.json":Rp}';
if (jm.includes('"../../config/activities/hehuanshan.json"')) {
  console.log('Cx 已含站點 objectives，跳過注入');
  process.exit(0);
}
if (!jm.includes(marker)) { console.log('✗ 找不到 Cx 結尾樣式'); process.exit(1); }
const start = jm.indexOf('var Cx=Object.assign({');
const end = jm.indexOf(marker) + marker.length;
const old = jm.slice(start, end);
const extra = entries.join(',');
const neu = old.replace(marker, `"../../config/activities/queimado.json":Rp,${extra}}`);
jm = jm.slice(0, start) + neu + jm.slice(end);
fs.writeFileSync(JOGO, jm, 'utf8');
console.log('已注入 Cx，長度', old.length, '→', neu.length);
