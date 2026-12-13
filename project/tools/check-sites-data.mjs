import fs from "node:fs";
const NX=1015, NY=801;   // 由 region.json 讀
for(const site of ["sintetico","luye","hehuanshan","dulan"]){
  const dir=`D:/GliderXC/site/_sites/${site}`;
  if(!fs.existsSync(dir+"/height.bin")){console.log(site,"缺 height.bin");continue}
  const buf=fs.readFileSync(dir+"/height.bin");
  const n=buf.length/2;
  // 中心點（世界原點）在網格中的位置：x0=-12000, cell=30, nx=1015 → 原點 index
  const idx=Math.round((12000)/30)*NX+Math.round((12000)/30);
  const h=(i)=>{const v=buf.readInt16LE(i*2);return v};
  console.log(`${site.padEnd(12)} 檔 ${(buf.length/1048576).toFixed(2)} MB  格 ${n}  原點高度 ${(h(idx)/10).toFixed(0)} m`);
}
