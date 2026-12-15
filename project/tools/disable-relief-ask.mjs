import fs from "node:fs";
const M="D:/GliderXC/site/assets/main-1dnvOzos.js";
let t=fs.readFileSync(M,"utf8");
const a="wanted:()=>d.wake!==0||d.speedup!==0";
if(t.includes(a)){t=t.replace(a,"wanted:()=>!1");fs.writeFileSync(M,t,"utf8");console.log("已停用「地形風還沒到」詢問（wanted 恆為 false）");}
else console.log("找不到樣式");
