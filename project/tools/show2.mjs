import fs from "node:fs";
const show=(f,pat,before=80,after=260)=>{
const s=fs.readFileSync(f,"utf8");const i=s.indexOf(pat);
console.log("=== "+f.split("/").pop()+" pat="+pat+" @ "+i);
if(i<0){console.log("not found");return}
console.log(s.slice(Math.max(0,i-before),i+after).replace(/\n/g," "));
};
show("D:/GliderXC/site/assets/jogo-menu-BYlvFfzl.js","r=e.air;try{",120,400);
show("D:/GliderXC/site/assets/main-S3MhsUok.js","reliefWind:!1}",100,200);
