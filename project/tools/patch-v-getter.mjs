import fs from "node:fs";
const J="D:/GliderXC/site/assets/jogo-menu-yoPJTj7U.js";
let t=fs.readFileSync(J,"utf8");
const a="var V=Tx(),__siteOf=";
if(!t.includes(a)){console.log("樣式不符");process.exit(1)}
const wrap="var V=Tx();(function(o){const __cache={};const __get=()=>{const s=__curSite();const k=s||`_`;if(!__cache[k])__cache[k]=Tx(s||I.id)||o;return __cache[k]};for(const key of [`activities`,`place`,`map`,`distanceRecord`])Object.defineProperty(o,key,{get(){return __get()[key]},enumerable:true,configurable:true})})(V);var __curSite=()=>{try{const x=en&&en.taskId;if(!x)return ``;const s=String(x).replace(/-rampa$/i,``);const ok=s!==`saijia-xc`&&s!==`queimado`&&s!==`livre`;if(!window.__lgS||performance.now()-window.__lgS>1500){window.__lgS=performance.now();console.log(`[SITE] taskId=`+x+` -> `+(ok?s:`(default)`))}return ok?s:``}catch(__e){return ``}},__siteOf=";
t=t.replace(a,wrap);
fs.writeFileSync(J,t,"utf8");console.log("已把 V 改成 getter + __curSite");
