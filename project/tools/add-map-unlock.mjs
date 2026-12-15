// add-map-unlock.mjs — 解鎖全部日期 + 新增地圖 cambirela
import fs from 'node:fs';

const A = 'D:/GliderXC/site/assets';
const ALL_DAYS = ['2026-09-16', '2024-10-31', '2024-10-13', '2024-04-06', '2022-09-24', '2021-10-25'];

// ---------- 1) 地圖設定：解鎖全部日期 + 新地圖 ----------
const SC = `${A}/santa-catarina-D9mumDs3.js`;
let sc = fs.readFileSync(SC, 'utf8');
if (sc.includes('cambirela')) {
  console.log('地圖設定：已改過');
} else {
  sc = sc.replace(
    'dias:[`2022-09-24`,`2024-04-06`,`2021-10-25`,`2024-10-31`]',
    'dias:[' + ALL_DAYS.map(d => '`' + d + '`').join(',') + ']'
  );
  const newMap = ',{id:`cambirela`,nome:`mapas.cambirela.nome`,sub:`mapas.cambirela.sub`,rampas:[`queimado`],dias:[' +
    ALL_DAYS.map(d => '`' + d + '`').join(',') +
    '],padrao:`2026-09-16`,padraoPorRampa:{queimado:`2026-09-16`}}';
  sc = sc.replace(/\}\]\};/, newMap + ']};');
  fs.writeFileSync(SC, sc, 'utf8');
  console.log('地圖設定：6 天全解鎖 + 新地圖 cambirela');
}

// ---------- 2) i18n：新地圖名稱 ----------
const dicts = {
  'abertura-A0GX5AKb.js': { nome: 'Cambirela', sub: 'Queimado · todos os dias' },
  'en--xPoCD1P.js':       { nome: 'Cambirela', sub: 'Queimado · every day' },
  'es-hPSkxafO.js':       { nome: 'Cambirela', sub: 'Queimado · todos los días' },
  'ja-kS38eUKL.js':       { nome: 'カンビレーラ', sub: 'ケイマード · 全日' },
  'zh-Hant-DZj_nn5s.js':           { nome: '坎比雷拉', sub: 'Queimado · 全日期' }
};
for (const [f, t] of Object.entries(dicts)) {
  const p = `${A}/${f}`;
  let s = fs.readFileSync(p, 'utf8');
  if (s.includes('mapas.cambirela.nome')) { console.log(`i18n ${f}: 已有`); continue; }
  const anchor = '"mapas.florianopolis.nome":`';
  const i = s.indexOf(anchor);
  if (i < 0) { console.log(`i18n ${f}: 找不到錨點`); continue; }
  const end = s.indexOf('`', i + anchor.length);
  const ins = `"mapas.cambirela.nome":\`${t.nome}\`,"mapas.cambirela.sub":\`${t.sub}\`,`;
  s = s.slice(0, i) + ins + s.slice(i);
  fs.writeFileSync(p, s, 'utf8');
  console.log(`i18n ${f}: 已加 cambirela`);
}

// ---------- 3) map-descriptors：新地圖條目 ----------
const DESC = 'D:/GliderXC/site/_data/fd854fa1150b306b07db/research/sc/map-descriptors.json';
const desc = JSON.parse(fs.readFileSync(DESC, 'utf8'));
if (desc.some(d => d.id === 'cambirela')) {
  console.log('descriptors：已有 cambirela');
} else {
  const q = desc.find(d => d.id === 'queimado');
  desc.push({ id: 'cambirela', name: 'Cambirela', path: q.path, regional: q.regional });
  fs.writeFileSync(DESC, JSON.stringify(desc), 'utf8');
  console.log('descriptors：已加 cambirela（共用 queimado 地形）');
}
