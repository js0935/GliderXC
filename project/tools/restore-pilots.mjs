import fs from "node:fs";
const P="D:/GliderXC/site/assets/jogo-menu-AUj1-XpC.js";
let t=fs.readFileSync(P,"utf8");
const FROM="startTime:n.startTime,pilots:[]}";
const TO="startTime:n.startTime,pilots:(t.pilots??[])}";
if(t.includes(FROM)){t=t.replace(FROM,TO);fs.writeFileSync(P,t,"utf8");console.log("已修：prepare 回傳當日模型的其他飛傘 pilots");}
else console.log("樣式不符；現況：",t.match(/startTime:[a-z.]+,pilots:[^}]{0,40}\}/)?.[0]??"找不到");
