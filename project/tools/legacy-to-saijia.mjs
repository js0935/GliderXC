// legacy-to-saijia.mjs — 把 App 內建的 legacy `regions/queimado` 套件換成賽嘉飛行場
// 只換地形相關檔案；視覺貼圖/精細網格沿用（結構相同、內容是巴西的，之後再換）
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';

const ROOT = path.resolve(import.meta.dirname, '..', '..');
const SITE = path.join(ROOT, 'site');
const DATA = `${SITE}/_data`;
const BUNDLE = `${SITE}/assets/jogo-comum-0JzNk2bE.js`;
const MAN = `${DATA}/ee864532555238e0c644/manifest.json`;
const sha256 = b => crypto.createHash('sha256').update(b).digest('hex');
const H20 = h => h.slice(0, 20);
const LEG = 'regions/queimado';
const SRC = 'research/sintetico/regions/queimado';
const DRY = process.argv.includes('--dry');

let js = fs.readFileSync(BUNDLE, 'utf8');
const dtBody = () => js.match(/Dt=\{([^}]*)\}/)[1];
const dtOf = k => {
  const m = dtBody().match(new RegExp('[`"]' + k.replace(/\//g, '\\/') + '[`"]:`([0-9a-f]{64})`'));
  return m ? m[1] : null;
};
const setDt = (k, h) => {
  const re = new RegExp('([`"]' + k.replace(/\//g, '\\/') + '[`"]:\\s*[`"])[0-9a-f]{64}(`)');
  if (re.test(js)) js = js.replace(re, `$1${h}$2`);
  else js = js.replace(/Dt=\{([^}]*)\}/, () => `Dt={${dtBody()},${JSON.stringify(k)}:\`${h}\`}`);
};
const put = (bucket, logical, buf) => {
  const h = sha256(buf);
  const dir = `${DATA}/${H20(h)}/${bucket}`;
  if (!DRY) {
    fs.mkdirSync(path.dirname(`${dir}/${logical}`), { recursive: true });
    fs.writeFileSync(`${dir}/${logical}`, buf);
  }
  return { h, bytes: buf.length };
};

const legCat = JSON.parse(fs.readFileSync(`${DATA}/${H20(dtOf(LEG))}/catalog/${LEG}.json`, 'utf8')).files;
const srcCat = JSON.parse(fs.readFileSync(`${DATA}/${H20(dtOf(SRC))}/catalog/${SRC}.json`, 'utf8')).files;
const srcRegion = JSON.parse(fs.readFileSync(`${DATA}/${srcCat['region.json']}/${SRC}/region.json`, 'utf8'));

console.log(`legacy ${Object.keys(legCat).length} 檔／賽嘉 ${Object.keys(srcCat).length} 檔`);
console.log(`幾何：legacy 1015×801 → 賽嘉 ${srcRegion.nx}×${srcRegion.ny}（cell 30、x0=y0=-12000 不變）`);

const files = { ...legCat };

for (const name of ['height.bin', 'landcover.bin']) {
  const buf = fs.readFileSync(`${DATA}/${srcCat[name]}/${SRC}/${name}`);
  const f = put(LEG, name, buf);
  files[name] = H20(f.h);
  console.log(`  ${name} ← 賽嘉 ${(buf.length / 1e6).toFixed(2)} MB`);
}

const region = {
  id: 'queimado',
  name: '賽嘉飛行場',
  origin: { lat: 22.785, lon: 120.655 },
  nx: srcRegion.nx, ny: srcRegion.ny, cell: 30,
  x0: -12000, y0: -12000, scale: 0.1,
  air: { x0: -12000, y0: -12000, nx: 801, ny: 801 },
  landcover: { file: 'landcover.bin', source: 'synthetic SRTM-derived', year: 2026 }
};
const rBuf = Buffer.from(JSON.stringify(region));
const rf = put(LEG, 'region.json', rBuf);
files['region.json'] = H20(rf.h);
console.log(`  region.json ← ${rBuf.length} B`);

let dropped = 0;
for (const k of Object.keys(files)) {
  if (k.startsWith('world/fisico/relevo/')) { delete files[k]; dropped++; }
}
let added = 0;
for (const [logical, h] of Object.entries(srcCat)) {
  if (!logical.startsWith('world/fisico/relevo/')) continue;
  const buf = fs.readFileSync(`${DATA}/${h}/${SRC}/${logical}`);
  const f = put(LEG, logical, buf);
  files[logical] = H20(f.h);
  added++;
}
console.log(`  relevo：移除 ${dropped} 塊 → 加入 ${added} 塊`);

const catBuf = Buffer.from(JSON.stringify({ format: 1, files }));
const nh = sha256(catBuf);
if (!DRY) {
  const dir = `${DATA}/${H20(nh)}/catalog/${LEG}`;
  fs.mkdirSync(dir, { recursive: true });
  fs.writeFileSync(`${dir}.json`, catBuf);
  setDt(LEG, nh);
  fs.writeFileSync(BUNDLE, js, 'utf8');
}
console.log(`新 legacy catalog → ${H20(nh)}（${Object.keys(files).length} 檔）`);

try {
  const man = JSON.parse(fs.readFileSync(MAN, 'utf8'));
  if (man.region) man.region.name = '賽嘉飛行場';
  if (!DRY) fs.writeFileSync(MAN, JSON.stringify(man));
  console.log('manifest.region.name → 賽嘉飛行場');
} catch (e) { console.log('manifest 更新失敗:', e.message); }
