import fs from "node:fs";
const J="D:/GliderXC/site/assets/jogo-menu-KMJ-CtTi.js";
let t=fs.readFileSync(J,"utf8");
let n=0;
const reps=[
 ["console.log(`[FLEET] added=`+this.entries.length+` trackPilots=`+((t&&t.pilots&&t.pilots.length)||0)+` want=`+((e&&e.pilots&&e.pilots.length)||0)),",""],
 ["if(!window.__lgS||now-window.__lgS>1500){window.__lgS=now;console.log(`[SITE] `+(v||`(default)`))}",""],
 [",console.log(`[FLEET] on=`+this.fleet.count)",""],
 ["console.log(`[FLEET] err `+__e.message)","0"]
];
for(const [a,b] of reps){ if(t.includes(a)){ t=t.replace(a,b); n++; } }
fs.writeFileSync(J,t,"utf8");console.log("清掉 "+n+" 處診斷");
