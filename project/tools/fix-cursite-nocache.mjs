import fs from "node:fs";
const J="D:/GliderXC/site/assets/jogo-menu-KMJ-CtTi.js";
let t=fs.readFileSync(J,"utf8");
const OLD="__curSite=()=>{try{const now=performance.now();if(window.__csSrc===`click`&&now-(window.__csClickAt||0)<4000)return window.__csVal||``;if(window.__csAt&&now-window.__csAt<200)return window.__csVal||``;window.__csAt=now;";
const NEW="__curSite=()=>{try{";
if(t.includes(OLD)){t=t.replace(OLD,NEW);fs.writeFileSync(J,t,"utf8");console.log("拿掉時間快取，每次直接讀 DOM");}else console.log("樣式不符");
