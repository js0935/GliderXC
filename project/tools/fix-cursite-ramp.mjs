import fs from "node:fs";
const J="D:/GliderXC/site/assets/jogo-menu-uMYaKk92.js";
let t=fs.readFileSync(J,"utf8");
const OLD="__curSite=()=>{try{__siteClick()}catch(__e){}try{const now=performance.now();if(window.__csAt&&now-window.__csAt<250)return window.__csVal||``;window.__csAt=now;if(window.__csVal)return window.__csVal;const txt=(document.body&&document.body.innerText)||``;let v=``;for(const r of __SITE_NAMES){if(r[1]&&txt.indexOf(r[1])>=0){v=r[2];break}}if(v)window.__csVal=v;return v}catch(__e){return ``}}";
const NEW="__curSite=()=>{try{const now=performance.now();if(window.__csAt&&now-window.__csAt<200)return window.__csVal||``;window.__csAt=now;const txt=(document.body&&document.body.innerText)||``;let v=``;for(const r of __SITE_NAMES){if(r[1]&&txt.indexOf(r[1])>=0){v=r[2];break}}if(!v)v=window.__csVal||``;window.__csVal=v;return v}catch(__e){return ``}}";
if(t.includes(OLD)){t=t.replace(OLD,NEW);fs.writeFileSync(J,t,"utf8");console.log("__curSite 改回「起飛場名稱優先」");}else console.log("樣式不符");
