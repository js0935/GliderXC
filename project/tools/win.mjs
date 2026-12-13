import fs from "node:fs";
const [P,a,b]=[process.argv[2],+process.argv[3],+process.argv[4]];
const s=fs.readFileSync(P,"utf8");
console.log(s.slice(a,b));
