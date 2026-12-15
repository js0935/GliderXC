import fs from "node:fs";
const DATA="D:/GliderXC/site/_data";
const js=fs.readFileSync("D:/GliderXC/site/assets/jogo-comum-N6X5D4u0.js","utf8");
const dtBody=js.match(/Dt=\{([^}]*)\}/)[1];
const H20=h=>h.slice(0,20);
const dtOf=k=>{const m=dtBody.match(new RegExp("[`\"]"+k.replace(/\//g,"\\\\/")+"[`\"]:`([0-9a-f]{64})`"));return m?m[1]:null};
for(const site of ["research/luye","research/puli","research/waiao"]){
  const h=dtOf(site+"/regions/queimado");
  if(!h){console.log(site,"無 Dt");continue}
  const p=DATA+"/"+H20(h)+"/catalog/"+site+"/regions/queimado.json";
  if(!fs.existsSync(p)){console.log(site,"catalog 缺");continue}
  const cat=JSON.parse(fs.readFileSync(p,"utf8")).files;
  const keys=Object.keys(cat);
  console.log("=== "+site+"  "+keys.length+" 檔 ===");
  console.log(keys.join("\n"));
  break;
}
