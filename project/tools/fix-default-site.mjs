import fs from "node:fs";
const J="D:/GliderXC/site/assets/jogo-menu-yoPJTj7U.js";
let t=fs.readFileSync(J,"utf8");
const OLD="if(!v)v=window.__csVal||``;window.__csVal=v;return v";
const NEW="if(!v)v=window.__csVal||`sintetico`;window.__csVal=v;return v";
if(t.includes(OLD)){t=t.replace(OLD,NEW);fs.writeFileSync(J,t,"utf8");console.log("預設站點 = sintetico（賽嘉 5 項）");}else console.log("樣式不符");
