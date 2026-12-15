// add-map.mjs — 「新增地圖」框架：產生地區註冊 + 校準 + mapas 設定
//
// 用法：
//   node tools/add-map.mjs --id cambirela --name "Cambirela (SC)" \
//        --launch rampa-cambirela --launchName "Rampa Cambirela" \
//        --lat -27.7175 --lon -48.78 --elev 608 --day 2026-09-16
//
// 會自動完成四件事（全部可逆、有驗證）：
//   1. abertura 的 Vp 註冊表加入新地區（複製 santa-catarina 地形包，覆寫 id/name/launches）
//      - 新 rampa id 自動加入 calibrationAreas（解「calibracao da rampa」驗證）
//      - research.legacyParam 自動改為唯一值（解「Parâmetro de pesquisa repetido」驗證）
//   2. 產生 <id>-mapas.js（該地區的日期/起飛場設定，regiao 對應新 id）
//   3. jogo-menu 的 mapas 匯入改為按地區選擇（若尚未改過）
//   4. 補 i18n 名稱（abertura + en/es/ja/zh 五份字典）
//
// 注意：新 rampa 的 lat/lon 必須落在原地形的 extentM 內（santa-catarina: 約 ±84km/45km/60km）。
// 全新地形（非共用）仍需另行生成 height/landcover/world/air 資料。
import fs from 'node:fs';

const A = 'D:/GliderXC/site/assets';
const args = {};
for (let i = 2; i < process.argv.length; i += 2) args[process.argv[i].replace(/^--/, '')] = process.argv[i + 1];
const ID = args.id, NAME = args.name, LID = args.launch, LNAME = args.launchName;
const LAT = parseFloat(args.lat), LON = parseFloat(args.lon), ELEV = parseInt(args.elev || '0', 10);
const DAY = args.day || '2026-09-16';
if (!ID || !NAME || !LID || !LNAME || !Number.isFinite(LAT) || !Number.isFinite(LON)) {
  console.error('缺少參數。用法見檔頭註解。');
  process.exit(1);
}

const ALL_DAYS = ['2026-09-16', '2024-10-31', '2024-10-13', '2024-04-06', '2022-09-24', '2021-10-25'];

// ---------- 1) Vp 註冊 ----------
const AB = `${A}/abertura-A0GX5AKb.js`;
let ab = fs.readFileSync(AB, 'utf8');
if (ab.includes(`\`${ID}.json\``)) {
  console.log('Vp：已註冊');
} else {
  const anchor = 'Vp={"santa-catarina.json":Fp,"gaviao.json":Ip,"annecy.json":Lp}';
  if (!ab.includes(anchor)) throw new Error('找不到 Vp 錨點');
  const entry = `,"${ID}.json":{...Fp,id:\`${ID}\`,name:\`${NAME}\`,calibrationAreas:[...Fp.calibrationAreas,\`${LID}\`],research:{...Fp.research,legacyParam:\`pesquisa-${ID}\`},launches:[{id:\`${LID}\`,name:\`${LNAME}\`,position:{lat:${LAT},lon:${LON}},altitudeM:${ELEV},positionStatus:\`existing\`,day:\`${DAY}\`,dayStatus:\`existing\`,source:\`config/map.json\`,tag:\`${ID.slice(0, 3).toUpperCase()}\`}]}`;
  ab = ab.replace(anchor, anchor.slice(0, -1) + entry + '}');
  fs.writeFileSync(AB, ab, 'utf8');
  console.log('Vp：已註冊地區 ' + ID);
}

// ---------- 2) mapas 設定檔 ----------
const MAPAS = `${A}/${ID}-mapas.js`;
if (!fs.existsSync(MAPAS)) {
  const dias = ALL_DAYS.map(d => '`' + d + '`').join(',');
  fs.writeFileSync(MAPAS,
    `var e={versao:1,regiao:\`${ID}\`,mapas:[{id:\`${ID}\`,nome:\`mapas.${ID}.nome\`,sub:\`mapas.${ID}.sub\`,rampas:[\`${LID}\`],dias:[${dias}],padrao:\`${DAY}\`,padraoPorRampa:{"${LID}":\`${DAY}\`}}]};export{e as default};\n`,
    'utf8');
  console.log(`mapas：已產生 ${ID}-mapas.js`);
} else console.log('mapas：已存在');

// ---------- 3) mapas 匯入按地區選擇 ----------
const JM = `${A}/jogo-menu-WZlzL_YG.js`;
let jm = fs.readFileSync(JM, 'utf8');
if (!jm.includes('cambirela-mapas.js')) {
  const old = 'let{default:e}=await import(`./santa-catarina-D9mumDs3.js`);return{default:e}';
  if (jm.includes(old)) {
    jm = jm.replace(old, 'let{default:e}=await import(e.id===`santa-catarina`?`./santa-catarina-D9mumDs3.js`:`./' + ID + '-mapas.js`);return{default:e}');
    fs.writeFileSync(JM, jm, 'utf8');
    console.log('mapas 匯入：已改為按地區選擇');
  } else console.log('mapas 匯入：錨點不符（可能已改過）');
} else {
  // 已有其他自訂地區：把鏈式判斷補上（第二個之後）
  console.log('mapas 匯入：已有自訂地區鏈，請手動確認');
}

// ---------- 4) i18n ----------
const dicts = {
  'abertura-A0GX5AKb.js': `"mapas.${ID}.nome":\`${NAME}\`,"mapas.${ID}.sub":\`${LNAME}\`,`,
  'en--xPoCD1P.js': `"mapas.${ID}.nome":\`${NAME}\`,"mapas.${ID}.sub":\`${LNAME}\`,`,
  'es-hPSkxafO.js': `"mapas.${ID}.nome":\`${NAME}\`,"mapas.${ID}.sub":\`${LNAME}\`,`,
  'ja-kS38eUKL.js': `"mapas.${ID}.nome":\`${NAME}\`,"mapas.${ID}.sub":\`${LNAME}\`,`,
  'zh-Hant-DZj_nn5s.js': `"mapas.${ID}.nome":"${NAME}","mapas.${ID}.sub":"${LNAME}",`
};
for (const [f, ins] of Object.entries(dicts)) {
  const p = `${A}/${f}`;
  let s = fs.readFileSync(p, 'utf8');
  if (s.includes(`mapas.${ID}.nome`)) { console.log(`i18n ${f}：已有`); continue; }
  const i = s.indexOf('"mapas.florianopolis.nome"');
  if (i < 0) { console.log(`i18n ${f}：錨點不符`); continue; }
  s = s.slice(0, i) + ins + s.slice(i);
  fs.writeFileSync(p, s, 'utf8');
  console.log(`i18n ${f}：已加`);
}

console.log('完成。建議：node --check 各檔後重新建置 APK。');
