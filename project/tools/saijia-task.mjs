// saijia-task.mjs — 建立真正的賽嘉任務（航點在我們的地形上）並設為預設
// 原本的任務是巴西的（Agudo/Falso Cume/Jomar/Canelinha），航點在地圖外。
import fs from 'node:fs';
const BUNDLE = 'D:/GliderXC/site/assets/jogo-comum-CwYuAyj0.js';
const AB = 'D:/GliderXC/site/assets/abertura-4JUVf9UJ.js';

// 航點經緯度必須用「遊戲換算世界座標所用的原點」= 地圖定義的 origin（仍是巴西座標）
const LAT0 = -27.7175, LON0 = -48.78;
const toLatLon = (x, y) => [
  +(LAT0 + y / 111320).toFixed(5),
  +(LON0 + x / (111320 * Math.cos(LAT0 * Math.PI / 180))).toFixed(5)
];
const pts = [
  // 地形 890 m + 150 m 起始高度，避免一出生就貼地
  { kind: 'launch', id: 'rampa', name: '賽嘉起飛場', x: 0, y: 0, elev: 1040, action: 'Decolar' },
  { kind: 'turnpoint', id: 'dawu', name: '大武山前山', x: 2200, y: -1200, elev: 1450, action: 'Contornar' },
  { kind: 'turnpoint', id: 'ailiao', name: '隘寮溪谷', x: -2600, y: -4200, elev: 180, action: 'Contornar' },
  { kind: 'landing', id: 'saijia-campo', name: '賽嘉降落場', x: -1800, y: -6800, elev: 120, action: 'Pousar' }
];
const steps = pts.map(p => {
  const [lat, lon] = toLatLon(p.x, p.y);
  return `{kind:\`${p.kind}\`,id:\`${p.id}\`,name:\`${p.name}\`,lat:${lat},lon:${lon},source:\`\`,action:\`${p.action}\`,elevation:${p.elev}}`;
}).join(',');
const task = `{id:\`saijia-xc\`,name:\`賽嘉越野\`,region:\`queimado\`,description:\`\`,steps:[${steps}]}`;

let js = fs.readFileSync(BUNDLE, 'utf8');
// 移除舊的 saijia-xc
{
  const marker = '{id:`saijia-xc`';
  let at = js.indexOf(marker);
  while (at >= 0) {
    let d = 0, end = at;
    for (let i = at; i < js.length; i++) {
      if (js[i] === '{') d++;
      else if (js[i] === '}') { d--; if (d === 0) { end = i + 1; break; } }
    }
    let cut = end; if (js[cut] === ',') cut++;
    js = js.slice(0, at) + js.slice(cut);
    at = js.indexOf(marker);
  }
}
js = js.replace('var oq=[', 'var oq=[' + task + ',');
fs.writeFileSync(BUNDLE, js, 'utf8');
console.log('已加入任務 saijia-xc');

// 設為預設任務
let ab = fs.readFileSync(AB, 'utf8');
ab = ab.replace(/defaults:\{day:`([^`]+)`,weather:`([^`]+)`,taskId:`[^`]+`,missions:\[[^\]]*\],offeredDistances:\[[^\]]*\]\}/,
  'defaults:{day:`$1`,weather:`$2`,taskId:`saijia-xc`,missions:[{id:`livre`,taskId:`saijia-xc`}],offeredDistances:[`livre`]}');
fs.writeFileSync(AB, ab, 'utf8');
console.log('預設任務 → saijia-xc');
