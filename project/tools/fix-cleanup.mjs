import fs from "node:fs";
const J="D:/GliderXC/site/assets/jogo-menu-KMJ-CtTi.js";
let t=fs.readFileSync(J,"utf8");
const bad="r=e.airtry{";
if(t.includes(bad)){t=t.replace(bad,"r=e.air;try{");fs.writeFileSync(J,t,"utf8");console.log("修 jogo-menu: r=e.air;try{");}
else console.log("jogo-menu 找不到 r=e.airtry");
const M="D:/GliderXC/site/assets/main-1dnvOzos.js";
let m=fs.readFileSync(M,"utf8");
const bad2="reliefWind:!1})se)try{";
if(m.includes(bad2)){m=m.replace(bad2,"reliefWind:!1}),se)try{");fs.writeFileSync(M,m,"utf8");console.log("修 main: ),se)try{");}
else console.log("main 找不到 reliefWind:!1})se)try{");
