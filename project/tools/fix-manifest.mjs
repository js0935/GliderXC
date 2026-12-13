// fix-manifest.mjs — 修正 _data/ee864532555238e0c644/manifest.json 的失效參照
import fs from 'node:fs';
const P = 'D:/GliderXC/site/_data/ee864532555238e0c644/manifest.json';
const m = JSON.parse(fs.readFileSync(P, 'utf8'));
console.log('原始 keys:', Object.keys(m), 'flights:', (m.flights || []).length, 'regions:', (m.regions || []).length);
// 移除指向不存在的舊 day 檔（引擎會跳錯並擋住飛行）
m.flights = [];
// 保留 regions（研究區塊的 deployment/visual 參照）
fs.writeFileSync(P, JSON.stringify(m));
console.log('已寫回，flights=0');
