import fs from "node:fs";
const J="D:/GliderXC/site/assets/jogo-menu-KMJ-CtTi.js";
let t=fs.readFileSync(J,"utf8");
const start=t.indexOf("var __curSite=()=>{try{const x=en&&en.taskId;");
if(start<0){console.log("找不到舊 __curSite");process.exit(1)}
const endMark="return ok?s:``}catch(__e){return ``}}";
const end=t.indexOf(endMark,start);
if(end<0){console.log("找不到結尾");process.exit(1)}
const NEW="var __SITE_NAMES=[[`賽嘉`,`sintetico`],[`合武嶺`,`hehuanshan`],[`合歡山`,`hehuanshan`],[`拉拉山`,`lalashan`],[`都蘭山`,`dulan`],[`五指山`,`wuzhishan`],[`六十石山`,`liushishan`],[`赤科山`,`chikeshan`],[`龍磐`,`longpan`],[`大崗山`,`dagangshan`],[`八卦山`,`baguashan`],[`明德水庫`,`mingde`],[`太麻里`,`taimali`],[`鹿野`,`luye`],[`埔里`,`puli`],[`外澳`,`waiao`],[`萬里`,`wanli`]],__curSite=()=>{try{const now=performance.now();if(window.__csAt&&now-window.__csAt<250)return window.__csVal||``;window.__csAt=now;const txt=(document.body&&document.body.innerText)||``;let v=``;for(const [nm,id] of __SITE_NAMES){if(txt.indexOf(nm+`起飛場`)>=0){v=id;break}}window.__csVal=v;if(!window.__lgS||now-window.__lgS>1500){window.__lgS=now;console.log(`[SITE] `+(v||`(default)`))}return v}catch(__e){return ``}}";
t=t.slice(0,start)+NEW+t.slice(end+endMark.length);
fs.writeFileSync(J,t,"utf8");console.log("__curSite 改成讀畫面上的「<站名>起飛場」");
