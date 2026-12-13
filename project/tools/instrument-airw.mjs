import fs from "node:fs";
const P="D:/GliderXC/site/assets/abertura-4JUVf9UJ.js";
let t=fs.readFileSync(P,"utf8");
const FROM="function Ed(e){let{relief:t,thermal:n,observed:r,fire:i}=e,";
const TO="function Ed(e){let{relief:t,thermal:n,observed:r,fire:i}=e,__w=n&&n.w||0;try{if(!window.__lg3||performance.now()-window.__lg3>1200){window.__lg3=performance.now();console.log(`[AIRW] thermalW=`+__w.toFixed(2)+` obsW=`+(r?r.w:0)+` bg=`+(e.background||0).toFixed(2));}}catch(__e){}";
if(t.includes(FROM)){t=t.replace(FROM,TO);fs.writeFileSync(P,t,"utf8");console.log("已插 [AIRW]");}
else console.log("樣式不符");
