import fs from "node:fs";
const DATA="D:/GliderXC/site/_data";
const js=fs.readFileSync("D:/GliderXC/site/assets/jogo-comum-4y-ItrbV.js","utf8");
const dt={};
for(const pair of js.match(/Dt=\{([^}]*)\}/)[1].split(",")){
  const m=pair.match(/^\s*[`"]([^`"]+)[`"]\s*:\s*[`"]([0-9a-f]{64})[`"]\s*$/);
  if(m)dt[m[1]]=m[2];
}
const c=JSON.parse(fs.readFileSync(DATA+"/"+dt["regions/queimado"].slice(0,20)+"/catalog/regions/queimado.json","utf8")).files;
for(const k of ["hires/hires.json","hires/height10.bin","hires/canopy10.bin","height.bin","landcover.bin"]){
  const cands=[DATA+"/"+c[k]+"/regions/queimado/"+k, DATA+"/"+c[k]+"/"+k];
  const p=cands.find(x=>fs.existsSync(x));
  console.log(k, p? (fs.statSync(p).size/1048576).toFixed(2)+" MB":"缺");
}
