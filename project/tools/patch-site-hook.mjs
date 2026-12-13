import fs from "node:fs";
const J="D:/GliderXC/site/assets/jogo-menu-BYlvFfzl.js";
let t=fs.readFileSync(J,"utf8");
const a="function g(t,n){let i=r;r=t;let a=!i||i.date!==t.date||i.map!==t.map";
if(t.includes(a)){t=t.replace(a,"function g(t,n){let i=r;r=t;try{__setSite(t.launch)}catch(__e){}let a=!i||i.date!==t.date||i.map!==t.map");fs.writeFileSync(J,t,"utf8");console.log("已把 __setSite 移到 r=t 之後");}else console.log("樣式不符");
