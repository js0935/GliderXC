import fs from "node:fs";
const J="D:/GliderXC/site/assets/jogo-menu-yoPJTj7U.js";
let t=fs.readFileSync(J,"utf8");
const a="__setSite=e=>{let s=__siteOf(e);if(!s)return;";
if(t.includes(a)){t=t.replace(a,"__setSite=e=>{let s=__siteOf(e);console.log(`[SITE] launch=`+e+` -> `+s);if(!s)return;");fs.writeFileSync(J,t,"utf8");console.log("已加 [SITE] 診斷");}else console.log("樣式不符");
