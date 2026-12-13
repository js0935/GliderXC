import fs from "node:fs";
const J="D:/GliderXC/site/assets/jogo-menu-BYlvFfzl.js";
let t=fs.readFileSync(J,"utf8");
const from=";try{let __th=r&&(r.thermals??r.thermal);let __info=";
const to="catch(__e){console.log(`[AIR5] log err `+__e.message)}";
const i=t.indexOf(from);
if(i>=0){const j=t.indexOf(to,i);if(j>i){t=t.slice(0,i)+";"+t.slice(j+to.length);fs.writeFileSync(J,t,"utf8");console.log("已移除 AIR5 診斷區塊");}}
else console.log("AIR5 已不在");
