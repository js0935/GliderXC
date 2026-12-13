import fs from "node:fs";
const s=fs.readFileSync("D:/GliderXC/site/assets/jogo-menu-BYlvFfzl.js","utf8");
const re=/\bV\.(activities|place|map|distanceRecord)\b/g;
let m,n=0;const at=[];
while((m=re.exec(s))&&n<40){at.push(m.index+":"+m[0]);n++}
console.log("用法",n);
console.log(at.join("  "));
// 找 en.taskId 目前值
console.log("---- 找 en 定義 ----");
const i=s.indexOf("var en=");
console.log(i>=0?s.slice(i,i+160):"(沒有 var en=)");
