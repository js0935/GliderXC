// raise-launch.mjs — 把起飛預設高度拉高（decolagem.above 6 → 150 m、ahead 25 → 45 m）
// 原廠預設只給 6 m，離開坡面就貼地；這是遊戲自己的設定（1–200 m 可調），不是改玩法。
import fs from 'node:fs';
const FILES = [
  'D:/GliderXC/site/assets/jogo-comum-CwYuAyj0.js',
  'D:/GliderXC/site/assets/house-build-worker-Chcbw6J0.js',
  'D:/GliderXC/site/assets/training-prepare-worker-1Hqtrd94.js',
  'D:/GliderXC/site/assets/air-worker-DziDIOvm.js',
  'D:/GliderXC/site/assets/abertura-4JUVf9UJ.js',
  'D:/GliderXC/site/assets/jogo-menu-BYlvFfzl.js'
];
let total = 0;
for (const f of FILES) {
  if (!fs.existsSync(f)) continue;
  let t = fs.readFileSync(f, 'utf8');
  const before = t;
  // 只改「{calmWind:1,ahead:25,above:6}」這種預設物件
  t = t.split('calmWind:1,ahead:25,above:6}').join('calmWind:1,ahead:45,above:150}');
  if (t !== before) {
    fs.writeFileSync(f, t, 'utf8');
    total++;
    console.log('已改', f.split('/').pop());
  }
}
console.log(`共 ${total} 個檔`);
