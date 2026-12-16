import fs from "node:fs";
const SITE="D:/GliderXC/site", DATA=SITE+"/_data";
const js=fs.readFileSync(SITE+"/assets/jogo-comum-Cd-_07wP.js","utf8");
const dtBody=js.match(/Dt=\{([^}]*)\}/)[1];
const H20=h=>h.slice(0,20);
const dtOf=k=>{const m=dtBody.match(new RegExp("[`\"]"+k.replace(/\//g,"\\\\/")+"[`\"]:`([0-9a-f]{64})`"));return m?m[1]:null};
const cat=JSON.parse(fs.readFileSync(DATA+"/"+H20(dtOf("base"))+"/catalog/base.json","utf8")).files;
const p=DATA+"/"+cat["models/2026-09-16/model.json"]+"/models/2026-09-16/model.json";
const m=JSON.parse(fs.readFileSync(p,"utf8"));
const t0=m.day.hours[0].time;
console.log("hour  local  zi   shortwave  cloud  temp  wind10(km/h)");
for(let i=0;i<m.day.hours.length;i++){const h=m.day.hours[i];const w10=h.wind.find(w=>w.height===10);const loc=((h.time-t0)/3600)|0;
console.log(String(i).padStart(2)+"   "+String(loc).padStart(2)+":00  "+String(h.boundaryLayerHeight).padStart(4)+"  "+String(h.shortwave).padStart(6)+"  "+String(h.cloudCover).padStart(5)+"  "+String(h.temperature).padStart(5)+"  "+(w10?Math.hypot(w10.u,w10.v)*3.6:0).toFixed(1))}
