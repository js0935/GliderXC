import fs from "node:fs";
const s=fs.readFileSync("D:/GliderXC/site/assets/jogo-menu-uMYaKk92.js","utf8");
const i=s.indexOf("__curSite=()=>");
const j=s.indexOf("}},__siteClick",i);
console.log(JSON.stringify(s.slice(i, j+2)));
