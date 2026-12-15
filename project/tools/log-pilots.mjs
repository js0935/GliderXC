import fs from "node:fs";
const P="D:/GliderXC/site/assets/jogo-menu-WZlzL_YG.js";
let t=fs.readFileSync(P,"utf8");
const FROM="startTime:n.startTime,pilots:(t.pilots??[])}";
const TO="startTime:n.startTime,pilots:(t.pilots??[]),__log:(console.log(`[PILOTS] n=`+((t.pilots??[]).length)+` names=`+((t.pilots??[]).slice(0,4).map(p=>p.name).join(`,`)||`-`)),0)}";
if(t.includes(FROM)){t=t.replace(FROM,TO);fs.writeFileSync(P,t,"utf8");console.log("已加 [PILOTS] 記錄");}
else console.log("樣式不符");
