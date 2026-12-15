// make-saijia-default.mjs — 把 App 的預設地圖（Fp，santa-catarina）換成賽嘉飛行場
// 保留 id `santa-catarina`（App 有多處硬編碼此 id），把地形/座標/範圍/起飛場/研究路徑改成賽嘉；
// 原本的巴西地圖另存為 `queimado-sc.json`（id `queimado-sc`）。
import fs from 'node:fs';
import crypto from 'node:crypto';
import path from 'node:path';

const ROOT = path.resolve(import.meta.dirname, '..', '..');
const SITE = path.join(ROOT, 'site');
const A = `${SITE}/assets`;
const AB = `${A}/abertura-By0yitNT.js`;
const BUNDLE = `${A}/jogo-comum-N6X5D4u0.js`;
const sha256 = b => crypto.createHash('sha256').update(b).digest('hex');
const H20 = h => h.slice(0, 20);

let ab = fs.readFileSync(AB, 'utf8');
let js = fs.readFileSync(BUNDLE, 'utf8');
const dtOf = k => {
  const m = js.match(/Dt=\{([^}]*)\}/)[1].match(new RegExp('[`"]' + k.replace(/\//g, '\\/') + '[`"]:`([0-9a-f]{64})`'));
  return m ? m[1] : null;
};
const SAIJIA_CAT = dtOf('research/sintetico');
const SC_CAT = dtOf('research/sc');
if (!SAIJIA_CAT || !SC_CAT) throw new Error('找不到 catalog hash');

// 抓出 Fp 物件（大括號配對）
const start = ab.indexOf('Fp={');
if (start < 0) throw new Error('找不到 Fp');
let depth = 0, end = -1;
for (let i = start + 3; i < ab.length; i++) {
  const c = ab[i];
  if (c === '{') depth++;
  else if (c === '}') { depth--; if (depth === 0) { end = i + 1; break; } }
}
const orig = ab.slice(start + 3, end);   // 含大括號
console.log('Fp 長度', orig.length);

// 區塊替換工具
const replaceBlock = (src, key, open, close, repl) => {
  const at = src.indexOf(key + open);
  if (at < 0) { console.log(`  找不到 ${key}`); return src; }
  let d = 0, i = at + key.length;
  for (; i < src.length; i++) {
    if (src[i] === open) d++;
    else if (src[i] === close) { d--; if (d === 0) { i++; break; } }
  }
  return src.slice(0, at) + key + repl + src.slice(i);
};

let nf = orig;
nf = nf.replace('name:`大弗洛里亞諾波利斯（SC）`', 'name:`賽嘉飛行場`');
nf = nf.replace('origin:{lat:-27.7175,lon:-48.78}', 'origin:{lat:22.785,lon:120.655}');
nf = nf.replace('timezone:`America/Sao_Paulo`', 'timezone:`Asia/Taipei`');
nf = nf.replace('extentM:{west:-84e3,south:-26400,east:45600,north:6e4}', 'extentM:{west:-12000,south:-12000,east:16800,north:9600}');
nf = replaceBlock(nf, 'calibrationAreas:', '[', ']', '[`sintetico-rampa`]');
nf = replaceBlock(nf, 'launches:', '[', ']',
  '[{id:`sintetico-rampa`,name:`賽嘉起飛場`,position:{lat:22.78581,lon:120.65705},altitudeM:890,positionStatus:`existing`,day:`2026-09-16`,dayStatus:`existing`,source:`config/map.json`,tag:`TW`}]');
nf = replaceBlock(nf, 'research:', '{', '}',
  `{path:\`research/sintetico\`,legacyParam:\`pesquisa-sintetico\`,catalogSHA256:\`${SAIJIA_CAT}\`,filesSHA256:\`${SAIJIA_CAT}\`,files:4}`);

if (nf === orig) throw new Error('Fp 未變更，檢查欄位名稱');
ab = ab.slice(0, start + 3) + nf + ab.slice(end);
console.log('Fp 已改為賽嘉');

// 巴西另存為 queimado-sc.json
let br = orig
  .replace('id:`santa-catarina`', 'id:`queimado-sc`')
  .replace('legacyParam:`pesquisa-sc`', 'legacyParam:`pesquisa-queimado-sc`')
  .replace(/catalogSHA256:`[0-9a-f]{64}`/, `catalogSHA256:\`${SC_CAT}\``)
  .replace(/filesSHA256:`[0-9a-f]{64}`/, `filesSHA256:\`${SC_CAT}\``);
if (!ab.includes('"queimado-sc.json"')) {
  ab = ab.replace(/Vp=\{/, `Vp={"queimado-sc.json":${br},`);
  console.log('已加入 queimado-sc.json（巴西）');
}

// 移除重複的 sintetico 條目
const sIdx = ab.indexOf('"sintetico.json":');
if (sIdx > 0) {
  // 條目從前一個逗號到對應的結尾大括號
  let b = sIdx - 1, d = 0, i = ab.indexOf('{', sIdx);
  for (; i < ab.length; i++) {
    if (ab[i] === '{') d++;
    else if (ab[i] === '}') { d--; if (d === 0) { i++; break; } }
  }
  ab = ab.slice(0, b) + ab.slice(i);
  console.log('已移除重複的 sintetico 條目');
}

// mapas：queimado-sc 用巴西的 mapas 檔
const scMapas = `${A}/queimado-sc-mapas.js`;
if (!fs.existsSync(scMapas)) {
  fs.writeFileSync(scMapas,
    'var e={versao:1,regiao:`queimado-sc`,mapas:[' +
    '{id:`queimado-sc`,nome:`mapas.queimado-sc.nome`,sub:`mapas.queimado-sc.sub`,' +
    'rampas:[`queimado`,`lagoa`,`canelinha`,`praia-mole`],dias:[`2026-09-16`],padrao:`2026-09-16`,' +
    'padraoPorRampa:{"queimado":`2026-09-16`,"lagoa":`2026-09-16`,"canelinha":`2026-09-16`,"praia-mole":`2026-09-16`}}' +
    ']};export{e as default};\n');
  console.log('已建立 queimado-sc-mapas.js');
}

// oq：預設地圖的任務（region santa-catarina + 賽嘉起飛場）
if (!js.includes('`saijia-default`')) {
  const task = '{id:`saijia-default`,name:`賽嘉飛行場`,region:`santa-catarina`,description:``,steps:[' +
    '{kind:`launch`,id:`sintetico-rampa`,name:`賽嘉起飛場`,lat:22.78581,lon:120.65705,source:``,action:`Decolar`,elevation:890},' +
    '{kind:`landing`,id:`sintetico-campo`,name:`賽嘉降落場`,lat:22.7912,lon:120.61758,source:``,action:`Pousar`,elevation:64}]}';
  js = js.replace('var oq=[', 'var oq=[' + task + ',');
  console.log('已加入 oq 任務 saijia-default');
}

// i18n 名稱
for (const f of ['zh-Hant-DZj_nn5s.js', 'abertura-By0yitNT.js']) {
  const p = `${A}/${f}`;
  let s = f === 'abertura-By0yitNT.js' ? ab : fs.readFileSync(p, 'utf8');
  if (!s.includes('mapas.queimado-sc.nome')) {
    const anchor = '"mapas.florianopolis.nome"';
    const i = s.indexOf(anchor);
    if (i > 0) {
      const ins = f === 'zh-Hant-DZj_nn5s.js'
        ? '"mapas.queimado-sc.nome":"大弗洛里亞諾波利斯（SC）","mapas.queimado-sc.sub":"巴西",'
        : '"mapas.queimado-sc.nome":`大弗洛里亞諾波利斯（SC）`,"mapas.queimado-sc.sub":`巴西`,';
      s = s.slice(0, i) + ins + s.slice(i);
    }
  }
  if (f === 'abertura-By0yitNT.js') ab = s; else fs.writeFileSync(p, s, 'utf8');
}

fs.writeFileSync(AB, ab, 'utf8');
fs.writeFileSync(BUNDLE, js, 'utf8');
console.log('已寫回');
