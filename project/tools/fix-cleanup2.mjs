import fs from "node:fs";
const J="D:/GliderXC/site/assets/jogo-menu-KMJ-CtTi.js";
let t=fs.readFileSync(J,"utf8");
const a="I.air,1,su())return{day:r.day,model:";
if(t.includes(a)){t=t.replace(a,"I.air,1,su())}return{day:r.day,model:");fs.writeFileSync(J,t,"utf8");console.log("修 jogo-menu catch 括號");}
else console.log("jogo-menu 找不到 catch 括號樣式");
const M="D:/GliderXC/site/assets/main-1dnvOzos.js";
let m=fs.readFileSync(M,"utf8");
const b="reliefWind:!1})Yt(`ar.relevoRealista`";
if(m.includes(b)){m=m.replace(b,"reliefWind:!1}),Yt(`ar.relevoRealista`");fs.writeFileSync(M,m,"utf8");console.log("修 main 逗號");}
else console.log("main 找不到樣式");
