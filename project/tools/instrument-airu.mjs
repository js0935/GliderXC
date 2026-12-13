import fs from "node:fs";
const P="D:/GliderXC/site/assets/abertura-4JUVf9UJ.js";
let t=fs.readFileSync(P,"utf8");
const FROM="let s=cl(e,a);if(s.wStar<=0||a<e.t0)return;";
const TO="let s=cl(e,a);try{if(!window.__lg2||performance.now()-window.__lg2>1500){window.__lg2=performance.now();console.log(`[AIRU] time=${Math.round(a)} t0=${e.t0} wStar=${s.wStar} zi=${s.zi} elev=${e.day&&e.day.modelElevation} ground=${Math.round(i)} x=${Math.round(t)} y=${Math.round(n)}`);}}catch(__e){}if(s.wStar<=0||a<e.t0)return;";
if(t.includes(FROM)){t=t.replace(FROM,TO);fs.writeFileSync(P,t,"utf8");console.log("已插 [AIRU]");}
else console.log("樣式不符");
