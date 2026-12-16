import fs from "node:fs";
const A="D:/GliderXC/site/assets/abertura-0_BxlDdm.js";
let t=fs.readFileSync(A,"utf8");
const a="{relief:t,thermal:n,observed:r,fire:i}=ea=e.reliefPrototype,";
if(t.includes(a)){t=t.replace(a,"{relief:t,thermal:n,observed:r,fire:i}=e,a=e.reliefPrototype,");fs.writeFileSync(A,t,"utf8");console.log("修 Ed(): =ea= -> =e,a=");}
else console.log("找不到樣式");
