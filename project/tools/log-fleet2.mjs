import fs from "node:fs";
const J="D:/GliderXC/site/assets/jogo-menu-yoPJTj7U.js";
let t=fs.readFileSync(J,"utf8");
const a="this.labels.hidden=!0,(()=>{try{const d=window.__fleetData;";
if(t.includes(a)){
  t=t.replace(a,"this.labels.hidden=!0,console.log(`[FLEET] begin fleet=`+!!this.fleet+` data=`+!!window.__fleetData+` tracks=`+!!(window.__fleetData&&window.__fleetData.tracks)),(()=>{try{const d=window.__fleetData;");
  fs.writeFileSync(J,t,"utf8");console.log("已加無條件診斷");
}else console.log("樣式不符");
