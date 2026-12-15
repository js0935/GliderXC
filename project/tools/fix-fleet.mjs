import fs from "node:fs";
const J="D:/GliderXC/site/assets/jogo-menu-yoPJTj7U.js";
let t=fs.readFileSync(J,"utf8");
const from=",console.log(`[FLEET] begin fleet=`+!!this.fleet+` data=`+!!window.__fleetData+` tracks=`+!!(window.__fleetData&&window.__fleetData.tracks)),(()=>{try{const d=window.__fleetData;if(d&&d.tracks&&d.day){this.fleet.setPilots(d.day,d.tracks,null),this.fleet.setVisible(!0),this.labels.hidden=!1,console.log(`[FLEET] on=`+this.fleet.count)}}catch(__e){console.log(`[FLEET] err `+__e.message)}})(),";
const to=",(async()=>{try{const d=window.__fleetData;if(!d||!d.day)return;let tr=d.tracks;if(!tr){tr=await Hy(Xn(I,d.day.date,`tracks.json`)),d.tracks=tr}if(tr&&tr.pilots&&tr.pilots.length){this.fleet.setPilots(d.day,tr,null),this.fleet.setVisible(!0),this.labels.hidden=!1,console.log(`[FLEET] on=`+this.fleet.count)}}catch(__e){console.log(`[FLEET] err `+__e.message)}})(),";
if(t.includes(from)){t=t.replace(from,to);fs.writeFileSync(J,t,"utf8");console.log("已改成 async 等 tracks 到位");}
else console.log("樣式不符");
