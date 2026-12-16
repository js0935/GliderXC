import fs from "node:fs";
const DATA="D:/GliderXC/site/_data";
const js=fs.readFileSync("D:/GliderXC/site/assets/jogo-comum-4y-ItrbV.js","utf8");
const dt={};
for(const pair of js.match(/Dt=\{([^}]*)\}/)[1].split(",")){
  const m=pair.match(/^\s*[`"]([^`"]+)[`"]\s*:\s*[`"]([0-9a-f]{64})[`"]\s*$/);
  if(m)dt[m[1]]=m[2];
}
const p=DATA+"/"+dt["regions/queimado"].slice(0,20)+"/catalog/regions/queimado.json";
const c=JSON.parse(fs.readFileSync(p,"utf8"));
const keys=Object.keys(c.files);
console.log("主 region 檔數",keys.length);
console.log("hires 相關:",keys.filter(k=>/hires|height10|canopy10/i.test(k)).join("\n")||"(無)");
console.log("地形相關:",keys.filter(k=>/^(height|landcover|region\.json|map\.json)/.test(k)||k.includes("fisico/relevo/index")).join("\n"));
