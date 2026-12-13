import fs from "node:fs";
const P=process.argv[2], pat=new RegExp(process.argv[3],"g");
const s=fs.readFileSync(P,"utf8");
let m,n=0;
while((m=pat.exec(s))&&n<12){const a=Math.max(0,m.index-200),b=Math.min(s.length,m.index+260);
console.log("@"+m.index+"  ..."+s.slice(a,b).replace(/\n/g," ")+"...\n");n++}
console.log("hits:",n);
