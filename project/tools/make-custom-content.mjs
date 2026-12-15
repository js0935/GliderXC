// make-custom-content.mjs — 自訂關卡（改任務路線）＋自訂裝備（新傘）
// 安全原則：只改 bundle 與 wing-catalog（皆無 hash 驗證）；不動 game.json
import fs from 'node:fs';

const BUNDLE = 'D:/GliderXC/site/assets/jogo-comum-HB_RT7uI.js';
const CATALOG = 'D:/GliderXC/site/assets/wing-catalog-sVzhlk1O.json';

// ---------- 1) 關卡：falso-cume 任務改為 起飛→Falso Cume→Morro Agudo→降落 ----------
let js = fs.readFileSync(BUNDLE, 'utf8');
const taskOld = 'name:`Bater o Cambirela!`,region:`queimado`,description:``,steps:[{kind:`launch`,id:`rampa`,name:`Rampa do Queimado`,lat:-27.7175,lon:-48.78,source:``,action:`Decolar`,elevation:608},{kind:`turnpoint`,id:`falso-cume`,name:`Falso Cume do Cambirela`,lat:-27.7260092,lon:-48.6673522,source:``,action:`Contornar`,elevation:915},{kind:`landing`,id:`lcvl`,name:`Sede da LCVL`,lat:-27.6985783,lon:-48.7518395,source:``,action:`Pousar`,elevation:12}]}';
const taskNew = 'name:`Bater o Cambirela! (2 marcas)`,region:`queimado`,description:``,steps:[{kind:`launch`,id:`rampa`,name:`Rampa do Queimado`,lat:-27.7175,lon:-48.78,source:``,action:`Decolar`,elevation:608},{kind:`turnpoint`,id:`falso-cume`,name:`Falso Cume do Cambirela`,lat:-27.7260092,lon:-48.6673522,source:``,action:`Contornar`,elevation:915},{kind:`turnpoint`,id:`morro-agudo`,name:`Morro Agudo`,lat:-27.7306487,lon:-48.7608876,source:``,action:`Contornar`,elevation:508},{kind:`landing`,id:`lcvl`,name:`Sede da LCVL`,lat:-27.6985783,lon:-48.7518395,source:``,action:`Pousar`,elevation:12}]}';

if (!js.includes(taskOld)) {
  if (js.includes('2 marcas')) console.log('關卡：已改過');
  else throw new Error('找不到任務锚點');
} else {
  js = js.replace(taskOld, taskNew);
  fs.writeFileSync(BUNDLE, js, 'utf8');
  console.log('關卡：falso-cume 任務已加第二轉折點（Morro Agudo）');
}

// ---------- 2) 裝備：新增一頂自訂傘（三色塗裝：橘/白/黑）----------
const catalog = JSON.parse(fs.readFileSync(CATALOG, 'utf8'));
if (catalog.some(w => w.id === 'local-aurora-1')) {
  console.log('裝備：自訂傘已存在');
} else {
  // 以現有 B 級傘的尺寸為基礎（ozone-zeno-2 的 numbers），改塗裝
  const base = catalog.find(w => w.id === 'ozone-zeno-2') || catalog[0];
  const design = {
    top: '#EF6A23',
    bottom: '#1A1A1A',
    layers: [
      { kind: 'poly', surface: 'both', color: '#FFFFFF', mirror: true, pts: [[18, 0], [30, 0], [30, 0.8], [16.4, 0.8]] },
      { kind: 'poly', surface: 'both', color: '#111111', mirror: true, pts: [[28.4, 0], [30, 0], [30, 1], [27.8, 1]] },
      { kind: 'cells', surface: 'top', color: '#EF6A23', from: -28.4, to: 28.4, u1: 0.018 },
      { kind: 'cells', surface: 'bottom', color: '#1A1A1A', from: -28.4, to: 28.4, u1: 0.075 }
    ]
  };
  const wing = {
    id: 'local-aurora-1',
    numbers: base.numbers,
    rows: base.rows,
    sharknose: base.sharknose,
    pilots: 1,
    flights: 1,
    colorways: [
      { id: 'aurora-laranja', name: 'Laranja/Branco', swatch: ['#EF6A23', '#FFFFFF', '#111111'], design }
    ]
  };
  catalog.push(wing);
  fs.writeFileSync(CATALOG, JSON.stringify(catalog), 'utf8');
  console.log('裝備：已新增 local-aurora-1（橘/白/黑三色塗裝）');
}
