import fs from "node:fs";
const J="D:/GliderXC/site/assets/jogo-menu-AUj1-XpC.js";
let t=fs.readFileSync(J,"utf8");
let n=0;
if(t.includes("k=ay(n,r,i,f,s)ee=ooe(")){t=t.replace("k=ay(n,r,i,f,s)ee=ooe(","k=ay(n,r,i,f,s);ee=ooe(");n++;}
if(t.includes("O=(r,i,d,f)=>{let __in=u(a,r,i);if(u(a,r,i)===0)")){t=t.replace("O=(r,i,d,f)=>{let __in=u(a,r,i);if(u(a,r,i)===0)","O=(r,i,d,f)=>{if(u(a,r,i)===0)");n++;}
fs.writeFileSync(J,t,"utf8");console.log("修 "+n+" 處");
