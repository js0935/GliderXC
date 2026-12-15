import fs from "node:fs";
const J="D:/GliderXC/site/assets/jogo-menu-yoPJTj7U.js";
let t=fs.readFileSync(J,"utf8");
const a="function CX(e){let t=te.find(t=>t.launches.some(t=>t.id===e));return t&&t.id!==`santa-catarina`?null:SX(e)}";
if(t.includes(a)){t=t.replace(a,"function CX(e){return null}");fs.writeFileSync(J,t,"utf8");console.log("已停用「巴西橫越 46 公里」卡片");}
else console.log("找不到 CX 樣式");
