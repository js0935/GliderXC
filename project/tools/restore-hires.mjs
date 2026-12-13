import fs from "node:fs";
const DATA="D:/GliderXC/site/_data";
const p="D:/GliderXC/site/_data/b99619119049b0e71b08/regions/queimado/hires/hires.json";
if(fs.existsSync(p+".off")){fs.renameSync(p+".off",p);console.log("已還原 hires.json");}else console.log("沒有 .off");
