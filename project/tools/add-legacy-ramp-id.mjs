// add-legacy-ramp-id.mjs — 讓 Vp 的賽嘉條目同時提供 legacy 起飛場 id `rampa`
// Nm() 從 Vp 找 launches[].id；App 內部（預設任務/舊存檔）用的是 `rampa`。
import fs from 'node:fs';
const P = 'D:/GliderXC/site/assets/abertura-By0yitNT.js';
let t = fs.readFileSync(P, 'utf8');

const at = t.indexOf('Vp={');
let d = 0, end = -1;
for (let i = at + 3; i < t.length; i++) {
  if (t[i] === '{') d++;
  else if (t[i] === '}') { d--; if (d === 0) { end = i + 1; break; } }
}
let vp = t.slice(at + 3, end);

// 1) calibrationAreas 加上 `rampa`
if (!vp.includes('`rampa`')) {
  vp = vp.replace('calibrationAreas:[...Fp.calibrationAreas,`sintetico-rampa`]', 'calibrationAreas:[...Fp.calibrationAreas,`sintetico-rampa`,`rampa`]');
  console.log('calibrationAreas += rampa');
}
// 2) launches 加一個 id `rampa` 的別名
if (!vp.includes('id:`rampa`')) {
  const m = vp.match(/launches:\[\{id:`sintetico-rampa`[^\]]*?\}\]/);
  if (m) {
    const alias = m[0].replace('launches:[', 'launches:[{id:`rampa`,name:`賽嘉起飛場`,position:{lat:22.78581,lon:120.65705},altitudeM:890,positionStatus:`existing`,day:`2026-09-16`,dayStatus:`existing`,source:`config/map.json`,tag:`TW`},');
    vp = vp.replace(m[0], alias);
    console.log('launches += rampa 別名');
  } else console.log('⚠ 找不到 launches 樣式');
}
t = t.slice(0, at + 3) + vp + t.slice(end);

// 3) wl.defaults → queimado-saijia（該任務的 step id 是 `rampa`）
t = t.split('taskId:`sintetico-livre`,missions:[{id:`livre`,taskId:`sintetico-livre`}]')
     .join('taskId:`queimado-saijia`,missions:[{id:`livre`,taskId:`queimado-saijia`}]');
fs.writeFileSync(P, t, 'utf8');
console.log('Vp/wl 已更新');
