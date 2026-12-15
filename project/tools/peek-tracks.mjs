import fs from "node:fs";
const SITE="D:/GliderXC/site", DATA=SITE+"/_data";
const js=fs.readFileSync(SITE+"/assets/jogo-comum-0JzNk2bE.js","utf8");
const dtBody=js.match(/Dt=\{([^}]*)\}/)[1];
const H20=h=>h.slice(0,20);
const dtOf=k=>{const m=dtBody.match(new RegExp("[`\"]"+k.replace(/\//g,"\\\\/")+"[`\"]:`([0-9a-f]{64})`"));return m?m[1]:null};
const cat=JSON.parse(fs.readFileSync(DATA+"/"+H20(dtOf("base"))+"/catalog/base.json","utf8")).files;
for(const k of ["models/2026-09-16/tracks.json","models/2026-09-16/visibility.json","models/index.json"]){
  if(!cat[k]){console.log(k,"不在 catalog");continue}
  const p=DATA+"/"+cat[k]+"/"+k;
  if(!fs.existsSync(p)){console.log(k,"檔案缺",p);continue}
  const j=JSON.parse(fs.readFileSync(p,"utf8"));
  if(k.includes("tracks")){console.log("tracks keys:",Object.keys(j).join(","));console.log("pilots:",Array.isArray(j.pilots)?j.pilots.length:typeof j.pilots);
    if(Array.isArray(j.pilots)&&j.pilots.length){const p0=j.pilots[0];console.log("pilot keys:",Object.keys(p0).join(","));console.log("id:",p0.id,"xlen:",p0.x&&p0.x.length,"sample:",JSON.stringify(p0).slice(0,220))}}
  else console.log(k,"→",JSON.stringify(j).slice(0,200));
}
