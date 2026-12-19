import fs from "node:fs";
const s=fs.readFileSync("D:/GliderXC/site/assets/jogo-menu-AUj1-XpC.js","utf8");
const i=s.indexOf("r=e.air;try{");
console.log(s.slice(i+120,i+1300).replace(/\n/g," "));
