import fs from "node:fs";
const SITE="D:/GliderXC/site", DATA=SITE+"/_data";
const js=fs.readFileSync(SITE+"/assets/jogo-comum-CwYuAyj0.js","utf8");
const dtBody=js.match(/Dt=\{([^}]*)\}/)[1];
const H20=h=>h.slice(0,20);
const dtOf=k=>{const m=dtBody.match(new RegExp("[`\"]"+k.replace(/\//g,"\\\\/")+"[`\"]:`([0-9a-f]{64})`"));return m?m[1]:null};
const cat=JSON.parse(fs.readFileSync(DATA+"/"+H20(dtOf("base"))+"/catalog/base.json","utf8")).files;
const p=DATA+"/"+cat["models/2026-09-16/model.json"]+"/models/2026-09-16/model.json";
const m=JSON.parse(fs.readFileSync(p,"utf8"));
const t=m.observed.thermals[0];
for(const k of Object.keys(t)){const v=t[k];console.log(k+": "+(Array.isArray(v)?("["+v.length+"] "+v.slice(0,6).join(",")):JSON.stringify(v)))}
console.log("--- t[1] x/y/time ---");
const u=m.observed.thermals[1];
console.log(Object.keys(u).map(k=>k+"="+(Array.isArray(u[k])?("["+u[k].length+"]"):JSON.stringify(u[k]))).join(" "));
console.log("--- 全部 thermal 的 x,y 分佈 ---");
const xs=m.observed.thermals.map(q=>q.x), ys=m.observed.thermals.map(q=>q.y);
console.log("x:",Math.min(...xs),Math.max(...xs),"y:",Math.min(...ys),Math.max(...ys));
console.log("距原點<2km:",m.observed.thermals.filter(q=>Math.hypot(q.x,q.y)<2000).length);
console.log("strength 樣本:",m.observed.thermals.slice(0,5).map(q=>q.strength??q.gain??"-").join(","));
