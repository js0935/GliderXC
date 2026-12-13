import fs from "node:fs";
const J="D:/GliderXC/site/assets/jogo-menu-BYlvFfzl.js";
let t=fs.readFileSync(J,"utf8");
const a="this.buildTrail(),this.stats.pilots=this.e";
if(t.includes(a)){t=t.replace(a,"console.log(`[FLEET] added=`+this.entries.length+` trackPilots=`+((t&&t.pilots&&t.pilots.length)||0)+` want=`+((e&&e.pilots&&e.pilots.length)||0)),this.buildTrail(),this.stats.pilots=this.e");fs.writeFileSync(J,t,"utf8");console.log("已插 [FLEET]");}
else console.log("樣式不符");
