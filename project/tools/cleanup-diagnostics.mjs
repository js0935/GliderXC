// cleanup-diagnostics.mjs — 收掉夜間調查用的診斷（console 噪音與 window.__air 參照）
import fs from 'node:fs';
const A = 'D:/GliderXC/site/assets/abertura-o7pBDO5F.js';
const M = 'D:/GliderXC/site/assets/main-1dnvOzos.js';
const J = 'D:/GliderXC/site/assets/jogo-menu-KMJ-CtTi.js';

const cut = (file, from, to, label) => {
  let t = fs.readFileSync(file, 'utf8');
  const i = t.indexOf(from);
  if (i < 0) { console.log('略過', label); return; }
  const j = t.indexOf(to, i);
  if (j < 0) { console.log('找不到尾端', label); return; }
  t = t.slice(0, i) + t.slice(j + to.length);
  fs.writeFileSync(file, t, 'utf8');
  console.log('已移除', label);
};

// jogo-menu: window.__air 曝露
cut(J, ',window.__air=r,window.__terrain=this.options.terrain,window.__startTime=this.picker&&this.picker.choice&&this.picker.choice.startTime', ';', '__air 曝露');

// jogo-menu: [PILOTS] 記錄（保留 pilots 本體）
{
  let t = fs.readFileSync(J, 'utf8');
  const from = ',__log:(console.log(`[PILOTS] n=`';
  const i = t.indexOf(from);
  if (i >= 0) {
    const j = t.indexOf(',0)}', i);
    if (j > i) { t = t.slice(0, i) + '}' + t.slice(j + 4); fs.writeFileSync(J, t, 'utf8'); console.log('已移除 [PILOTS]'); }
  } else console.log('略過 [PILOTS]');
}

// jogo-menu: [AIRS] 區塊
cut(J, ';try{if(!window.__lg||performance.now()-window.__lg>1500){window.__lg=performance.now();console.log(`[AIRS]', '}}catch(__e){}', '[AIRS]');

// jogo-menu: [AIR5] 主區塊
cut(J, ';try{let __th=r&&(r.thermals??r.thermal);let __info=', 'catch(__e){console.log(`[AIR5] log err `+__e.message)}', '[AIR5]');

// jogo-menu: catch 內的 [AIR5] 兩段
cut(J, 'catch(e){console.log(`[AIR5] build FAILED: `+(e&&e.message)),', '', 'catch 前綴');
{
  let t = fs.readFileSync(J, 'utf8');
  t = t.replace('catch(e){console.warn(`Ar em segundo plano indisponível:`,e)', 'catch(e){console.warn(`Ar em segundo plano indisponível:`,e)');
  const from = ',console.log(`[AIR5] sync fallback thermals=`';
  const i = t.indexOf(from);
  if (i >= 0) {
    const j = t.indexOf('))}', i);
    if (j > i) { t = t.slice(0, i) + t.slice(j + 3); fs.writeFileSync(J, t, 'utf8'); console.log('已移除 sync fallback log'); }
  }
}

// jogo-menu: [DAY2]
cut(J, 'console.log("[DAY2] src="', ':"null"));', '[DAY2]');

// abertura: [AIRU]
cut(A, 'try{if(!window.__lg2||performance.now()-window.__lg2>1500){window.__lg2=performance.now();console.log(`[AIRU]', '}}catch(__e){}', '[AIRU]');

// abertura: [AIRW]
cut(A, ',__w=n&&n.w||0;try{if(!window.__lg3||performance.now()-window.__lg3>1200){window.__lg3=performance.now();console.log(`[AIRW]', '}}catch(__e){}', '[AIRW]');

// main: [AIR2] 地形
cut(M, ',console.log(`[AIR2] terrain tiled=', '}`),', '[AIR2] 地形');

console.log('完成');
