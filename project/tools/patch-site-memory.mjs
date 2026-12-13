import fs from "node:fs";
const J="D:/GliderXC/site/assets/jogo-menu-BYlvFfzl.js";
let t=fs.readFileSync(J,"utf8");
const a="const txt=(document.body&&document.body.innerText)||``;let v=``;for(const [nm,id] of __SITE_NAMES){if(txt.indexOf(nm+`起飛場`)>=0){v=id;break}}window.__csVal=v;";
if(t.includes(a)){
  t=t.replace(a,"const txt=(document.body&&document.body.innerText)||``;let v=window.__csVal||``;for(const [nm,id] of __SITE_NAMES){if(txt.indexOf(nm+`起飛場`)>=0){v=id;break}}window.__csVal=v;");
  fs.writeFileSync(J,t,"utf8");console.log("站點記憶改為持續（飛行中不再回預設）");
}else console.log("樣式不符");
