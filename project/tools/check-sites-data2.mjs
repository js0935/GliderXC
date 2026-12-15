import fs from "node:fs";
for(const site of ["sintetico","luye","hehuanshan","dulan"]){
  const dir=`D:/GliderXC/site/_sites/${site}`;
  const rj=fs.existsSync(dir+"/region.json")?null:null;
  // region.json 不在 _sites（我們沒複製），改讀 _data 裡 research/<site>/regions/queimado/region.json
  const DATA="D:/GliderXC/site/_data";
  const js=fs.readFileSync("D:/GliderXC/site/assets/jogo-comum-Z7LvalcD.js","utf8");
  const dt={};
  for(const pair of js.match(/Dt=\{([^}]*)\}/)[1].split(",")){
    const m=pair.match(/^\s*[`"]([^`"]+)[`"]\s*:\s*[`"]([0-9a-f]{64})[`"]\s*$/);
    if(m)dt[m[1]]=m[2];
  }
  const bucket=`research/${site}/regions/queimado`;
  const h=dt[bucket]; if(!h){console.log(site,"無 Dt");continue}
  const cat=JSON.parse(fs.readFileSync(`${DATA}/${h.slice(0,20)}/catalog/${bucket}.json`,"utf8")).files;
  const p=`${DATA}/${cat["region.json"]}/${bucket}/region.json`;
  const reg=JSON.parse(fs.readFileSync(p,"utf8"));
  const hb=fs.readFileSync(dir+"/height.bin");
  const nx=reg.nx??reg.width??reg.grid?.nx, ny=reg.ny??reg.height??reg.grid?.ny, cell=reg.cell??reg.grid?.cell, x0=reg.x0??reg.grid?.x0, y0=reg.y0??reg.grid?.y0;
  console.log(site,"region keys:",Object.keys(reg).join(","));
  console.log("   nx,ny,cell,x0,y0 =",nx,ny,cell,x0,y0," shorts=",hb.length/2);
  if(nx&&ny){
    const col=Math.round((0-x0)/cell), row=Math.round((0-y0)/cell);
    const idx=row*nx+col;
    console.log("   原點高度",(hb.readInt16LE(idx*2)/10).toFixed(0),"m  (col",col,"row",row,")");
  }
}
