// apply-site-visual.mjs — A3: install the generated visual layer for one site into the
// content-addressed mirror and rewire its catalogs + Dt table.
//
// Usage: node apply-site-visual.mjs <site> <visualOutDir> [--revert]
//
// What it touches (all backed up to build/backup-a3/<site>/ first):
//   _data/<id>/catalog/research/<site>/regions/<site>.json
//   _data/<id>/catalog/research/<site>.json
//   _data/<id>/research/<site>/visual.json
//   assets/jogo-comum-*.js   (Dt values only)
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';

const SITE = process.argv[2];
const OUT = process.argv[3];
const REVERT = process.argv.includes('--revert');
if (!SITE || !OUT) { console.error('usage: node apply-site-visual.mjs <site> <visualOutDir> [--revert]'); process.exit(2); }

const ROOT = path.resolve(import.meta.dirname, '..', '..');
const SITE_ROOT = `${ROOT}/site`;
const DATA = `${SITE_ROOT}/_data`;
const BACKUP = `${ROOT}/build/backup-a3/${SITE}`;
const BUNDLE = fs.readdirSync(`${SITE_ROOT}/assets`).find((f) => /^jogo-comum-.*\.js$/.test(f));
const BUNDLE_PATH = `${SITE_ROOT}/assets/${BUNDLE}`;

const sha = (buf) => crypto.createHash('sha256').update(buf).digest('hex');
const readJSON = (p) => JSON.parse(fs.readFileSync(p, 'utf8'));
const writeJSON = (p, o) => fs.writeFileSync(p, JSON.stringify(o));

function readDt() {
  const s = fs.readFileSync(BUNDLE_PATH, 'utf8');
  const body = s.match(/Dt=\{([^}]*)\}/)[1];
  const map = {};
  for (const m of body.matchAll(/[`"]([^`"]+)[`"]:\s*`([0-9a-f]{64})`/g)) map[m[1]] = m[2];
  return map;
}
function setDt(key, hash) {
  let s = fs.readFileSync(BUNDLE_PATH, 'utf8');
  const re = new RegExp(`(["{])${key.replace(/[/.]/g, '\\$&')}(["{]?)\\s*:\\s*\`[0-9a-f]{64}\``);
  const m = s.match(re);
  if (!m) throw new Error(`Dt key not found: ${key}`);
  s = s.replace(re, (full) => full.replace(/`[0-9a-f]{64}`$/, '`' + hash + '`'));
  fs.writeFileSync(BUNDLE_PATH, s, 'utf8');
}

const bucketRegion = `research/${SITE}/regions/${SITE}`;
const bucketTop = `research/${SITE}`;

if (REVERT) {
  if (!fs.existsSync(BACKUP)) { console.error('no backup'); process.exit(1); }
  for (const f of fs.readdirSync(BACKUP)) {
    const meta = readJSON(`${BACKUP}/${f}`);
    fs.writeFileSync(meta.path, Buffer.from(meta.b64, 'base64'));
    console.log('restored', meta.path);
  }
  process.exit(0);
}

// ---- 0) locate current catalogs through Dt
const dt0 = readDt();
const catRegionPath = `${DATA}/${dt0[bucketRegion].slice(0, 20)}/catalog/${bucketRegion}.json`;
const catTopPath = `${DATA}/${dt0[bucketTop].slice(0, 20)}/catalog/${bucketTop}.json`;
if (!fs.existsSync(catRegionPath)) throw new Error('region catalog missing: ' + catRegionPath);
if (!fs.existsSync(catTopPath)) throw new Error('top catalog missing: ' + catTopPath);

// ---- 1) backup everything we will touch
fs.mkdirSync(BACKUP, { recursive: true });
const backupFile = (p) => {
  const name = p.replace(/[:\\/]/g, '_');
  fs.writeFileSync(`${BACKUP}/${name}.json`, JSON.stringify({ path: p, b64: fs.readFileSync(p).toString('base64') }));
};
backupFile(catRegionPath);
backupFile(catTopPath);
backupFile(BUNDLE_PATH);

const catRegion = readJSON(catRegionPath);
const catTop = readJSON(catTopPath);

// ---- 2) install visual files (manifest.json, overview.bin, tiles/*.mgvs)
const visualDir = `${OUT}`;
const relBase = 'world/visual';
const install = (rel, buf) => {
  const h = sha(buf);
  const dir = `${DATA}/${h.slice(0, 20)}/${bucketRegion}/${relBase}/${rel}`;
  fs.mkdirSync(path.dirname(dir), { recursive: true });
  fs.writeFileSync(dir, buf);
  catRegion.files[`${relBase}/${rel}`] = h.slice(0, 20);
  return { hash: h, bytes: buf.length };
};
const manBuf = fs.readFileSync(`${visualDir}/manifest.json`);
const ovBuf = fs.readFileSync(`${visualDir}/overview.bin`);
const manInfo = install('manifest.json', manBuf);
const ovInfo = install('overview.bin', ovBuf);
let tileCount = 0;
for (const f of fs.readdirSync(`${visualDir}/tiles`)) {
  if (!f.endsWith('.mgvs')) continue;
  install(`tiles/${f}`, fs.readFileSync(`${visualDir}/tiles/${f}`));
  tileCount++;
}
console.log(`installed manifest ${manInfo.bytes}B + overview ${ovInfo.bytes}B + ${tileCount} mgvs tiles`);

// ---- 3) rewrite region catalog (new hash -> new _data dir -> Dt)
const regionBytes = Buffer.from(JSON.stringify(catRegion));
const regionHash = sha(regionBytes);
const regionPath = `${DATA}/${regionHash.slice(0, 20)}/catalog/${bucketRegion}.json`;
fs.mkdirSync(path.dirname(regionPath), { recursive: true });
fs.writeFileSync(regionPath, regionBytes);
setDt(bucketRegion, regionHash);
console.log(`region catalog -> ${regionHash.slice(0, 12)}`);

// ---- 4) rewrite visual.json for the site (points at its own region)
const gamePath = `${DATA}/${catTop.files['game.json']}/${bucketTop}/game.json`;
const game = readJSON(gamePath);
const visual = {
  version: 1,
  kind: 'regional-visual-deployment',
  status: 'research',
  regionId: game.regionId ?? SITE,
  terrainSha256: game.contact.terrainSha256,
  physicalSHA256: game.contact.relief.sha256,
  manifest: { path: `${bucketRegion}/${relBase}/manifest.json`, bytes: manInfo.bytes, sha256: manInfo.hash },
  overview: { path: `${bucketRegion}/${relBase}/overview.bin`, bytes: ovInfo.bytes, sha256: ovInfo.hash },
};
const visualBytes = Buffer.from(JSON.stringify(visual));
const visualHash = sha(visualBytes);
const visualPath = `${DATA}/${visualHash.slice(0, 20)}/${bucketTop}/visual.json`;
fs.mkdirSync(path.dirname(visualPath), { recursive: true });
fs.writeFileSync(visualPath, visualBytes);
catTop.files['visual.json'] = visualHash.slice(0, 20);

const topBytes = Buffer.from(JSON.stringify(catTop));
const topHash = sha(topBytes);
const topPath = `${DATA}/${topHash.slice(0, 20)}/catalog/${bucketTop}.json`;
fs.mkdirSync(path.dirname(topPath), { recursive: true });
fs.writeFileSync(topPath, topBytes);
setDt(bucketTop, topHash);
console.log(`top catalog -> ${topHash.slice(0, 12)} | visual.json -> ${visualHash.slice(0, 12)}`);

// ---- 5) sanity
const dt1 = readDt();
const check = readJSON(`${DATA}/${dt1[bucketRegion].slice(0, 20)}/catalog/${bucketRegion}.json`);
const nVisual = Object.keys(check.files).filter((k) => k.includes('world/visual')).length;
const okRegion = sha(fs.readFileSync(`${DATA}/${dt1[bucketRegion].slice(0, 20)}/catalog/${bucketRegion}.json`)) === dt1[bucketRegion];
const okTop = sha(fs.readFileSync(`${DATA}/${dt1[bucketTop].slice(0, 20)}/catalog/${bucketTop}.json`)) === dt1[bucketTop];
console.log(`region visual entries: ${nVisual} | catalog sha matches Dt: region=${okRegion} top=${okTop}`);
if (!okRegion || !okTop || nVisual !== tileCount + 2) { console.error('SANITY FAILED — run with --revert'); process.exit(1); }
console.log('OK');
