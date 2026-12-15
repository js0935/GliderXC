import fs from "node:fs";
const DATA="D:/GliderXC/site/_data";
const js=fs.readFileSync("D:/GliderXC/site/assets/jogo-comum-cjBvasPn.js","utf8");
const dt={};
for(const pair of js.match(/Dt=\{([^}]*)\}/)[1].split(",")){
  const m=pair.match(/^\s*[`"]([^`"]+)[`"]\s*:\s*[`"]([0-9a-f]{64})[`"]\s*$/);
  if(m)dt[m[1]]=m[2];
}
const h=dt["research/luye/regions/queimado"];
const p=DATA+"/"+h.slice(0,20)+"/catalog/research/luye/regions/queimado.json";
console.log("exists",fs.existsSync(p));
const c=JSON.parse(fs.readFileSync(p,"utf8"));
const keys=Object.keys(c.files);
console.log("count",keys.length);
console.log(keys.join("\n"));
console.log("sample value:",c.files[keys[0]]);
