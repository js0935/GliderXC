// unlock-all-ramps.mjs — 已停用
//
// 舊版把 main 的 available 判斷式改成 available:!0，讓所有研究站點被視為「立即可飛」，
// 結果選站時走 flyNow()（沿用目前載入的賽嘉地形），而不是 researchFly()（重載該站地形）。
// 站點能否飛行現在由 manifest.regionalTests + researchReady() 正確判定，
// 請改用 tools/fix-regional-tests.mjs 修正套件登錄，不要再改 available。
import fs from 'node:fs';
const P = 'D:/GliderXC/site/assets/main-S3MhsUok.js';
const t = fs.readFileSync(P, 'utf8');
if (t.includes('available:!0')) {
  console.error('⚠ 偵測到 available:!0，請手動還原為 available:C?e.id===O:e.available');
  process.exit(1);
}
console.log('available 判斷式正常，無需變更。');
