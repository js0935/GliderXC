import fs from "node:fs";
const DATA="D:/GliderXC/site/_data";
const js=fs.readFileSync("D:/GliderXC/site/assets/jogo-comum-jEr9RU_W.js","utf8");
const dt={};
for(const pair of js.match(/Dt=\{([^}]*)\}/)[1].split(",")){
  const m=pair.match(/^\s*[`"]([^`"]+)[`"]\s*:\s*[`"]([0-9a-f]{64})[`"]\s*$/);
  if(m)dt[m[1]]=m[2];
}
const H20=h=>h.slice(0,20);
const base=dt["base"];
const cat=JSON.parse(fs.readFileSync(`${DATA}/${H20(base)}/catalog/base.json`,"utf8")).files;
const p=`${DATA}/${cat["models/2026-09-16/model.json"]}/models/2026-09-16/model.json`;
const m=JSON.parse(fs.readFileSync(p,"utf8"));
const out=m.pilots.map(pl=>({
  id:pl.id,name:pl.name,glider:pl.glider,
  takeoff:pl.takeoff,landing:pl.landing,
  time:Math.max(1,Math.round(pl.landing-pl.takeoff)),
  distanceKm:pl.distanceKm,maxAltitude:pl.maxAltitude,
  climbs:(pl.climbs||[]).length,color:pl.color
}));
console.log(JSON.stringify(out.slice(0,3),null,1));
fs.writeFileSync("D:/GliderXC/project/tmp-pilots.json",JSON.stringify(out,null,1));
