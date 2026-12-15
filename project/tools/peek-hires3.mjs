import fs from "node:fs";
const DATA="D:/GliderXC/site/_data";
const js=fs.readFileSync("D:/GliderXC/site/assets/jogo-comum-0JzNk2bE.js","utf8");
const dt={};
for(const pair of js.match(/Dt=\{([^}]*)\}/)[1].split(",")){
  const m=pair.match(/^\s*[`"]([^`"]+)[`"]\s*:\s*[`"]([0-9a-f]{64})[`"]\s*$/);
  if(m)dt[m[1]]=m[2];
}
const c=JSON.parse(fs.readFileSync(DATA+"/"+dt["regions/queimado"].slice(0,20)+"/catalog/regions/queimado.json","utf8")).files;
const p=DATA+"/"+c["hires/hires.json"]+"/regions/queimado/hires/hires.json";
console.log(fs.existsSync(p)?fs.readFileSync(p,"utf8"):"缺");
// 也看一個 research 站的 region.json origin
const r=DATA+"/"+dt["research/luye/regions/queimado"].slice(0,20)+"/catalog/research/luye/regions/queimado.json";
const rc=JSON.parse(fs.readFileSync(r,"utf8")).files;
const rp=DATA+"/"+rc["region.json"]+"/research/luye/regions/queimado/region.json";
if(fs.existsSync(rp)){const j=JSON.parse(fs.readFileSync(rp,"utf8"));console.log("luye origin:",JSON.stringify(j.origin),"keys:",Object.keys(j).join(","))}
else console.log("luye region.json 缺",rp);
