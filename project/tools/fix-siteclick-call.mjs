import fs from "node:fs";
const J="D:/GliderXC/site/assets/jogo-menu-yoPJTj7U.js";
let t=fs.readFileSync(J,"utf8");
let n=0;
const a=";try{__siteClick()}catch(__e){},__siteOf=";
if(t.includes(a)){t=t.replace(a,",__siteOf=");n++;}
const b="__curSite=()=>{try{const now=performance.now();";
if(t.includes(b)){t=t.replace(b,"__curSite=()=>{try{__siteClick()}catch(__e){}try{const now=performance.now();");n++;}
fs.writeFileSync(J,t,"utf8");console.log("修 "+n+" 處");
