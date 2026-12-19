import fs from "node:fs";
const s=fs.readFileSync("D:/GliderXC/site/assets/jogo-menu-KMJ-CtTi.js","utf8");
const i=s.indexOf("__siteClick");
console.log("i=",i);
console.log(JSON.stringify(s.slice(i-120,i+700)));
