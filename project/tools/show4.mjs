import fs from "node:fs";
const s=fs.readFileSync("D:/GliderXC/site/assets/jogo-menu-KMJ-CtTi.js","utf8");
for(const pat of ["k=ay(n,r,i,f,s)","__lg","[AIRS]","[PILOTS]","__log","window.__air"]){
 const i=s.indexOf(pat);console.log(pat+" -> "+i+(i>=0?("  ..."+s.slice(Math.max(0,i-160),i+160).replace(/\n/g," ")):""));
}
