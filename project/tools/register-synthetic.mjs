// register-synthetic.mjs — 註冊合成地圖地區（clone 的 research/sintetico）
// 以 cambirela 為範本：available 直飛路線，共用 clone 套件
import fs from 'node:fs';
import crypto from 'node:crypto';
import path from 'node:path';

const A = 'D:/GliderXC/site/assets';
const ROOT = path.resolve(import.meta.dirname, '..', '..');
const SITE = path.join(ROOT, 'site');
const ID = 'sintetico';
const AB = `${A}/abertura-o7pBDO5F.js`;

// 取 clone 套件頂層 catalog 的 hash（供 research.catalogSHA256）
const topCat = `${SITE}/_data/6cee85e27f13897b18e1/catalog/${ID}.json`;
const catBytes = fs.readFileSync(topCat);
const catHash = crypto.createHash('sha256').update(catBytes).digest('hex');
console.log(`clone catalog hash: ${catHash}`);

let ab = fs.readFileSync(AB, 'utf8');
if (ab.includes(`\`${ID}.json\``)) {
  console.log('Vp 已註冊');
} else {
  const anchor = 'Vp={"santa-catarina.json":Fp,"gaviao.json":Ip,"annecy.json":Lp';
  if (!ab.includes(anchor)) throw new Error('Vp 錨點不符');
  const entry = `,"${ID}.json":{...Fp,id:\`${ID}\`,name:\`Sintetico (demo)\`,calibrationAreas:[...Fp.calibrationAreas,\`sintetico-rampa\`],research:{path:\`research/${ID}\`,legacyParam:\`pesquisa-${ID}\`,catalogSHA256:\`${catHash}\`,filesSHA256:\`${catHash}\`,files:8},launches:[{id:\`sintetico-rampa\`,name:\`Rampa Sintetica\`,position:{lat:-27.7175,lon:-48.78},altitudeM:608,positionStatus:\`existing\`,day:\`2026-09-16\`,dayStatus:\`existing\`,source:\`config/map.json\`,tag:\`SYN\`}]}`;
  ab = ab.replace(anchor, anchor + entry);
  fs.writeFileSync(AB, ab, 'utf8');
  console.log('Vp 已加入 sintetico');
}

// mapas 設定
const mapas = `${A}/${ID}-mapas.js`;
if (!fs.existsSync(mapas)) {
  const days = ['2026-09-16', '2024-10-31', '2024-10-13', '2024-04-06', '2022-09-24', '2021-10-25'];
  fs.writeFileSync(mapas,
    `var e={versao:1,regiao:\`${ID}\`,mapas:[{id:\`${ID}\`,nome:\`mapas.${ID}.nome\`,sub:\`mapas.${ID}.sub\`,rampas:[\`sintetico-rampa\`],dias:[${days.map(d => '`' + d + '`').join(',')}],padrao:\`2026-09-16\`,padraoPorRampa:{"sintetico-rampa":\`2026-09-16\`}}]};export{e as default};\n`);
  console.log(`已產生 ${ID}-mapas.js`);
}

// i18n
for (const [f, ins] of Object.entries({
  'abertura-o7pBDO5F.js': `"mapas.${ID}.nome":\`Sintetico\`,"mapas.${ID}.sub":\`Demo\`,`,
  'en-zZIZZhu2.js': `"mapas.${ID}.nome":\`Synthetic\`,"mapas.${ID}.sub":\`Demo\`,`,
  'es-arPCsXGk.js': `"mapas.${ID}.nome":\`Sintetico\`,"mapas.${ID}.sub":\`Demo\`,`,
  'ja-2fxOGFrf.js': `"mapas.${ID}.nome":\`合成\`,"mapas.${ID}.sub":\`デモ\`,`,
  'zh-Hant-UcaAhqU5.js': `"mapas.${ID}.nome":"合成地圖","mapas.${ID}.sub":"示範",`
})) {
  const p = `${A}/${f}`;
  let s = fs.readFileSync(p, 'utf8');
  if (s.includes(`mapas.${ID}.nome`)) continue;
  const i = s.indexOf('"mapas.florianopolis.nome"');
  if (i < 0) continue;
  fs.writeFileSync(p, s.slice(0, i) + ins + s.slice(i), 'utf8');
  console.log(`i18n ${f} 已加`);
}

// 起飛場可用（直飛）
const MAIN = `${A}/main-1dnvOzos.js`;
let mc = fs.readFileSync(MAIN, 'utf8');
const oldA = 'available:e.id===`cambirela-rampa`?!0:(C?e.id===O:e.available)';
if (mc.includes(oldA)) {
  mc = mc.replace(oldA, 'available:(e.id===`cambirela-rampa`||e.id===`sintetico-rampa`)?!0:(C?e.id===O:e.available)');
  fs.writeFileSync(MAIN, mc, 'utf8');
  console.log('起飛場可用：已加入 sintetico-rampa');
} else console.log('起飛場錨點不符（可能已改）');
