import fs from "node:fs";
const s=fs.readFileSync(process.argv[2],"utf8");
const at=+process.argv[3];
let i=s.lastIndexOf("function ",at);
console.log("head at",i);
console.log(s.slice(i,i+1500));
