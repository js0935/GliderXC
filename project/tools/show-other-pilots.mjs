import fs from "node:fs";
const J="D:/GliderXC/site/assets/jogo-menu-WZlzL_YG.js";
let t=fs.readFileSync(J,"utf8");
let n=0;

// 1) prepare()：把當日模型與 tracks.json 交給 window，供 begin() 使用
const a="r=e.air;";
if(t.includes(a)){
  t=t.replace(a,"r=e.air;try{window.__fleetData={day:t,tracks:null},Hy(Xn(I,t.date,`tracks.json`)).then(__t=>{window.__fleetData.tracks=__t}).catch(()=>{})}catch(__e){}");
  n++;
}

// 2) begin()：起飛時把其他飛傘放進 fleet 並顯示
const b="this.labels.hidden=!0,this.vultures.group.visible=!0,";
if(t.includes(b)){
  t=t.replace(b,"this.labels.hidden=!0,(()=>{try{const d=window.__fleetData;if(d&&d.tracks&&d.day){this.fleet.setPilots(d.day,d.tracks,null),this.fleet.setVisible(!0),this.labels.hidden=!1,console.log(`[FLEET] on=`+this.fleet.count)}}catch(__e){console.log(`[FLEET] err `+__e.message)}})(),this.vultures.group.visible=!0,");
  n++;
}
fs.writeFileSync(J,t,"utf8");console.log("修 "+n+" 處");
