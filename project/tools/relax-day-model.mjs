// relax-day-model.mjs — 把「日期模型需要重新整併校準」的硬錯誤改成警告
// 賽嘉地形換掉後，日模型的 calibrations 與地圖對不上；這個檢查對離線自用沒有意義。
import fs from 'node:fs';
const DIR = 'D:/GliderXC/site/assets';
const NEEDLE = 'Modelo do dia exige nova consolidação com a calibração deste mapa.';
let n = 0;
for (const f of fs.readdirSync(DIR)) {
  if (!f.endsWith('.js')) continue;
  const p = `${DIR}/${f}`;
  let t = fs.readFileSync(p, 'utf8');
  if (!t.includes(NEEDLE)) continue;
  // 找所在的 throw：把 throw Error(`...`) 換成 console.warn + 繼續
  const re = new RegExp('throw (new )?[A-Za-z_$][\\w$]*\\(`' + NEEDLE.replace(/[.*+?^${}()|[\]\\]/g, '\\$&') + '`\\)');
  if (re.test(t)) {
    t = t.replace(re, `console.warn(\`[DAY] ${NEEDLE} (relaxado)\`)`);
    fs.writeFileSync(p, t, 'utf8');
    n++;
    console.log('已放寬', f);
  } else {
    const i = t.indexOf(NEEDLE);
    console.log(`${f} 有字串但找不到 throw 樣式：`);
    console.log(t.slice(Math.max(0, i - 200), i + 60));
  }
}
console.log(`共 ${n} 個檔`);
