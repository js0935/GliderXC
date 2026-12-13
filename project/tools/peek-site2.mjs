import fs from "node:fs";
const DATA="D:/GliderXC/site/_data";
const js=fs.readFileSync("D:/GliderXC/site/assets/jogo-comum-CwYuAyj0.js","utf8");
const dt={};
for(const pair of js.match(/Dt=\{([^}]*)\}/)[1].split(",")){
  const m=pair.match(/^\s*[`"]([^`"]+)[`"]\s*:\s*[`"]([0-9a-f]{64})[`"]\s*$/);
  if(m)dt[m[1]]=m[2];
}
console.log("有 luye?",!!dt["research/luye"]);
const h=dt["research/luye"];console.log("hash",h);
const p=DATA+"/"+h.slice(0,20)+"/catalog/research/luye.json";
console.log("catalog path",p,fs.existsSync(p));
if(fs.existsSync(p)){const c=JSON.parse(fs.readFileSync(p,"utf8"));console.log("keys:",Object.keys(c.files).slice(0,20).join("\n"))}
else{
  // 找找看
  const base=DATA+"/"+h.slice(0,20);
  console.log("base exists",fs.existsSync(base));
  if(fs.existsSync(base)) console.log(fs.readdirSync(base).join(","));
}
