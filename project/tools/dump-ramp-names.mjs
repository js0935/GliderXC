import fs from "node:fs";
const DATA="D:/GliderXC/site/_data";
const js=fs.readFileSync("D:/GliderXC/site/assets/jogo-comum-cjBvasPn.js","utf8");
const dt={};
for(const pair of js.match(/Dt=\{([^}]*)\}/)[1].split(",")){
  const m=pair.match(/^\s*[`"]([^`"]+)[`"]\s*:\s*[`"]([0-9a-f]{64})[`"]\s*$/);
  if(m)dt[m[1]]=m[2];
}
const H20=h=>h.slice(0,20);
const out=[];
for(const k of Object.keys(dt).filter(k=>k.startsWith("research/")&&!k.includes("/days/")&&!k.includes("/regions/"))){
  const site=k.split("/")[1];
  if(site==="sc")continue;
  const catPath=`${DATA}/${H20(dt[k])}/catalog/${k}.json`;
  if(!fs.existsSync(catPath)){console.log(site,"catalog 缺");continue}
  const files=JSON.parse(fs.readFileSync(catPath,"utf8")).files;
  const gk=Object.keys(files).find(x=>x.endsWith("game.json"));
  if(!gk){console.log(site,"無 game.json");continue}
  const p=`${DATA}/${files[gk]}/${k}/${gk}`;
  if(!fs.existsSync(p)){console.log(site,"game.json 檔案缺");continue}
  const g=JSON.parse(fs.readFileSync(p,"utf8"));
  const tasks=g?.map?.tasks??g?.tasks??[];
  let ramp="";
  for(const t of tasks){for(const s of (t.steps||[])){if(s.kind==="launch"&&s.name){ramp=s.name;break}}if(ramp)break}
  out.push([site,ramp||"?",tasks.length]);
}
console.log("site  rampName  tasks");
for(const [s,r,n] of out)console.log(s.padEnd(12),r,n);
fs.writeFileSync("D:/GliderXC/project/build/ramp-names.json",JSON.stringify(out,null,1));
