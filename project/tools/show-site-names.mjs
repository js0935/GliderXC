import fs from "node:fs";
const s=fs.readFileSync("D:/GliderXC/site/assets/jogo-menu-AUj1-XpC.js","utf8");
const i=s.indexOf("var __SITE_NAMES=");
console.log("找到 @",i);
console.log(JSON.stringify(s.slice(i,i+400)));
