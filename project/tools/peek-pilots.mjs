import fs from "node:fs";
const SITE="D:/GliderXC/site", DATA=SITE+"/_data";
const js=fs.readFileSync(SITE+"/assets/jogo-comum-_YuizaTG.js","utf8");
const dtBody=js.match(/Dt=\{([^}]*)\}/)[1];
const H20=h=>h.slice(0,20);
const dtOf=k=>{const m=dtBody.match(new RegExp("[`\"]"+k.replace(/\//g,"\\\\/")+"[`\"]:`([0-9a-f]{64})`"));return m?m[1]:null};
const cat=JSON.parse(fs.readFileSync(DATA+"/"+H20(dtOf("base"))+"/catalog/base.json","utf8")).files;
const p=DATA+"/"+cat["models/2026-09-16/model.json"]+"/models/2026-09-16/model.json";
const m=JSON.parse(fs.readFileSync(p,"utf8"));
console.log("pilots:",Array.isArray(m.pilots)?m.pilots.length:typeof m.pilots);
if(Array.isArray(m.pilots)&&m.pilots.length){const p0=m.pilots[0];console.log("pilot keys:",Object.keys(p0).join(","));
console.log("sample:",JSON.stringify(p0).slice(0,300));}
