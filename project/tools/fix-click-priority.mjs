import fs from "node:fs";
const J="D:/GliderXC/site/assets/jogo-menu-WZlzL_YG.js";
let t=fs.readFileSync(J,"utf8");
let n=0;
// 1) click 比對改成 indexOf，並記來源時間
const a="for(const r of __SITE_NAMES){if(tx===r[0]){window.__csVal=r[2];window.__csAt=0;return}}";
if(t.includes(a)){t=t.replace(a,"for(const r of __SITE_NAMES){if(tx.indexOf(r[0])>=0){window.__csVal=r[2];window.__csSrc=`click`;window.__csClickAt=performance.now();return}}");n++;}
else console.log("click 樣式不符");
// 2) __curSite 先信 click
const b="__curSite=()=>{try{const now=performance.now();if(window.__csAt&&now-window.__csAt<200)return window.__csVal||``;";
if(t.includes(b)){t=t.replace(b,"__curSite=()=>{try{const now=performance.now();if(window.__csSrc===`click`&&now-(window.__csClickAt||0)<4000)return window.__csVal||``;if(window.__csAt&&now-window.__csAt<200)return window.__csVal||``;");n++;}
else console.log("__curSite 樣式不符");
fs.writeFileSync(J,t,"utf8");console.log("改 "+n+" 處");
