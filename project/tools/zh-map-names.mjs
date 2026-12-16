// zh-map-names.mjs — 地圖名稱繁中化 + 移除不能用（無地形）的地圖
import fs from 'node:fs';
const P = 'D:/GliderXC/site/assets/abertura-4gjVubLe.js';
let ab = fs.readFileSync(P, 'utf8');

// 1) 移除 GAVIÃO / ANNECY（無地形資料）
const before = ab.length;
ab = ab.replace(',"gaviao.json":Ip,"annecy.json":Lp', '');
if (ab.length === before) console.log('警告：gaviao/annecy 移除未生效');

// 2) 名稱繁中化
const renames = [
  ['name:`Grande Florianopolis (SC)`', 'name:`大弗洛里亞諾波利斯（SC）`'],
  ['name:`Cambirela (SC)`', 'name:`坎比雷拉（SC）`'],
  ['name:`Sai Jia (Pingtung)`', 'name:`賽嘉飛行場（屏東）`']
];
for (const [from, to] of renames) {
  if (ab.includes(from)) { ab = ab.replace(from, to); console.log('已改名: ' + from); }
  else console.log('未找到: ' + from);
}
fs.writeFileSync(P, ab, 'utf8');
console.log('完成');
