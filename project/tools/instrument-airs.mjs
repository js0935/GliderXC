import fs from "node:fs";
const P="D:/GliderXC/site/assets/jogo-menu-KMJ-CtTi.js";
let t=fs.readFileSync(P,"utf8");
const FROM="O=(r,i,d,f)=>{if(u(a,r,i)===0)return C(t,r,i,d,f);let h=Yv(o,r,i),g=y(r,i),D=b(g,r,i),O=Math.max(0,d-D),k=ay(n,r,i,f,s),";
const TO="O=(r,i,d,f)=>{let __in=u(a,r,i);if(u(a,r,i)===0)return C(t,r,i,d,f);let h=Yv(o,r,i),g=y(r,i),D=b(g,r,i),O=Math.max(0,d-D),k=ay(n,r,i,f,s);try{if(!window.__lg||performance.now()-window.__lg>1500){window.__lg=performance.now();console.log(`[AIRS] in=${__in} x=${Math.round(r)} y=${Math.round(i)} z=${Math.round(d)} ground=${Math.round(D)} k=`+JSON.stringify(k).slice(0,150))}}catch(__e){}";
if(t.includes(FROM)){t=t.replace(FROM,TO);fs.writeFileSync(P,t,"utf8");console.log("已插 [AIRS]");}
else console.log("樣式不符");
