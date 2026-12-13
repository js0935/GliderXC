// patch-legacy-def-all.mjs — 把所有 chunk 裡重複的 legacy 地圖定義一起換成賽嘉
// 定義在 abertura + air-worker + house-build-worker + map-paint-worker + training-prepare-worker 各有一份
import fs from 'node:fs';
const DIR = 'D:/GliderXC/site/assets';

const REPS = [
  ['id:`queimado`,name:`Morro do Queimado, Santo Amaro da Imperatriz (SC)`,origin:{lat:-27.7175,lon:-48.78}',
   'id:`queimado`,name:`賽嘉飛行場`,origin:{lat:22.785,lon:120.655}'],
  ['extentM:{west:-12e3,south:-12e3,east:18400,north:12e3}',
   'extentM:{west:-12e3,south:-12e3,east:16800,north:9600}'],
  ['assets:{region:`regions/queimado`,models:`models`,tiled:!0,tiledAir:!0}',
   'assets:{region:`research/sintetico/regions/queimado`,models:`models`,tiled:!0,tiledAir:!0}'],
  ['landing:{lat:-27.6983,lon:-48.7524}', 'landing:{lat:22.7912,lon:120.61758}'],
  ['timezone:`America/Sao_Paulo`', 'timezone:`Asia/Taipei`'],
  ['defaults:{day:`2022-09-24`,weather:`gfs_seamless`,taskId:`queimado-falso-cume`,missions:[{id:`curta`,taskId:`queimado-morro-agudo`},{id:`media`,taskId:`queimado-morro-dos-quadros`},{id:`inteira`,taskId:`queimado-falso-cume`}],offeredDistances:[`inteira`]}',
   'defaults:{day:`2026-09-16`,weather:`gfs_seamless`,taskId:`queimado-saijia`,missions:[{id:`livre`,taskId:`queimado-saijia`}],offeredDistances:[`livre`]}']
];

let touched = 0;
for (const f of fs.readdirSync(DIR)) {
  if (!f.endsWith('.js')) continue;
  const p = `${DIR}/${f}`;
  let t = fs.readFileSync(p, 'utf8');
  const before = t;
  const hit = [];
  for (const [from, to] of REPS) {
    if (t.includes(from)) { t = t.split(from).join(to); hit.push(from.slice(0, 34)); }
  }
  if (t !== before) { fs.writeFileSync(p, t, 'utf8'); touched++; console.log(`${f}: ${hit.length} 處`); }
}
console.log(`共修改 ${touched} 個檔`);
